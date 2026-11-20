// Fila de avisos do termo no Telegram: cria (sem duplicar), envia ao administrador geral e repete falhas.
// O token do bot só é lido no servidor (botToken). Nada aqui pode desfazer ou travar o aceite.
// deno-lint-ignore no-explicit-any
type SupabaseClient = any;
import { botToken, TELEGRAM_API } from './telegram.ts';
import {
  alertaVaiAoTelegram, chaveAceite, chaveAlerta, chaveAtivacao, chaveRecusa, chaveUnidadeCompleta, classificarFalhaRede,
  classificarResposta, detalheAlerta, MAX_TENTATIVAS, proximaTentativa, textoAceite, textoAlerta, textoAtivacao, textoRecusa,
  textoUnidadeCompleta, unidadesCompletas, type Pessoa, type ResultadoEnvio, type ResumoUnidade, type UnidadeEncerrada,
} from './termoAvisoTelegramRegras.ts';

const TEMPO_LIMITE_MS = 10_000;

async function enviar(chatId: number, texto: string, fetcher: typeof fetch = fetch): Promise<ResultadoEnvio> {
  const controle = new AbortController();
  let expirou = false;
  const timer = setTimeout(() => { expirou = true; controle.abort(); }, TEMPO_LIMITE_MS);
  try {
    const r = await fetcher(`${TELEGRAM_API}/bot${botToken()}/sendMessage`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: controle.signal,
      body: JSON.stringify({ chat_id: chatId, text: texto, parse_mode: 'HTML', disable_web_page_preview: true }),
    });
    let corpo: { ok?: boolean; result?: { message_id?: number } } | null = null;
    try { corpo = await r.json(); } catch { corpo = null; }
    // Resposta 2xx sem corpo legível: pode ter chegado.
    if (r.status >= 200 && r.status < 300 && corpo === null) return { tipo: 'incerto', erro: 'Resposta do Telegram ilegível' };
    return classificarResposta(r.status, corpo);
  } catch (e) {
    return classificarFalhaRede(e, expirou);
  } finally {
    clearTimeout(timer);
  }
}

export function idsAdminGeral(valor: unknown): string[] {
  return String(valor || '').split(',').map((s) => s.trim())
    .filter((s) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s));
}

interface NovoAceite {
  aceiteId: string; termoVersaoId: string; versao: number; aceitoEm: string;
  userId: string; nome: string | null; email: string | null; teste: boolean;
}

/** Cria os avisos do aceite (e de unidade completa) na fila. Chave única = nunca duplica. Retorna os ids criados. */
export async function enfileirarAvisosAceite(admin: SupabaseClient, a: NovoAceite): Promise<string[]> {
  const [{ data: cfg }, { data: termo }, { data: vinculos }, { data: papel }] = await Promise.all([
    admin.from('app_config').select('valor').eq('chave', 'seguranca_admin_geral_ids').maybeSingle(),
    admin.from('termos_versoes').select('unidades_alvo').eq('id', a.termoVersaoId).maybeSingle(),
    admin.from('user_unidades').select('unidade_id').eq('user_id', a.userId),
    admin.from('user_roles').select('role').eq('user_id', a.userId).limit(1).maybeSingle(),
  ]);
  const destinos = idsAdminGeral(cfg?.valor);
  if (destinos.length === 0) return [];
  const alvo: string[] = termo?.unidades_alvo || [];
  const unidades = (vinculos || []).map((v: { unidade_id: string }) => v.unidade_id).filter((u: string) => alvo.includes(u));
  const { data: resumoBruto } = await admin.rpc('termo_resumo_unidades', { _termo: a.termoVersaoId, _unidades: unidades });
  const resumo = (resumoBruto || []) as ResumoUnidade[];

  const texto = textoAceite({
    nome: a.nome, email: a.email, cargo: papel?.role ?? null, aceitoEm: a.aceitoEm, versao: a.versao,
    aceiteId: a.aceiteId, unidades: resumo, teste: a.teste,
  });
  const linhas: Array<Record<string, unknown>> = [];
  for (const d of destinos) {
    linhas.push({ chave: chaveAceite(a.aceiteId, d), tipo: 'aceite', termo_versao_id: a.termoVersaoId, aceite_id: a.aceiteId, destinatario: d, texto });
    for (const u of unidadesCompletas(resumo)) {
      linhas.push({
        chave: chaveUnidadeCompleta(a.termoVersaoId, u.id, d), tipo: 'unidade_completa', termo_versao_id: a.termoVersaoId,
        aceite_id: a.aceiteId, unidade_id: u.id, destinatario: d, texto: textoUnidadeCompleta(u, a.versao, a.aceitoEm, a.teste),
      });
    }
  }
  return await gravarFila(admin, linhas);
}

/** Grava na fila sem duplicar (chave única); devolve só as linhas novas. */
async function gravarFila(admin: SupabaseClient, linhas: Array<Record<string, unknown>>): Promise<string[]> {
  if (!linhas.length) return [];
  const { data, error } = await admin.from('termo_notificacoes_telegram')
    .upsert(linhas, { onConflict: 'chave', ignoreDuplicates: true }).select('id');
  if (error) { console.error('termo_aviso_fila', error.message); return []; }
  return (data || []).map((r: { id: string }) => r.id);
}

async function destinosEtermo(admin: SupabaseClient) {
  const [{ data: cfg }, { data: termo }] = await Promise.all([
    admin.from('app_config').select('valor').eq('chave', 'seguranca_admin_geral_ids').maybeSingle(),
    admin.from('termos_versoes').select('id, versao, unidades_alvo').eq('ativo', true).eq('codigo', 'propriedade_intelectual')
      .order('versao', { ascending: false }).limit(1).maybeSingle(),
  ]);
  return { destinos: idsAdminGeral(cfg?.valor), termo: termo as { id: string; versao: number; unidades_alvo: string[] } | null };
}

/** Cargo e unidades (nomes) de uma conta; o nome e o e-mail vêm da conta autenticada. */
async function pessoa(admin: SupabaseClient, userId: string, nome: string | null, email: string | null): Promise<Pessoa & { unidadesIds: string[] }> {
  const [{ data: papel }, { data: vinculos }] = await Promise.all([
    admin.from('user_roles').select('role').eq('user_id', userId).limit(1).maybeSingle(),
    admin.from('user_unidades').select('unidade_id, unidades(nome)').eq('user_id', userId),
  ]);
  const vs = (vinculos || []) as Array<{ unidade_id: string; unidades: { nome: string } | null }>;
  return {
    nome, email, cargo: papel?.role ?? null,
    unidades: vs.map((v) => v.unidades?.nome).filter((n): n is string => !!n).sort(),
    unidadesIds: vs.map((v) => v.unidade_id),
  };
}

async function resumo(admin: SupabaseClient, termoId: string, unidades: string[]): Promise<ResumoUnidade[]> {
  if (!unidades.length) return [];
  const { data } = await admin.rpc('termo_resumo_unidades', { _termo: termoId, _unidades: unidades });
  return (data || []) as ResumoUnidade[];
}

export async function contaDeTeste(admin: SupabaseClient, userId: string): Promise<boolean> {
  const { data } = await admin.from('app_config').select('valor').eq('chave', 'termo_pi_usuarios_teste').maybeSingle();
  return idsAdminGeral(data?.valor).includes(userId);
}

interface Quem { userId: string; nome: string | null; email: string | null }

export async function enfileirarAvisoRecusa(admin: SupabaseClient, q: Quem & { eventoId: string; quando: string; teste: boolean }) {
  const { destinos, termo } = await destinosEtermo(admin);
  if (!destinos.length || !termo) return [];
  const p = await pessoa(admin, q.userId, q.nome, q.email);
  const r = await resumo(admin, termo.id, p.unidadesIds.filter((u) => termo.unidades_alvo.includes(u)));
  const texto = textoRecusa(p, q.quando, termo.versao, r, q.teste);
  return await gravarFila(admin, destinos.map((d) => ({ chave: chaveRecusa(q.eventoId, d), tipo: 'recusa', termo_versao_id: termo.id, destinatario: d, texto })));
}

export async function enfileirarAvisoAtivacao(admin: SupabaseClient, a: {
  eventoId: string; quando: string; teste: boolean; reativado: boolean;
  unidades: UnidadeEncerrada[]; totalUsuarios: number; sessoes: number;
}) {
  const { destinos, termo } = await destinosEtermo(admin);
  if (!destinos.length || !termo) return [];
  const pend = await resumo(admin, termo.id, termo.unidades_alvo);
  const texto = textoAtivacao({ ...a, versao: termo.versao, pendentes: pend });
  return await gravarFila(admin, destinos.map((d) => ({ chave: chaveAtivacao(a.eventoId, d), tipo: 'ativacao', termo_versao_id: termo.id, destinatario: d, texto })));
}

/** Alerta de segurança: no máximo um por pessoa, tipo e hora; nunca suspende ninguém. */
export async function enfileirarAvisoAlerta(admin: SupabaseClient, q: Quem & { tipo: string; detalhes: Record<string, unknown>; quando?: Date }) {
  if (!alertaVaiAoTelegram(q.tipo)) return [];
  const { destinos, termo } = await destinosEtermo(admin);
  if (!destinos.length || !termo) return [];
  const quando = q.quando ?? new Date();
  const [p, teste] = await Promise.all([pessoa(admin, q.userId, q.nome, q.email), contaDeTeste(admin, q.userId)]);
  const texto = textoAlerta(q.tipo, p, quando.toISOString(), detalheAlerta(q.tipo, q.detalhes), teste);
  return await gravarFila(admin, destinos.map((d) => ({
    chave: chaveAlerta(q.tipo, q.userId, quando, d), tipo: 'alerta', termo_versao_id: termo.id, destinatario: d, texto,
  })));
}

interface LinhaFila { id: string; destinatario: string; texto: string; status: string; tentativas: number; tipo: string }

/** Envia avisos vencidos da fila (ou só os ids indicados). Cada aviso é reservado antes do envio. */
export async function processarFilaAvisos(admin: SupabaseClient, ids?: string[]): Promise<{ enviados: number; falhas: number }> {
  const agora = new Date().toISOString();
  // Reserva interrompida no meio (função caiu): pode ter chegado, então não reenvia sozinho.
  await admin.from('termo_notificacoes_telegram')
    .update({ status: 'incerto', ultimo_erro: 'Envio interrompido; confira no Telegram', atualizado_em: agora })
    .eq('status', 'enviando').lt('atualizado_em', new Date(Date.now() - 10 * 60_000).toISOString());

  let q = admin.from('termo_notificacoes_telegram').select('id, destinatario, texto, status, tentativas, tipo')
    .in('status', ['pendente', 'falhou']).lt('tentativas', MAX_TENTATIVAS).lte('proxima_tentativa_em', agora)
    .order('criado_em', { ascending: true }).limit(20);
  if (ids && ids.length) q = q.in('id', ids);
  const { data: fila } = await q;
  let enviados = 0, falhas = 0;

  for (const n of (fila || []) as LinhaFila[]) {
    const tentativas = n.tentativas + 1;
    const { data: reservado } = await admin.from('termo_notificacoes_telegram')
      .update({ status: 'enviando', tentativas, atualizado_em: new Date().toISOString() })
      .eq('id', n.id).eq('status', n.status).eq('tentativas', n.tentativas).select('id');
    if (!reservado || reservado.length === 0) continue; // outro processo já pegou

    const { data: tg } = await admin.from('telegram_users').select('telegram_user_id')
      .eq('user_id', n.destinatario).eq('status', 'conectado').not('telegram_user_id', 'is', null).limit(1).maybeSingle();
    let feitas = tentativas;
    let r: ResultadoEnvio = tg?.telegram_user_id
      ? await enviar(Number(tg.telegram_user_id), n.texto)
      : { tipo: 'repetir', erro: 'Administrador geral sem Telegram vinculado' };
    // Primeira tentativa recusada com certeza (não chegou): tenta de novo logo em seguida.
    if (tg?.telegram_user_id && feitas === 1 && (r.tipo === 'repetir' || r.tipo === 'definitivo')) {
      await new Promise((ok) => setTimeout(ok, 3000));
      feitas = 2;
      await admin.from('termo_notificacoes_telegram').update({ tentativas: feitas, atualizado_em: new Date().toISOString() }).eq('id', n.id);
      r = await enviar(Number(tg.telegram_user_id), n.texto);
    }

    const quando = new Date();
    if (r.tipo === 'enviado') {
      enviados++;
      await admin.from('termo_notificacoes_telegram').update({
        status: 'enviado', enviado_em: quando.toISOString(), telegram_message_id: r.messageId, ultimo_erro: null, atualizado_em: quando.toISOString(),
      }).eq('id', n.id);
    } else {
      falhas++;
      const prox = proximaTentativa(feitas, quando);
      await admin.from('termo_notificacoes_telegram').update({
        status: r.tipo === 'incerto' ? 'incerto' : 'falhou', ultimo_erro: r.erro, atualizado_em: quando.toISOString(),
        ...(prox ? { proxima_tentativa_em: prox.toISOString() } : {}),
      }).eq('id', n.id);
    }
    if (tg?.telegram_user_id) {
      await admin.from('telegram_message_logs').insert({
        recipient_type: 'usuario', recipient_id: n.destinatario, telegram_chat_id: Number(tg.telegram_user_id),
        message_type: `termo_${n.tipo}`,
        status: r.tipo === 'enviado' ? 'enviado' : 'erro', error_message: r.tipo === 'enviado' ? null : r.erro,
      });
    }
  }
  return { enviados, falhas };
}
