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

/** Explicit official UUID pairs; names are never used to resolve authorization. */
export const UNIDADES_DIRETAS_OS: Readonly<Record<string, string>> = Object.freeze({
  '00000000-0000-0000-0000-000000000000': 'fab23884-583b-483a-a40c-fa5161d6f710',
  'f3d048da-31d7-48df-b1f1-7e2a809c9a9a': '26a78d7b-74c5-4685-a472-573ff4d1b235',
  'b4df0ba8-7fa8-4f28-8924-d5ce6a9b50c6': 'c2011c2f-5f1a-4231-b649-02eaa8d55805',
});
export function escopoDireto(unidadesCRM: readonly string[], selecionada: string) {
  const unidadeOS = UNIDADES_DIRETAS_OS[selecionada];
  const unidadesOS = [...new Set(unidadesCRM.map(id => UNIDADES_DIRETAS_OS[id]).filter((id): id is string => typeof id === 'string'))].sort();
  if (!unidadesCRM.includes(selecionada) || !unidadeOS || !unidadesOS.includes(unidadeOS)) throw new Error('sem_cobertura');
  return { unidadeOS, unidadesOS };
}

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

/** Environment-specific audience agreed with the OS registry (8–200, no spaces). */
export function audienciaOS(valor: string) {
  const v = (valor ?? '').trim();
  if (v.length < 8 || v.length > 200 || /\s/.test(v)) throw new Error('audiencia_invalida');
  return v;
}
export interface DadosDeclaracao { kid: string; emissor: string; audiencia: string; crmUserRef: string; sessao: string; unidadeOS: string; unidadesOS: readonly string[]; aba: AbaOS; corpo: string; agora?: number; nonce?: string; validade?: number }
/** Signs over the exact body bytes sent; session id is hashed so it never leaves the CRM. */
export async function assinarDeclaracao(chave: CryptoKey, d: DadosDeclaracao) {
  const validade = d.validade ?? VALIDADE_MAX_S;
  if (!Number.isInteger(validade) || validade < 1 || validade > VALIDADE_MAX_S) throw new Error('validade_invalida');
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(d.kid)) throw new Error('kid_invalido');
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
  if (!Array.isArray(d.unidadesOS) || d.unidadesOS.length < 1 || d.unidadesOS.length > 20 ||
    d.unidadesOS.some(id => !uuid.test(id)) || new Set(d.unidadesOS).size !== d.unidadesOS.length ||
    !d.unidadesOS.includes(d.unidadeOS)) throw new Error('permissao_unidade_ausente');
  if (!(COBERTURA_OS as readonly string[]).includes(d.aba)) throw new Error('sem_cobertura');
  const iss = emissorCRM(d.emissor);
  const iat = Math.floor((d.agora ?? Date.now()) / 1000);
  const claims = {
    iss, aud: audienciaOS(d.audiencia), purpose: FINALIDADE_DIRETA, sub: d.crmUserRef, method: METODO_DIRETO, path: CAMINHO_DIRETO,
    sid: await sha256Hex(`sessao:${d.sessao}`), unit_id: d.unidadeOS, unit_ids: [...d.unidadesOS].sort(), aba: d.aba,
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
      if (i.contatos !== undefined && i.contatos !== null && (!Array.isArray(i.contatos) || i.contatos.length > 50)) throw new Error('resposta_invalida');
      const contatos = (Array.isArray(i.contatos) ? i.contatos : []).map(c => {
        const o = obj(c);
        if (!Number.isInteger(o.ano) || (o.ano as number) < 1900 || (o.ano as number) > 2200 || typeof o.confirmado_em !== 'string' || !Number.isFinite(Date.parse(o.confirmado_em))) throw new Error('resposta_invalida');
        return { ano: o.ano as number, confirmado_em: o.confirmado_em };
      });
      return { student_uid: i.student_uid, nome: txtOuNull(i.nome), nascimento: /^\d{4}-\d{2}-\d{2}$/.test(String(i.nascimento)) ? i.nascimento : null,
        contatos, atualizado_em: dataOuNull(i.atualizado_em) };
    });
    if (new Set(itens.map(i => i.student_uid)).size !== itens.length) throw new Error('resposta_invalida');
    return { estado: 'ok', versao: '2.0', aba, respondidoEm: r.respondido_em, itens, total: numOuNull(r.total), proximoCursor: r.proximo_cursor ?? null };
  }
  const dias = r.dias;
  if (!(DIAS_FREQUENCIA as readonly number[]).includes(dias as number) || (diasPedido !== undefined && dias !== diasPedido)) throw new Error('resposta_invalida');
  const dia = (v: unknown) => { if (v === null || v === undefined) return null; if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}/.test(v) || !Number.isFinite(Date.parse(v))) throw new Error('resposta_invalida'); return v; };
  const ag = r.agregados === null || r.agregados === undefined ? null : obj(r.agregados);
  const grupos = (v: unknown, chave: 'regiao' | 'faixa') => {
    if (v === null || v === undefined) return null;
    if (!Array.isArray(v) || v.length > 500) throw new Error('resposta_invalida');
    return v.map(x => { const o = obj(x); return { [chave]: txtOuNull(o[chave]), ativos: numOuNull(o.ativos), ausentes: numOuNull(o.ausentes) }; });
  };
  const loc = ag?.unidade_localizada;
  if (loc !== undefined && loc !== null && typeof loc !== 'boolean') throw new Error('resposta_invalida');
  const agregados = ag ? { ativos: numOuNull(ag.ativos), ausentes: numOuNull(ag.ausentes), sem_bairro: numOuNull(ag.sem_bairro), sem_cep: numOuNull(ag.sem_cep),
    sem_distancia: numOuNull(ag.sem_distancia), unidade_localizada: (loc ?? null) as boolean | null, regioes: grupos(ag.regioes, 'regiao'), faixas: grupos(ag.faixas, 'faixa') } : null;
  const periodo_inicio = dia(r.periodo_inicio), periodo_fim = dia(r.periodo_fim);
  return { estado: 'ok', versao: '2.0', aba, respondidoEm: r.respondido_em, dias, periodo_inicio, periodo_fim, cobertura_inicio: dia(r.cobertura_inicio),
    atualizado_em: dataOuNull(r.atualizado_em), parcial: !periodo_inicio || !periodo_fim || !agregados, agregados };
}
