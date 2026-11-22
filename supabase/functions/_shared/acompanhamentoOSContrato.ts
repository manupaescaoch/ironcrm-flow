export const CALLBACK_OS = 'https://ironclub-app.com/oauth/evo-os/callback';
export const ISSUER_OS = 'https://sjhkeclyswawpupttdub.supabase.co/auth/v1';
export const LEITOR_OS = 'https://sjhkeclyswawpupttdub.supabase.co/functions/v1/crm-acompanhamento';
export const SCOPE_OS = 'openid';
export const ABAS_OS = ['central','renovacoes','frequencia','treinos','vencidos_professor','aniversariantes','experiencia','comercial','operacao'] as const;
export type AbaOS = typeof ABAS_OS[number];
export const COBERTURA_OS: readonly AbaOS[] = ['aniversariantes','frequencia'];
export function acessoCRM(roles: string[], paginas: string[] | null, unidadeVisivel: boolean, vinculada: boolean, bloqueadas: string[], unidade: string) {
  return roles.some(r => ['admin','moderator','user','coordenador','gerente'].includes(r)) &&
    (paginas === null || paginas.includes('/crm')) && unidadeVisivel &&
    (roles.includes('admin') || vinculada) && !bloqueadas.includes(unidade);
}
export function pedidoOS(aba: string, unidade: string, referencia: string, cursor: string | null, limite = 100) {
  if (!(ABAS_OS as readonly string[]).includes(aba) || !/^[\da-f-]{36}$/i.test(unidade) ||
    !/^[A-Za-z0-9_-]{8,64}$/.test(referencia) || !Number.isInteger(limite) || limite < 1 || limite > 200 ||
    (cursor !== null && (!/^\d+$/.test(cursor) || Number(cursor) > 100000))) throw new Error('pedido_invalido');
  return { aba: aba as AbaOS, unit_id: unidade, crm_user_ref: referencia, ...(cursor === null ? {} : { cursor }), limite };
}
const object = (v: unknown): Record<string, unknown> => v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string,unknown> : {};
const texto = (v: unknown, max = 200) => typeof v === 'string' ? v.slice(0,max) : null;
const numero = (v: unknown) => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 ? v : null;
/** Never forward OS envelopes wholesale: tokens, locations, lists and extra fields are dropped. */
export function respostaOS(raw: unknown, aba: AbaOS, unit: string, cursor: string | null) {
  const r = object(raw);
  if (r.versao !== '1.0' || r.aba !== aba || r.unit_id !== unit || typeof r.gerado_em !== 'string' || !Number.isFinite(Date.parse(r.gerado_em))) throw new Error('resposta_invalida');
  if (r.status === 'indisponivel' || !COBERTURA_OS.includes(aba)) return { estado: 'indisponivel', motivo: 'sem_cobertura' };
  if (r.status !== 'ok') throw new Error('resposta_invalida');
  if (aba === 'aniversariantes') {
    if (r.fonte !== 'E2' || !Array.isArray(r.itens) || r.itens.length > 200 || numero(r.total) === null ||
      (r.proximo_cursor !== null && (typeof r.proximo_cursor !== 'string' || !/^\d+$/.test(r.proximo_cursor) || r.proximo_cursor === cursor))) throw new Error('resposta_invalida');
    const itens = r.itens.map(v => {
      const i = object(v);
      if (typeof i.student_uid !== 'string' || !i.student_uid.startsWith(`${unit}:`) || i.ativo !== true) throw new Error('resposta_invalida');
      const fone = typeof i.telefone === 'string' ? i.telefone.replace(/\D/g,'') : '';
      return { student_uid: i.student_uid, nome: texto(i.nome), nascimento: /^\d{4}-\d{2}-\d{2}$/.test(String(i.nascimento)) ? i.nascimento : null,
        telefone: /^(55)?\d{10,11}$/.test(fone) ? fone : null, ativo: true };
    });
    if (new Set(itens.map(i => i.student_uid)).size !== itens.length || Number(r.total) < itens.length) throw new Error('resposta_invalida');
    return { estado: 'ok', aba, atualizadoEm: r.gerado_em, itens, total: r.total, proximoCursor: r.proximo_cursor };
  }
  // The exclusive reader currently omits period/disponivel from E5 and labels source E3.
  // Preserve only suppressed-safe aggregates; do not claim a complete window or retention rate.
  const a = object(r.agregados);
  const faixas = Array.isArray(a.faixas) ? a.faixas.map(v => { const f = object(v); return { faixa: texto(f.faixa), ativos: numero(f.ativos), ausentes: numero(f.ausentes) }; }) : null;
  return { estado: 'ok', aba, atualizadoEm: r.gerado_em, parcial: true, faixas,
    indicadores: { ausentes: null, baixaFrequencia: null, alertasRetencao: null }, motivo: 'janela_e_cobertura_nao_informadas' };
}
/** No retries, redirects, response-body leakage, or unbounded body consumption. */
export async function httpOS(url: string, init: RequestInit, fetcher: typeof fetch = fetch) {
  const allowed = [LEITOR_OS, `${ISSUER_OS}/oauth/token`];
  if (!allowed.includes(url)) throw new Error('destino_invalido');
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetcher(url, { ...init, redirect: 'error', signal: controller.signal });
    if (!response.ok) { await response.body?.cancel(); return { status: response.status, body: null }; }
    const reader = response.body?.getReader();
    if (!reader) throw new Error('resposta_invalida');
    let size = 0, text = ''; const decoder = new TextDecoder();
    while (true) {
      const part = await reader.read(); if (part.done) break;
      size += part.value.length; if (size > 1024 * 1024) { await reader.cancel(); throw new Error('resposta_excessiva'); }
      text += decoder.decode(part.value,{stream:true});
    }
    return { status: response.status, body: JSON.parse(text + decoder.decode()) as unknown };
  } finally { clearTimeout(timer); }
}