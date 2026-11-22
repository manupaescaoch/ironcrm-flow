// Aviso de propriedade intelectual: aceite com evidência, eventos de segurança e painel do administrador geral.
// Toda decisão (quem precisa aceitar, quem é administrador geral) vem do banco; o navegador só pede.
import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { adminCorsHeaders } from '../_shared/cors.ts';
import {
  detalhesSeguros, eventoNavegadorValido, exportacaoAnormal, ipDoCliente, lerPedidoControle,
  LIMITE_EVENTOS_NAVEGADOR_HORA, navegador, uuidValido,
} from '../_shared/segurancaTermoRegras.ts';
import {
  enfileirarAvisoAlerta, enfileirarAvisoAtivacao, enfileirarAvisoRecusa, enfileirarAvisosAceite, processarFilaAvisos,
} from '../_shared/termoAvisoTelegram.ts';
import { authorizeCronOnly } from '../_shared/cronAuth.ts';

type Json = Record<string, unknown>;

/** Trabalho depois da resposta (avisos no Telegram): nunca atrasa nem derruba a ação principal. */
function emSegundoPlano(p: Promise<unknown>) {
  const seguro = p.catch((e) => console.error('segundo_plano', (e as Error).message));
  const rt = (globalThis as { EdgeRuntime?: { waitUntil?: (p: Promise<unknown>) => void } }).EdgeRuntime;
  if (rt?.waitUntil) rt.waitUntil(seguro);
}
type Severidade = 'info' | 'alerta' | 'critico';

interface Contexto {
  admin: SupabaseClient;
  userId: string;
  email: string | null;
  nome: string | null;
  ip: string | null;
  ua: string | null;
}

const TITULOS: Record<string, string> = {
  violacao_permissao: 'Tentativa de acesso ao painel de segurança',
  padrao_extracao_anormal: 'Exportações acima do normal',
  acesso_suspenso: 'Conta suspensa tentou acessar',
  rota_nao_autorizada: 'Acesso negado a uma página',
  tentativa_contornar_aviso: 'Tentativa de contornar o aviso',
};

/** Fila do Telegram em segundo plano: grava e já tenta enviar o que é novo. */
function avisarTelegram(c: Contexto, gerar: () => Promise<string[]>) {
  emSegundoPlano((async () => {
    const ids = await gerar();
    if (ids.length) await processarFilaAvisos(c.admin, ids);
  })());
}

async function registrarEvento(
  c: Contexto, tipo: string, severidade: Severidade, origem: 'servidor' | 'navegador',
  detalhes: Json = {}, unidade: string | null = null,
) {
  const { data, error } = await c.admin.from('seguranca_eventos').insert({
    tipo, severidade, origem, user_id: c.userId, email: c.email, unidade_ref: unidade,
    detalhes, ip: c.ip, user_agent: c.ua,
  }).select('id, criado_em').single();
  if (error) console.error('seguranca_eventos', error.message);
  if (severidade !== 'info') {
    await notificarAdminGeral(c, tipo, detalhes);
    avisarTelegram(c, () => enfileirarAvisoAlerta(c.admin, { userId: c.userId, nome: c.nome, email: c.email, tipo, detalhes }));
  }
  return (data as { id: string; criado_em: string } | null) ?? null;
}

/** Avisa somente o(s) administrador(es) geral(is) pelo sino do CRM. */
async function notificarAdminGeral(c: Contexto, tipo: string, detalhes: Json) {
  const { data: cfg } = await c.admin.from('app_config').select('valor').eq('chave', 'seguranca_admin_geral_ids').maybeSingle();
  // Somente a lista de identificadores do administrador geral; lista vazia = ninguém recebe.
  const ids = String(cfg?.valor || '').split(',').map((s) => s.trim()).filter(uuidValido);
  if (ids.length === 0) return;
  const quem = c.nome || c.email || 'Conta sem nome';
  const extra = typeof detalhes.rota === 'string' ? ` (${detalhes.rota})` : '';
  await c.admin.from('task_notifications').insert(ids.map((id) => ({
    user_id: id, task_id: null, tipo: 'seguranca',
    titulo: TITULOS[tipo] || 'Evento de segurança',
    mensagem: `${quem}${extra}. Veja em Segurança e Propriedade Intelectual.`,
  })));
}

async function situacao(c: Contexto) {
  const { data, error } = await c.admin.rpc('termo_situacao', { _uid: c.userId });
  if (error) throw new Error('situacao_indisponivel');
  return data as Json;
}

async function ehAdminGeral(c: Contexto) {
  const { data, error } = await c.admin.rpc('seguranca_admin_geral', { _uid: c.userId });
  return !error && data === true;
}

async function aceitar(c: Contexto, body: Json) {
  if (body.confirmo !== true || !uuidValido(body.termo_versao_id)) {
    // A tela só envia o aceite com a caixa marcada: pedido sem confirmação veio de fora da tela.
    await registrarEvento(c, 'tentativa_contornar_aviso', 'alerta', 'servidor', { motivo: 'Aceite enviado sem a confirmação da tela' });
    return [400, { error: 'aceite_incompleto' }] as const;
  }
  const s = await situacao(c);
  if (s.revogado === true) {
    await registrarEvento(c, 'acesso_suspenso', 'alerta', 'servidor', { etapa: 'aceite' });
    return [403, { error: 'acesso_suspenso' }] as const;
  }
  if (s.exige_aceite !== true) return [200, { ok: true, ja_aceito: true }] as const;
  if (s.termo_versao_id !== body.termo_versao_id) return [409, { error: 'versao_desatualizada' }] as const;

  const unidadesIds = (s.unidades_pendentes as string[]) || [];
  const { data: vinculos } = await c.admin.from('user_unidades').select('unidade_id').eq('user_id', c.userId);
  const todas = (vinculos || []).map((v: { unidade_id: string }) => v.unidade_id);
  const { data: unidades } = await c.admin.from('unidades').select('id, nome').in('id', todas.length ? todas : ['00000000-0000-0000-0000-000000000000']);
  const nomes = (unidades || []).filter((u: { id: string }) => todas.includes(u.id)).map((u: { nome: string }) => u.nome);

  const { data: aceite, error } = await c.admin.from('termos_aceites').insert({
    termo_versao_id: body.termo_versao_id, user_id: c.userId, nome: c.nome, email: c.email,
    unidades_ids: todas, unidades_nomes: nomes, ip: c.ip, user_agent: c.ua,
  }).select('id, aceito_em, versao').single();
  if (error && error.code !== '23505') { console.error('aceite', error.message); return [500, { error: 'aceite_nao_registrado' }] as const; }
  await registrarEvento(c, 'termo_aceito', 'info', 'servidor', { versao: aceite?.versao ?? null, unidades_exigidas: unidadesIds.length });
  // Aviso ao administrador geral no Telegram: só depois do aceite gravado, e falha aqui não afeta o aceite.
  if (aceite?.id) {
    emSegundoPlano((async () => {
      const ids = await enfileirarAvisosAceite(c.admin, {
        aceiteId: aceite.id, termoVersaoId: String(body.termo_versao_id), versao: aceite.versao, aceitoEm: aceite.aceito_em,
        userId: c.userId, nome: c.nome, email: c.email, teste: s.modo === 'teste',
      });
      if (ids.length) await processarFilaAvisos(c.admin, ids);
    })());
  }
  return [200, { ok: true, aceito_em: aceite?.aceito_em ?? null }] as const;
}

async function recusar(c: Contexto) {
  const s = await situacao(c);
  const ev = await registrarEvento(c, 'termo_recusado', 'info', 'servidor');
  if (ev) {
    avisarTelegram(c, () => enfileirarAvisoRecusa(c.admin, {
      eventoId: ev.id, quando: ev.criado_em, userId: c.userId, nome: c.nome, email: c.email, teste: s.modo === 'teste',
    }));
  }
  return [200, { ok: true }] as const;
}

interface ResultadoEncerramento {
  unidades?: Array<{ nome: string; usuarios: number }>; total_usuarios?: number; sessoes_encerradas?: number; operacao?: string;
}

/** Aviso de ativação/encerramento ao administrador geral (o evento gravado no banco é a chave). */
async function avisarEncerramento(c: Contexto, r: ResultadoEncerramento | null, teste: boolean, reativado: boolean) {
  const { data: ev } = await c.admin.from('seguranca_eventos').select('id, criado_em')
    .eq('tipo', reativado ? 'aviso_ativado' : 'sessoes_encerradas').order('criado_em', { ascending: false }).limit(1).maybeSingle();
  if (!ev) return;
  avisarTelegram(c, () => enfileirarAvisoAtivacao(c.admin, {
    eventoId: ev.id, quando: ev.criado_em, teste, reativado,
    unidades: r?.unidades || [], totalUsuarios: r?.total_usuarios ?? 0, sessoes: r?.sessoes_encerradas ?? 0,
  }));
}

/** Ativação única: liga o aviso para todos e encerra as sessões uma vez (no banco, numa só transação). */
async function ativar(c: Contexto) {
  const { data, error } = await c.admin.rpc('seguranca_ativar_aviso', { _executor: c.userId, _ip: c.ip, _ua: c.ua });
  if (error) {
    const codigo = ERROS_SESSOES.find((k) => error.message.includes(k)) || 'falha_ativacao';
    if (codigo === 'falha_ativacao') console.error('ativar', error.message);
    return [codigo === 'somente_admin_geral' ? 403 : codigo === 'falha_ativacao' ? 500 : 409, { error: codigo }] as const;
  }
  const r = data as { ja_ativo?: boolean; reativado?: boolean; encerramento?: ResultadoEncerramento };
  if (!r.ja_ativo) await avisarEncerramento(c, r.encerramento ?? null, false, r.reativado === true);
  return [200, r as Json] as const;
}

async function eventoNavegador(c: Contexto, body: Json) {
  if (!eventoNavegadorValido(body.tipo)) return [400, { error: 'evento_invalido' }] as const;
  const umaHora = new Date(Date.now() - 3600_000).toISOString();
  const { count } = await c.admin.from('seguranca_eventos').select('id', { count: 'exact', head: true })
    .eq('user_id', c.userId).eq('origem', 'navegador').gte('criado_em', umaHora);
  if ((count ?? 0) >= LIMITE_EVENTOS_NAVEGADOR_HORA) return [202, { ok: true, descartado: true }] as const;

  const detalhes = detalhesSeguros(body.detalhes);
  const severidade: Severidade = body.tipo === 'exportacao_dados' ? 'info' : 'alerta';
  if (body.tipo === 'tentativa_contornar_aviso') {
    // Uma vez por hora por conta já basta como evidência (evita repetição a cada verificação da tela).
    const { count: ja } = await c.admin.from('seguranca_eventos').select('id', { count: 'exact', head: true })
      .eq('user_id', c.userId).eq('tipo', 'tentativa_contornar_aviso').gte('criado_em', umaHora);
    if ((ja ?? 0) > 0) return [202, { ok: true, descartado: true }] as const;
  }
  await registrarEvento(c, body.tipo, severidade, 'navegador', detalhes);

  if (body.tipo === 'exportacao_dados') {
    const { count: exp } = await c.admin.from('seguranca_eventos').select('id', { count: 'exact', head: true })
      .eq('user_id', c.userId).eq('tipo', 'exportacao_dados').gte('criado_em', umaHora);
    const { count: jaAvisado } = await c.admin.from('seguranca_eventos').select('id', { count: 'exact', head: true })
      .eq('user_id', c.userId).eq('tipo', 'padrao_extracao_anormal').gte('criado_em', umaHora);
    if (exportacaoAnormal(exp ?? 0) && (jaAvisado ?? 0) === 0) {
      await registrarEvento(c, 'padrao_extracao_anormal', 'alerta', 'servidor', { exportacoes_ultima_hora: exp ?? 0 });
    }
  }
  return [200, { ok: true }] as const;
}

async function listarUsuariosAuth(admin: SupabaseClient) {
  const mapa = new Map<string, { email: string | null; nome: string | null }>();
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error('usuarios_indisponiveis');
    for (const u of data.users) mapa.set(u.id, { email: u.email ?? null, nome: (u.user_metadata?.full_name as string) || null });
    if (data.users.length < 1000) break;
  }
  return mapa;
}

async function painel(c: Contexto) {
  const a = c.admin;
  emSegundoPlano(processarFilaAvisos(a));
  const [versoes, unidades, cfg, eventos, controles, avisos] = await Promise.all([
    a.from('termos_versoes').select('id, codigo, versao, titulo, conteudo, conteudo_hash, unidades_alvo, ativo, publicado_em').order('versao', { ascending: false }),
    a.from('unidades').select('id, nome, ativo').order('nome'),
    a.from('app_config').select('chave, valor').in('chave', ['termo_pi_modo', 'seguranca_admin_geral_ids', 'termo_pi_isentos_ids']),
    a.from('seguranca_eventos').select('id, tipo, severidade, origem, user_id, email, unidade_ref, detalhes, ip, criado_em').order('criado_em', { ascending: false }).limit(300),
    a.from('seguranca_controles').select('id, escopo, alvo_user_id, alvo_unidade_id, acao, motivo, criado_por, criado_em').order('criado_em', { ascending: false }).limit(500),
    a.from('termo_notificacoes_telegram').select('id, tipo, aceite_id, unidade_id, status, tentativas, ultimo_erro, enviado_em, proxima_tentativa_em, criado_em').order('criado_em', { ascending: false }).limit(200),
  ]);
  const ativo = (versoes.data || []).find((v: { ativo: boolean }) => v.ativo) as { id: string; unidades_alvo: string[] } | undefined;
  const alvo = ativo?.unidades_alvo || [];
  const cfgMap = Object.fromEntries((cfg.data || []).map((r: { chave: string; valor: string }) => [r.chave, r.valor]));
  const adminGeral = String(cfgMap.seguranca_admin_geral_ids || '').split(',').map((s) => s.trim()).filter(uuidValido);
  const isentos = String(cfgMap.termo_pi_isentos_ids || '').split(',').map((s) => s.trim()).filter(uuidValido);

  const [vinculos, papeis, aceites, auth] = await Promise.all([
    a.from('user_unidades').select('user_id, unidade_id'),
    a.from('user_roles').select('user_id, role'),
    a.from('termos_aceites').select('id, termo_versao_id, versao, user_id, nome, email, unidades_nomes, aceito_em, ip, user_agent').order('aceito_em', { ascending: false }),
    listarUsuariosAuth(a),
  ]);
  const unidadesPorUsuario = new Map<string, string[]>();
  for (const v of vinculos.data || []) {
    const l = unidadesPorUsuario.get(v.user_id) || [];
    l.push(v.unidade_id);
    unidadesPorUsuario.set(v.user_id, l);
  }
  const papelPorUsuario = new Map((papeis.data || []).map((p: { user_id: string; role: string }) => [p.user_id, p.role]));
  const aceitePorUsuario = new Map<string, { aceito_em: string; versao: number }>();
  for (const ac of aceites.data || []) if (ac.termo_versao_id === ativo?.id && !aceitePorUsuario.has(ac.user_id)) aceitePorUsuario.set(ac.user_id, ac);
  const ultimoUsuario = new Map<string, string>();
  const ultimaUnidade = new Map<string, string>();
  for (const ct of controles.data || []) {
    if (ct.escopo === 'usuario' && !ultimoUsuario.has(ct.alvo_user_id)) ultimoUsuario.set(ct.alvo_user_id, ct.acao);
    if (ct.escopo === 'unidade' && !ultimaUnidade.has(ct.alvo_unidade_id)) ultimaUnidade.set(ct.alvo_unidade_id, ct.acao);
  }

  const usuarios = [...unidadesPorUsuario.entries()]
    .filter(([, us]) => us.some((u) => alvo.includes(u)))
    .map(([id, us]) => {
      const info = auth.get(id);
      const ehGeral = papelPorUsuario.get(id) === 'admin' && adminGeral.includes(id);
      const ac = aceitePorUsuario.get(id);
      return {
        user_id: id, nome: info?.nome ?? null, email: info?.email ?? null, papel: papelPorUsuario.get(id) ?? null,
        unidades: us,
        situacao: ehGeral ? 'dispensado' : ultimoUsuario.get(id) === 'revogar' ? 'revogado' : ac ? 'aceito' : isentos.includes(id) ? 'isento' : 'pendente',
        aceito_em: ac?.aceito_em ?? null,
        versao_aceita: ac?.versao ?? null,
        acesso: ultimoUsuario.get(id) === 'revogar' ? 'revogado' : 'liberado',
      };
    })
    .sort((x, y) => (x.nome || x.email || '').localeCompare(y.nome || y.email || ''));

  return [200, {
    modo: cfgMap.termo_pi_modo || 'desligado',
    termo_ativo_id: ativo?.id ?? null,
    versoes: versoes.data || [],
    unidades: (unidades.data || []).map((u: { id: string; nome: string; ativo: boolean }) => ({
      ...u, alvo: alvo.includes(u.id), acesso: ultimaUnidade.get(u.id) === 'revogar' ? 'revogado' : 'liberado',
    })),
    usuarios,
    eventos: eventos.data || [],
    controles: controles.data || [],
    total_aceites: (aceites.data || []).length,
    avisos_telegram: avisos.data || [],
  }] as const;
}

async function controle(c: Contexto, body: Json) {
  const pedido = lerPedidoControle(body);
  if (!pedido) return [400, { error: 'pedido_invalido' }] as const;
  if (pedido.escopo === 'usuario' && pedido.alvo === c.userId) return [400, { error: 'nao_pode_revogar_a_propria_conta' }] as const;
  const { error } = await c.admin.from('seguranca_controles').insert({
    escopo: pedido.escopo,
    alvo_user_id: pedido.escopo === 'usuario' ? pedido.alvo : null,
    alvo_unidade_id: pedido.escopo === 'unidade' ? pedido.alvo : null,
    acao: pedido.acao, motivo: pedido.motivo, criado_por: c.userId,
  });
  if (error) { console.error('controle', error.message); return [400, { error: 'controle_nao_registrado' }] as const; }
  await registrarEvento(c, pedido.acao === 'revogar' ? 'acesso_revogado' : 'acesso_liberado', 'info', 'servidor',
    { escopo: pedido.escopo, alvo: pedido.alvo }, pedido.escopo === 'unidade' ? pedido.alvo : null);
  return [200, { ok: true }] as const;
}

async function exportar(c: Contexto) {
  const { data, error } = await c.admin.from('termos_aceites')
    .select('user_id, nome, email, unidades_nomes, versao, titulo, conteudo_hash, conteudo, aceito_em, ip, user_agent')
    .order('aceito_em', { ascending: true });
  if (error) return [500, { error: 'exportacao_indisponivel' }] as const;
  await registrarEvento(c, 'exportacao_registros_aceite', 'info', 'servidor', { registros: (data || []).length });
  return [200, { registros: data || [] }] as const;
}

const ERROS_SESSOES = ['somente_admin_geral', 'termo_inexistente', 'ja_executado', 'nenhum_usuario_de_teste', 'aviso_desligado'];

/** Encerramento coletivo das sessões: simulação conta; execução exige confirmação escrita. */
async function sessoes(c: Contexto, body: Json) {
  const simular = body.simular !== false;
  if (!simular && body.confirmo !== 'ENCERRAR') return [400, { error: 'confirmacao_necessaria' }] as const;
  const { data, error } = await c.admin.rpc('seguranca_encerrar_sessoes', { _executor: c.userId, _simular: simular, _ip: c.ip, _ua: c.ua });
  if (error) {
    const codigo = ERROS_SESSOES.find((k) => error.message.includes(k)) || 'falha_encerramento';
    if (codigo === 'falha_encerramento') console.error('sessoes', error.message);
    return [codigo === 'somente_admin_geral' ? 403 : codigo === 'falha_encerramento' ? 500 : 409, { error: codigo }] as const;
  }
  if (!simular) {
    const r = data as ResultadoEncerramento;
    await avisarEncerramento(c, r, r.operacao === 'teste', false);
  }
  return [200, data as Json] as const;
}

const ACOES_ADMIN = new Set(['painel', 'controle', 'exportar', 'sessoes', 'ativar']);

Deno.serve(async (req) => {
  const cors = adminCorsHeaders(req);
  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (req.method !== 'POST') return json(405, { error: 'metodo_nao_permitido' });

  const url = Deno.env.get('SUPABASE_URL') ?? '';
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const auth = req.headers.get('Authorization') || '';
  if (!url || !service) return json(500, { error: 'indisponivel' });

  // Agendamento: só repete avisos pendentes do Telegram (nenhuma outra ação aceita o segredo do agendamento).
  if (req.headers.has('x-cron-secret')) {
    const cron = (await authorizeCronOnly(req));
    if (!cron.ok) return json(cron.status ?? 401, { error: 'nao_autorizado' });
    const adminCron = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
    try {
      return json(200, await processarFilaAvisos(adminCron));
    } catch (e) {
      console.error('avisos_cron', (e as Error).message);
      return json(500, { error: 'falha_interna' });
    }
  }
  if (!auth.startsWith('Bearer ')) return json(401, { error: 'nao_autenticado' });

  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: u, error: ue } = await admin.auth.getUser(auth.slice(7));
  if (ue || !u?.user) return json(401, { error: 'nao_autenticado' });

  const c: Contexto = {
    admin, userId: u.user.id, email: u.user.email ?? null,
    nome: (u.user.user_metadata?.full_name as string) || null,
    ip: ipDoCliente(req.headers), ua: navegador(req.headers),
  };

  let body: Json = {};
  try { body = await req.json(); } catch { return json(400, { error: 'corpo_invalido' }); }
  const acao = String(body.acao || '');

  try {
    if (ACOES_ADMIN.has(acao) && !(await ehAdminGeral(c))) {
      await registrarEvento(c, 'violacao_permissao', 'alerta', 'servidor', { acao });
      return json(403, { error: 'acesso_negado' });
    }
    const [status, resposta] =
      acao === 'aceitar' ? await aceitar(c, body)
      : acao === 'recusar' ? await recusar(c)
      : acao === 'evento' ? await eventoNavegador(c, body)
      : acao === 'painel' ? await painel(c)
      : acao === 'controle' ? await controle(c, body)
      : acao === 'exportar' ? await exportar(c)
      : acao === 'sessoes' ? await sessoes(c, body)
      : acao === 'ativar' ? await ativar(c)
      : [400, { error: 'acao_desconhecida' }] as const;
    return json(status, resposta);
  } catch (e) {
    console.error('seguranca-termo', (e as Error).message);
    return json(500, { error: 'falha_interna' });
  }
});
