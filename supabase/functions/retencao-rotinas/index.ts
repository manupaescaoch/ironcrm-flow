import { authorizeCronOnly, CRON_CORS_HEADERS } from '../_shared/cronAuth.ts';
import { adminClient, resolveGrupoUnidade, sendTelegramMessage } from '../_shared/telegram.ts';
import { unidadeOperacional } from '../_shared/unidadeOperacional.ts';
import { criarLeitorServicoOS, type AbaServicoOS } from '../_shared/acompanhamentoServico.ts';
import { ROTINAS_RETENCAO, UNIDADES_RETENCAO, autorizarHorarioRetencao, planejarRenovacoes, planejarAusentes, planejarTreinos, planejarAniversariantes, tecladoAniversarioRetencao, type RotinaRetencao, type Plano } from '../_shared/retencaoRotinas.ts';

/** Off by default: without an activation date in app_config.retencao_rotinas_ativacao the run is a simulation with no writes or sends. */
const ABA: Record<RotinaRetencao, AbaServicoOS> = { renovacoes: 'renovacoes', ausentes: 'frequencia', treinos: 'treinos', aniversariantes: 'aniversariantes' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CRON_CORS_HEADERS, 'Content-Type': 'application/json' } });

/** Reads every page; merges list fields while keeping each flow's cursor independent. */
async function lerTudo(ler: ReturnType<typeof criarLeitorServicoOS>, unidadeCRM: string, aba: AbaServicoOS) {
  const primeiro: any = await ler({ unidadeCRM, aba, limite: 200 });
  if (primeiro?.estado !== 'ok') return primeiro;
  const fluxos = aba === 'treinos' ? ['vencidos', 'a_vencer'] : aba === 'frequencia' ? ['acompanhamento'] : [null];
  for (const f of fluxos) {
    const alvo = f ? primeiro[f] : primeiro; let cur = alvo?.proximoCursor ?? null, n = 0;
    while (cur && n++ < 50) {
      const r: any = await ler({ unidadeCRM, aba, limite: 200, cursor: cur });
      if (r?.estado !== 'ok' || r.unit_id !== primeiro.unit_id) return { estado: 'bloqueado', motivo: 'paginacao_interrompida' };
      const p = f ? r[f] : r; alvo.itens.push(...(p?.itens ?? [])); cur = p?.proximoCursor ?? null;
    }
    if (cur) return { estado: 'bloqueado', motivo: 'paginacao_excedida' };
  }
  return primeiro;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CRON_CORS_HEADERS });
  const auth = await authorizeCronOnly(req);
  if (!auth.ok) return json({ ok: false, error: auth.error }, auth.status ?? 401);
  const body = await req.json().catch(() => ({}));
  const rotina = body?.rotina as RotinaRetencao;
  if (!ROTINAS_RETENCAO.includes(rotina)) return json({ ok: false, error: 'rotina_invalida' }, 400);

  const admin = adminClient(), agora = new Date();
  const { data: cfg } = await admin.from('app_config').select('valor').eq('chave', 'retencao_rotinas_ativacao').maybeSingle();
  let ativacao: Record<string, string> = {};
  try { ativacao = cfg?.valor ? JSON.parse(cfg.valor) : {}; } catch { ativacao = {}; }
  const ativadoEm = /^\d{4}-\d{2}-\d{2}$/.test(ativacao[rotina] ?? '') ? ativacao[rotina] : null;
  const ler = criarLeitorServicoOS();
  const resultado: Record<string, unknown> = {};

  for (const unidadeId of Object.keys(UNIDADES_RETENCAO)) {
    try {
      if (!(await unidadeOperacional(admin, unidadeId))) { resultado[UNIDADES_RETENCAO[unidadeId]] = { estado: 'unidade_inativa' }; continue; }
      const resp = await lerTudo(ler, unidadeId, ABA[rotina]);
      const plano: Plano = rotina === 'renovacoes' ? planejarRenovacoes(unidadeId, resp, agora, ativadoEm)
        : rotina === 'ausentes' ? planejarAusentes(unidadeId, resp, agora)
        : rotina === 'treinos' ? planejarTreinos(unidadeId, resp, agora) : planejarAniversariantes(unidadeId, resp, agora);
      const r: any = { estado: plano.estado, motivo: plano.motivo, avisos: plano.avisos.length, observacoes: plano.observacoes, enviados: 0, duplicados: 0, falhas: 0 };
      resultado[UNIDADES_RETENCAO[unidadeId]] = r;
      if (!ativadoEm || plano.estado !== 'ok') { r.modo = 'simulacao'; continue; }
      const horario = autorizarHorarioRetencao(rotina, ativadoEm, agora);
      if (!horario.permitido) { r.modo = 'bloqueado'; r.motivo = horario.motivo; continue; }
      const grupos: Record<string, any> = {};
      for (const a of plano.avisos) {
        grupos[a.grupo] ??= await resolveGrupoUnidade(admin, unidadeId, [a.grupo]);
        const g = grupos[a.grupo]; if (!g) { r.falhas++; r.motivo = `grupo_${a.grupo}_ausente`; continue; }
        if (!autorizarHorarioRetencao(rotina, ativadoEm, new Date()).permitido) { r.motivo = 'fora_do_horario'; break; }
        // Claim first: the unique key prevents a second send even if this run is retried.
        const { data: claim, error } = await admin.from('retencao_execucoes').insert({ rotina, unidade_id: unidadeId, chave: a.chave, etapa: a.etapa, referencia: a.referencia, aluno_ref: a.alunoRef, aluno_nome: a.alunoNome, telegram_chat_id: g.telegram_chat_id }).select('id').maybeSingle();
        if (error || !claim) { r.duplicados++; continue; }
        const envio = await sendTelegramMessage({ chat_id: g.telegram_chat_id, text: a.texto, parse_mode: 'HTML', recipient_type: 'grupo', recipient_id: g.id, message_type: `retencao_${rotina}`,
          ...(a.botaoEnviado ? { reply_markup: tecladoAniversarioRetencao(claim.id, a.link ?? null) } : {}) }, admin);
        await admin.from('retencao_execucoes').update({ status: envio.ok ? 'enviado' : 'incerto', telegram_message_id: envio.message_id ?? null, atualizado_em: new Date().toISOString() }).eq('id', claim.id);
        envio.ok ? r.enviados++ : r.falhas++;
      }
    } catch { resultado[UNIDADES_RETENCAO[unidadeId]] = { estado: 'erro' }; }
  }
  return json({ ok: true, rotina, ativa: !!ativadoEm, resultado });
});
