import { LEITOR_OS, COBERTURA_OS, pedidoOS, type AbaOS } from './acompanhamentoOSContrato.ts';

/** Direct OS v2 reader: one-shot ES256 declaration, no OAuth/callback. */
export const FINALIDADE_DIRETA = 'acompanhamento_alunos';
export const EMISSOR_CRM = 'evo-crm';
export const VALIDADE_MAX_S = 60;
export const DIAS_FREQUENCIA = [7, 14, 21, 30] as const;

export function pedidoDireto(aba: string, unidadeOS: string, ref: string, cursor: string | null, limite: number, dias?: number) {
  if (!(COBERTURA_OS as readonly string[]).includes(aba)) throw new Error('sem_cobertura');
  const base = pedidoOS(aba, unidadeOS, ref, cursor, limite);
  if (aba === 'frequencia') {
    if (!(DIAS_FREQUENCIA as readonly number[]).includes(dias as number)) throw new Error('pedido_invalido');
    return { ...base, dias: dias as number };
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

export interface DadosDeclaracao { kid: string; crmUserRef: string; sessao: string; unidadeOS: string; aba: AbaOS; corpo: string; agora?: number; nonce?: string; validade?: number }
/** Signs over the exact body bytes sent; session id is hashed so it never leaves the CRM. */
export async function assinarDeclaracao(chave: CryptoKey, d: DadosDeclaracao) {
  const validade = d.validade ?? VALIDADE_MAX_S;
  if (!Number.isInteger(validade) || validade < 1 || validade > VALIDADE_MAX_S) throw new Error('validade_invalida');
  if (!/^[A-Za-z0-9._-]{1,64}$/.test(d.kid)) throw new Error('kid_invalido');
  const iat = Math.floor((d.agora ?? Date.now()) / 1000);
  const claims = {
    iss: EMISSOR_CRM, aud: LEITOR_OS, purpose: FINALIDADE_DIRETA, sub: d.crmUserRef,
    sid: await sha256Hex(`sessao:${d.sessao}`), unit_id: d.unidadeOS, aba: d.aba,
    body_sha256: await sha256Hex(d.corpo), jti: d.nonce ?? crypto.randomUUID(), iat, nbf: iat, exp: iat + validade,
  };
  const input = `${enc({ alg: 'ES256', typ: 'JWT', kid: d.kid })}.${enc(claims)}`;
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
