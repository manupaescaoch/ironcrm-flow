import { authorizeCronOnly, CRON_CORS_HEADERS } from '../_shared/cronAuth.ts';
import { adminClient, resolveGrupoUnidade, sendTelegramMessage } from '../_shared/telegram.ts';
import { grupoUnidadePausado } from '../_shared/pausaGrupoUnidade.ts';
import { unidadeOperacional } from '../_shared/unidadeOperacional.ts';
import { telefoneFuTecnico } from '../_shared/fuTecnicoRules.ts';
import { cardNps, cotaTurnoNps, prioridadeNps, tecladoNps, turnoNpsPrevisto, PRIORIDADES_NPS } from '../_shared/npsDistribuicao.ts';

/** NPS invites: at 10h/15h Recife on approved dates, posts cards to the unit's Comercial group. Never messages students. */
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CRON_CORS_HEADERS, 'Content-Type': 'application/json' } });
const recifeDia = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const digitos = (s: unknown) => String(s ?? '').replace(/\D/g, '').slice(-9);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CRON_CORS_HEADERS });
  const auth = await authorizeCronOnly(req);
  if (!auth.ok) return json({ ok: false, error: auth.error }, auth.status ?? 401);
  const body = await req.json().catch(() => ({}));
  const simular = body?.simular === true;
  const admin = adminClient(), agora = new Date(), hoje = recifeDia(agora), competencia = hoje.slice(0, 7);

  const { data: cfg } = await admin.from('app_config').select('valor').eq('chave', 'nps_convites_ativacao').maybeSingle();
  let conf: { unidades?: Record<string, string>; datas?: string[] } = {};
  try { conf = cfg?.valor ? JSON.parse(cfg.valor) : {}; } catch { conf = {}; }
  const datas = Array.isArray(conf.datas) ? conf.datas.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)) : [];
  const resultado: Record<string, unknown> = {};

  for (const [unidadeId, ativ] of Object.entries(conf.unidades ?? {})) {
    const r: any = (resultado[unidadeId] = { enviados: 0, falhas: 0 });
    if (!(await unidadeOperacional(admin, unidadeId))) { r.modo = 'unidade_inativa'; continue; }
    const { data: un } = await admin.from('unidades').select('nome').eq('id', unidadeId).maybeSingle();
    const pausada = await grupoUnidadePausado(admin, un?.nome);
    const ativadoEm = new Date(ativ);
    const turno = simular ? (body?.turno === '10:00' ? '10:00' : '15:00') : turnoNpsPrevisto(agora, datas, ativadoEm, pausada);
    if (!turno) { r.modo = 'fora_do_turno'; r.pausada = pausada; continue; }

    // Base: active enrolled CRM students of this unit with their latest valid enrollment.
    const { data: mats, error } = await admin.from('interacoes')
      .select('lead_id, data_fechamento, data_vencimento, leads!inner(id, nome, telefone, telefone_normalizado, unidade_id, is_matriculado, ativo)')
      .eq('fechou_matricula', true).or('cancelado.is.null,cancelado.eq.false')
      .eq('leads.unidade_id', unidadeId).eq('leads.is_matriculado', true).eq('leads.ativo', true)
      .order('data_fechamento', { ascending: false }).range(0, 4999);
    if (error) { r.modo = 'erro_base'; continue; }
    const porAluno = new Map<string, any>();
    for (const m of mats ?? []) if (!porAluno.has(m.lead_id)) porAluno.set(m.lead_id, m);

    const inicioMes = new Date(`${competencia}-01T00:00:00-03:00`).toISOString();
    const [{ data: convites }, { data: respostas }] = await Promise.all([
      admin.from('nps_convites').select('lead_id, data_envio').eq('unidade_id', unidadeId).eq('competencia', competencia),
      admin.from('nps_respostas').select('lead_id, whatsapp').eq('unidade_id', unidadeId).gte('created_at', inicioMes),
    ]);
    const convidados = new Set((convites ?? []).map((c: any) => c.lead_id));
    const convidadosHoje = (convites ?? []).filter((c: any) => c.data_envio === hoje).length;
    const respLead = new Set((respostas ?? []).map((x: any) => x.lead_id).filter(Boolean));
    const respTel = new Set((respostas ?? []).map((x: any) => digitos(x.whatsapp)).filter((d: string) => d.length === 9));

    const hojeMs = new Date(`${hoje}T12:00:00-03:00`).getTime();
    const fila: any[] = []; let semTelefone = 0;
    for (const m of porAluno.values()) {
      if (!m.data_fechamento || (m.data_vencimento && m.data_vencimento < hoje)) continue;
      const dias = Math.floor((hojeMs - new Date(`${m.data_fechamento}T12:00:00-03:00`).getTime()) / 86400000);
      const prio = prioridadeNps(dias);
      if (!prio || convidados.has(m.lead_id) || respLead.has(m.lead_id)) continue;
      const numero = telefoneFuTecnico(m.leads.telefone_normalizado ?? m.leads.telefone);
      if (numero && respTel.has(numero.slice(-9))) continue;
      if (!numero) { semTelefone++; continue; }
      fila.push({ m, dias, prio, numero });
    }
    // Highest priority first; inside it, the longest wait (oldest enrollment).
    fila.sort((a, b) => a.prio.ordem - b.prio.ordem || b.dias - a.dias);
    const restantes = datas.filter((d) => d >= hoje && d.startsWith(competencia)).length;
    const cota = cotaTurnoNps(fila.length, convidadosHoje, restantes, turno);
    const lote = fila.slice(0, cota);
    Object.assign(r, { turno, base: porAluno.size, pendentes: fila.length, sem_telefone: semTelefone, convidados_mes: convidados.size, respondentes: respLead.size, cota });
    if (simular) { r.modo = 'simulacao'; continue; }
    if (!lote.length) { r.modo = 'sem_pendentes'; continue; }

    // One run per unit/day/turn, even if the scheduler retries.
    const { error: trava } = await admin.from('nps_convites_turnos').insert({ unidade_id: unidadeId, data_envio: hoje, turno });
    if (trava) { r.modo = 'turno_ja_executado'; continue; }
    const g = await resolveGrupoUnidade(admin, unidadeId, ['comercial']);
    if (!g) { r.modo = 'grupo_comercial_ausente'; continue; }
    const local = String(un?.nome ?? '').replace(/^EVO\s+/i, '').toUpperCase();
    const contagem = PRIORIDADES_NPS.map((p, i) => `${p}: ${lote.filter((x) => x.prio.ordem === i).length}`).join('\n');
    await sendTelegramMessage({ chat_id: g.telegram_chat_id, parse_mode: 'HTML', recipient_type: 'grupo', recipient_id: g.id, message_type: 'nps_convites_resumo',
      text: `💙 <b>EVO CLUB | ${local}</b>\n\n📋 <b>NPS — LISTA DO TURNO (${turno})</b>\n📅 Data: ${hoje.split('-').reverse().join('/')}\n\n• Base ativa: ${porAluno.size}\n• Contatos deste turno: ${lote.length}\n• Convidados no mês: ${convidados.size}\n• Respondentes no mês: ${respLead.size}\n• Pendentes de contato: ${fila.length}\n• Sem WhatsApp válido: ${semTelefone}\n\n🎯 <b>PRIORIDADES</b>\n${contagem}\n\nRealize os contatos individuais e confirme cada envio no botão ✅ Enviado.` }, admin);

    for (const x of lote) {
      const { data: claim, error: e } = await admin.from('nps_convites').insert({ unidade_id: unidadeId, lead_id: x.m.lead_id, competencia, data_envio: hoje, turno,
        prioridade: x.prio.rotulo, aluno_nome: x.m.leads.nome, telefone: x.numero, telegram_chat_id: g.telegram_chat_id }).select('id').maybeSingle();
      if (e || !claim) continue; // already invited this month
      const card = cardNps(local, x.m.leads.nome, x.numero, x.dias, x.prio.rotulo);
      const envio = await sendTelegramMessage({ chat_id: g.telegram_chat_id, text: card.text, parse_mode: 'HTML', recipient_type: 'grupo', recipient_id: g.id,
        message_type: 'nps_convite', reply_markup: tecladoNps(claim.id, card.link) }, admin);
      await admin.from('nps_convites').update({ status: envio.ok ? 'disponibilizado' : 'incerto', telegram_message_id: envio.message_id ?? null, atualizado_em: new Date().toISOString() }).eq('id', claim.id);
      envio.ok ? r.enviados++ : r.falhas++;
    }
    r.modo = 'enviado';
  }
  return json({ ok: true, hoje, resultado });
});
