import { escopoDireto, pedidoDireto, sha256Hex } from './acompanhamentoDireto.ts';

/** Server-only candidate; the previous direct flag cannot activate this new transport. */
export function apiKeyHabilitada(direto: string, apiKeyAtiva: string, chave: string) {
  return direto === 'true' && apiKeyAtiva === 'true' && chave.trim() !== '';
}

export function usuarioAtivoCRM(user: { id: string; banned_until?: string; deleted_at?: string } | null, id: string, agora = Date.now()) {
  if (!user || user.id !== id || user.deleted_at) return false;
  if (!user.banned_until) return true;
  const fim = Date.parse(user.banned_until);
  return Number.isFinite(fim) && fim <= agora;
}

const SETUBAL_CRM = '00000000-0000-0000-0000-000000000000';
/** Intersect current server permissions with the approved pilot; no client list is accepted. */
export function escopoApiKey(unidadesCRM: readonly string[], selecionada: string) {
  if (selecionada !== SETUBAL_CRM) throw new Error('sem_cobertura');
  return escopoDireto(unidadesCRM.filter(id => id === SETUBAL_CRM), selecionada);
}

export async function pedidoApiKey(chave: string, usuario: string, sessao: string, unidadesCRM: readonly string[], selecionada: string,
  aba: string, cursor: string | null, limite: number, dias?: number, inicio?: string, fim?: string) {
  // Fail closed; never reflect malformed credentials in an exception or log.
  if (!chave.trim() || /[\r\n]/.test(chave)) throw new Error('configuracao_invalida');
  if (!usuario || !sessao) throw new Error('sessao_invalida');
  const escopo = escopoApiKey(unidadesCRM, selecionada);
  const crmUserRef = await sha256Hex(`evo-crm:usuario:${usuario}`);
  const pedido = pedidoDireto(aba, escopo.unidadeOS, crmUserRef, cursor, limite, dias, inicio, fim);
  const headers = {
    Authorization: `Bearer ${chave}`,
    'Content-Type': 'application/json',
    'x-crm-user-ref': crmUserRef,
    // A stable reference to the validated session, never its bearer token or raw id.
    'x-crm-session-ref': await sha256Hex(`sessao:${sessao}`),
    // EVO OS requires a JSON array of unique lowercase UUIDs.
    'x-crm-unit-ids': JSON.stringify([...new Set(escopo.unidadesOS.map(id => id.toLowerCase()))]),
  };
  return { escopo, pedido, init: { method: 'POST', headers, body: JSON.stringify(pedido) } satisfies RequestInit };
}