// Pure helpers for the public Encerramento Técnico endpoint (token + validation).
import { z } from 'https://esm.sh/zod@3.23.8';

export const TOKEN_SCOPE = 'encerramento_tecnico';
export const TOKEN_TTL_MS = 2 * 60 * 60 * 1000; // 2h para preencher

export const UNIDADE_IDS: Record<string, string> = {
  MADALENA: 'b4df0ba8-7fa8-4f28-8924-d5ce6a9b50c6',
  'BOA VIAGEM': 'f3d048da-31d7-48df-b1f1-7e2a809c9a9a',
  SETUBAL: '00000000-0000-0000-0000-000000000000',
};

const enc = new TextEncoder();
const b64url = (buf: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function hmac(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
}

export async function emitirToken(secret: string, now = Date.now()): Promise<string> {
  const nonce = b64url(crypto.getRandomValues(new Uint8Array(12)));
  const body = `${TOKEN_SCOPE}.${now + TOKEN_TTL_MS}.${nonce}`;
  return `${body}.${await hmac(secret, body)}`;
}

export async function validarToken(secret: string, token: unknown, now = Date.now()): Promise<'ok' | 'invalido' | 'expirado'> {
  if (typeof token !== 'string' || token.length > 200) return 'invalido';
  const parts = token.split('.');
  if (parts.length !== 4 || parts[0] !== TOKEN_SCOPE) return 'invalido';
  const body = parts.slice(0, 3).join('.');
  const esperado = await hmac(secret, body);
  if (esperado.length !== parts[3].length) return 'invalido';
  let diff = 0;
  for (let i = 0; i < esperado.length; i++) diff |= esperado.charCodeAt(i) ^ parts[3].charCodeAt(i);
  if (diff !== 0) return 'invalido';
  const exp = Number(parts[1]);
  if (!Number.isFinite(exp)) return 'invalido';
  return exp < now ? 'expirado' : 'ok';
}

/** Data de hoje em Recife (YYYY-MM-DD). */
export function hojeRecife(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife' }).format(now);
}

/** Aceita somente hoje ou até 3 dias atrás (fuso Recife). */
export function dataPermitida(data: string, now = new Date()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return false;
  const hoje = Date.parse(hojeRecife(now) + 'T00:00:00Z');
  const d = Date.parse(data + 'T00:00:00Z');
  if (!Number.isFinite(d)) return false;
  const dias = (hoje - d) / 86400000;
  return dias >= 0 && dias <= 3;
}

const txt = (max = 1000) => z.string().trim().max(max);
const optTxt = (max = 1000) => txt(max).nullable().optional().transform((v) => (v ? v : null));
const obj = (shape: Record<string, z.ZodTypeAny>) => z.object(shape).strip();
const lista = <T extends z.ZodTypeAny>(item: T) => z.array(item).max(30).default([]);
const s = txt(300).optional().default('');
const simNao = z.boolean().nullable().optional();

export const RespostaSchema = z
  .object({
    unidade: z.enum(['MADALENA', 'BOA VIAGEM', 'SETUBAL']),
    coordenador_nome: txt(200).min(1),
    data: z.string(),
    alinhamento_manha: z.boolean(),
    alinhamento_manha_motivo: optTxt(),
    alinhamento_noite: z.boolean(),
    alinhamento_noite_motivo: optTxt(),
    pontos_alinhados: z.array(txt(200)).max(30).default([]),
    pontos_alinhados_detalhe: optTxt(),
    ronda_tecnica: txt(100).min(1),
    ronda_motivo: optTxt(),
    teve_desvio: z.boolean(),
    desvios: lista(obj({ profissional: s, desvio: s, correcao: s, situacao: s, responsavel: s, prazo: s })),
    teve_feedback: z.boolean(),
    feedbacks: lista(obj({ profissional: s, motivo: s, orientacao: s })),
    teve_destaque: z.boolean(),
    destaques: lista(obj({ profissional: s, comportamento: s })),
    escala_cumprida: z.boolean(),
    escala_ocorrencias: lista(obj({ profissional: s, tipo: s, cobertura: simNao, cobertura_responsavel: s })),
    distribuicao_alunos: txt(100).min(1),
    distribuicao_problema: optTxt(),
    distribuicao_ajuste: optTxt(),
    alunos_atendidos_tarde: z.number().int().min(0).max(5000),
    atendimentos_treinador: lista(obj({ treinador: s, quantidade: z.number().int().min(0).max(5000) })),
    experimentais_agendadas: z.number().int().min(0).max(1000),
    experimentais_realizadas: z.number().int().min(0).max(1000),
    experimentais_ausentes: z.number().int().min(0).max(1000),
    teve_ocorrencia_aluno: z.boolean(),
    ocorrencias_aluno: lista(z.record(z.union([z.string().max(300), z.boolean(), z.null()]))),
    sala_organizada: txt(100).min(1),
    sala_problema: optTxt(),
    sala_providencia: optTxt(),
    teve_problema_estrutura: z.boolean(),
    estrutura_problema: optTxt(),
    estrutura_impacto: optTxt(),
    estrutura_providencia: optTxt(),
    estrutura_gerente_comunicado: z.boolean().nullable().optional().default(null),
    teve_pendencia: z.boolean(),
    pendencias: lista(z.record(z.union([z.string().max(300), z.boolean(), z.null()]))),
    prioridade_tecnica: txt(200).min(1),
    prioridade_detalhe: optTxt(),
  })
  .strip();

export type Resposta = z.infer<typeof RespostaSchema>;

export const MAX_ENVIOS_DIA_COORDENADOR = 5;
export const MAX_ENVIOS_HORA_UNIDADE = 20;
