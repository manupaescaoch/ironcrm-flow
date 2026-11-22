import { LEITOR_OS, COBERTURA_OS, pedidoOS, type AbaOS } from './acompanhamentoOSContrato.ts';

/** Direct OS v2 reader: one-shot ES256 declaration, no OAuth/callback. */
export const FINALIDADE_DIRETA = 'acompanhamento_alunos';
export const TYP_DIRETO = 'evo-crm-request+jwt';
export const METODO_DIRETO = 'POST';
export const CAMINHO_DIRETO = '/functions/v1/crm-acompanhamento';
export const DIAS_PADRAO = 30;
/** Environment-specific CRM issuer, approved in the OS registry; never the legacy literal. */
export function emissorCRM(valor: string) {
  const v = (valor ?? '').trim();
  if (v.length < 8 || v.length > 200 || /\s/.test(v) || v === 'evo-crm') throw new Error('emissor_invalido');
  return v;
}
export const VALIDADE_MAX_S = 60;
export const DIAS_FREQUENCIA = [7, 14, 21, 30] as const;

export function pedidoDireto(aba: string, unidadeOS: string, ref: string, cursor: string | null, limite: number, dias?: number) {
  if (!(COBERTURA_OS as readonly string[]).includes(aba)) throw new Error('sem_cobertura');
  const base = pedidoOS(aba, unidadeOS, ref, cursor, limite);
  if (aba === 'frequencia') {
    const d = dias ?? DIAS_PADRAO;
    if (!(DIAS_FREQUENCIA as readonly number[]).includes(d)) throw new Error('pedido_invalido');
    return { ...base, dias: d };
  }
  if (dias !== undefined) throw new Error('pedido_invalido');
  return base;
}

const b64url = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const enc = (v: unknown) => b64url(new TextEncoder().encode(JSON.stringify(v)));
export async function sha256Hex(text: string) {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
  return [...d].map(x => x.toString(16).padStart(2, '0')).join('');
}

export interface DadosDeclaracao { kid: string; emissor: string; crmUserRef: string; sessao: string; unidadeOS: string; aba: AbaOS; corpo: string; agora?: number; nonce?: string; validade?: number }
/** Signs over the exact body bytes sent; session id is hashed so it never leaves the CRM. */
export async function assinarDeclaracao(chave: CryptoKey, d: DadosDeclaracao) {
  const validade = d.validade ?? VALIDADE_MAX_S;
  if (!Number.isInteger(validade) || validade < 1 || validade > VALIDADE_MAX_S) throw new Error('validade_invalida');
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(d.kid)) throw new Error('kid_invalido');
  const iss = emissorCRM(d.emissor);
  const iat = Math.floor((d.agora ?? Date.now()) / 1000);
  const claims = {
    iss, aud: LEITOR_OS, purpose: FINALIDADE_DIRETA, sub: d.crmUserRef, method: METODO_DIRETO, path: CAMINHO_DIRETO,
    sid: await sha256Hex(`sessao:${d.sessao}`), unit_id: d.unidadeOS, aba: d.aba,
    body_sha256: await sha256Hex(d.corpo), jti: d.nonce ?? crypto.randomUUID(), iat, nbf: iat, exp: iat + validade,
  };
  const input = `${enc({ alg: 'ES256', typ: TYP_DIRETO, kid: d.kid })}.${enc(claims)}`;
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, chave, new TextEncoder().encode(input)));
  return { token: `${input}.${b64url(sig)}`, claims };
}

export async function importarChavePrivada(jwkTexto: string) {
  const jwk = JSON.parse(jwkTexto);
  if (jwk?.kty !== 'EC' || jwk.crv !== 'P-256' || typeof jwk.d !== 'string') throw new Error('chave_invalida');
  return crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
}

/** Closed mapping of OS statuses; bodies of errors are never forwarded. */
export function erroDireto(status: number, retryAfter: string | null) {
  if (status === 401 || status === 403) return { http: 403, corpo: { estado: 'sem_acesso', motivo: 'revogada_ou_nao_autorizada' } };
  if (status === 409 || status === 422) return { http: 409, corpo: { estado: 'indisponivel', motivo: 'sem_cobertura' } };
  if (status === 429) {
    const s = Number(retryAfter); return { http: 429, corpo: { estado: 'limite', tentarEmSegundos: Number.isInteger(s) && s > 0 && s <= 3600 ? s : 60 } };
  }
  return { http: 503, corpo: { estado: 'indisponivel', motivo: 'falha_leitura' } };
}

/** Best-effort local limiter per user (per instance); OS remains authoritative. */
export function criarLimitador(max = 20, janelaMs = 60_000, agora = Date.now) {
  const mapa = new Map<string, number[]>();
  return (chave: string) => {
    const t = agora(), lista = (mapa.get(chave) ?? []).filter(x => t - x < janelaMs);
    if (lista.length >= max) { mapa.set(chave, lista); return false; }
    lista.push(t); mapa.set(chave, lista); return true;
  };
}

/* ---- Exclusive v2 response normalizer (OAuth v1 respostaOS stays untouched). ---- */
const obj = (v: unknown) => { if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('resposta_invalida'); return v as Record<string, unknown>; };
const dataOuNull = (v: unknown) => { if (v === null || v === undefined) return null; if (typeof v !== 'string' || !Number.isFinite(Date.parse(v))) throw new Error('resposta_invalida'); return v; };
const numOuNull = (v: unknown) => { if (v === null || v === undefined) return null; if (typeof v === 'number' && Number.isFinite(v)) return v; if (typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v)) return v; throw new Error('resposta_invalida'); };
const txtOuNull = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 200) : null);
const ESTADOS_COB = ['completa', 'parcial', 'indisponivel'];
function cobertura(v: unknown) {
  if (v === null || v === undefined) return { estado: 'indisponivel' as const, motivo: null };
  if (typeof v === 'string') { if (!ESTADOS_COB.includes(v)) throw new Error('resposta_invalida'); return { estado: v, motivo: null }; }
  const c = obj(v); const estado = String(c.estado ?? c.status ?? '');
  if (!ESTADOS_COB.includes(estado)) throw new Error('resposta_invalida');
  return { estado, motivo: txtOuNull(c.motivo ?? c.reason_code) };
}
/** Keeps every numeric field as-is or null; never derives rates. */
function agregadoLivre(v: unknown): Record<string, number | string | null> | null {
  if (v === null || v === undefined) return null;
  const o = obj(v), r: Record<string, number | string | null> = {};
  for (const [k, x] of Object.entries(o)) { if (!/^[a-z0-9_]{1,64}$/.test(k)) throw new Error('resposta_invalida'); r[k] = typeof x === 'string' && !/^-?\d/.test(x) ? txtOuNull(x) : numOuNull(x); }
  return r;
}
const listaAgregada = (v: unknown, chave: string) => {
  if (v === null || v === undefined) return null;
  if (!Array.isArray(v) || v.length > 500) throw new Error('resposta_invalida');
  return v.map(x => { const o = obj(x); const { [chave]: rotulo, ...resto } = o; return { [chave]: txtOuNull(rotulo), ...agregadoLivre(resto) }; });
};
export function respostaDiretaV2(raw: unknown, aba: AbaOS, unit: string, cursor: string | null, diasPedido?: number) {
  const r = obj(raw);
  if (r.versao !== '2.0' || r.aba !== aba || r.unit_id !== unit || typeof r.respondido_em !== 'string' || !Number.isFinite(Date.parse(r.respondido_em))) throw new Error('resposta_invalida');
  if (!(COBERTURA_OS as readonly string[]).includes(aba)) throw new Error('sem_cobertura');
  if (r.status === 'indisponivel') return { estado: 'indisponivel', motivo: txtOuNull(r.motivo) ?? 'sem_cobertura', respondidoEm: r.respondido_em };
  if (r.status !== 'ok') throw new Error('resposta_invalida');
  if (aba === 'aniversariantes') {
    if (!Array.isArray(r.itens) || r.itens.length > 200 ||
      (r.proximo_cursor !== null && r.proximo_cursor !== undefined && (typeof r.proximo_cursor !== 'string' || !/^\d+$/.test(r.proximo_cursor) || r.proximo_cursor === cursor))) throw new Error('resposta_invalida');
    const itens = r.itens.map(v => {
      const i = obj(v);
      if (typeof i.student_uid !== 'string' || !i.student_uid.startsWith(`${unit}:`)) throw new Error('resposta_invalida');
      if (i.contatos !== undefined && i.contatos !== null && (!Array.isArray(i.contatos) || i.contatos.length > 20)) throw new Error('resposta_invalida');
      const contatos = (Array.isArray(i.contatos) ? i.contatos : []).map(c => { const o = obj(c); return { tipo: txtOuNull(o.tipo), valor: txtOuNull(o.valor), confirmado_em: dataOuNull(o.confirmado_em) }; });
      const ano = i.ano === null || i.ano === undefined ? null : (Number.isInteger(i.ano) && (i.ano as number) >= 1900 && (i.ano as number) <= 2200 ? i.ano : (() => { throw new Error('resposta_invalida'); })());
      return { student_uid: i.student_uid, nome: txtOuNull(i.nome), nascimento: /^\d{4}-\d{2}-\d{2}$/.test(String(i.nascimento)) ? i.nascimento : null,
        contatos, ano, confirmado_em: dataOuNull(i.confirmado_em), atualizado_em: dataOuNull(i.atualizado_em) };
    });
    if (new Set(itens.map(i => i.student_uid)).size !== itens.length) throw new Error('resposta_invalida');
    return { estado: 'ok', versao: '2.0', aba, respondidoEm: r.respondido_em, itens, total: numOuNull(r.total), proximoCursor: r.proximo_cursor ?? null };
  }
  const dias = r.dias;
  if (!(DIAS_FREQUENCIA as readonly number[]).includes(dias as number) || (diasPedido !== undefined && dias !== diasPedido)) throw new Error('resposta_invalida');
  const p = r.periodo === null || r.periodo === undefined ? null : obj(r.periodo);
  const periodo = p ? { inicio: dataOuNull(p.inicio), fim: dataOuNull(p.fim) } : null;
  const cob = cobertura(r.cobertura);
  return { estado: 'ok', versao: '2.0', aba, respondidoEm: r.respondido_em, dias, periodo, cobertura: cob,
    parcial: cob.estado !== 'completa' || !periodo?.inicio || !periodo?.fim,
    regioes: listaAgregada(r.regioes, 'regiao'), faixas: listaAgregada(r.faixas, 'faixa'), agregados: agregadoLivre(r.agregados) };
}
