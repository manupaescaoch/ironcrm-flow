// Último estado válido (retrato) das verificações de integrações externas (Z-API/D-API, Telegram).
// Guardado na tabela existente public.integracoes (uma linha por provider) e auditado na tabela
// única public.integracao_requisicoes. As telas leem o retrato; a consulta externa só acontece
// quando ele venceu ou quando um admin pede "verificar agora" (com intervalo mínimo).
// Falha da consulta externa nunca apaga o retrato: a tela continua com o último estado válido.

export const VALIDADE_RETRATO_MS = 5 * 60_000;
export const INTERVALO_MINIMO_FORCADO_MS = 30_000;
export const PRAZO_CONSULTA_MS = 10_000;

export interface RetratoIntegracao {
  provider: string;
  status: string;
  active: boolean;
  external_id: string | null;
  external_name: string | null;
  external_username: string | null;
  connected_at: string | null;
  updated_at: string;
}

/** Decide se é preciso consultar o serviço externo ou se o retrato guardado serve. */
export function precisaVerificar(
  retrato: Pick<RetratoIntegracao, 'status' | 'updated_at'> | null,
  agora: number,
  forcar: boolean,
  validadeMs = VALIDADE_RETRATO_MS,
  minimoForcadoMs = INTERVALO_MINIMO_FORCADO_MS,
): boolean {
  if (!retrato) return true;
  const idade = agora - Date.parse(retrato.updated_at);
  if (!Number.isFinite(idade) || idade < 0) return true;
  if (forcar) return idade >= minimoForcadoMs;
  // Estado de problema é reconsultado a cada abertura, para mostrar a recuperação na hora.
  if (retrato.status !== 'conectado') return true;
  return idade >= validadeMs;
}

/** checkZapiStatus devolve só { error } quando nem chegou resposta (rede/prazo). */
export function falhaDeComunicacao(raw: unknown): boolean {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  const chaves = Object.keys(raw as Record<string, unknown>);
  return chaves.length === 1 && chaves[0] === 'error' && typeof (raw as any).error === 'string';
}

/** Aplica prazo a uma consulta externa; estourar o prazo conta como falha de comunicação. */
export async function comPrazo<T>(p: Promise<T>, ms: number, aoEstourar: T): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([p, new Promise<T>((ok) => { timer = setTimeout(() => ok(aoEstourar), ms); })]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

export async function lerRetratos(admin: any, providers: string[]): Promise<Map<string, RetratoIntegracao>> {
  const mapa = new Map<string, RetratoIntegracao>();
  const { data, error } = await admin
    .from('integracoes')
    .select('provider, status, active, external_id, external_name, external_username, connected_at, updated_at')
    .in('provider', providers);
  if (error) return mapa; // sem retrato = consulta externa, como antes
  for (const r of data ?? []) mapa.set(r.provider, r as RetratoIntegracao);
  return mapa;
}

export interface VerificacaoExterna {
  integracao: string;
  modo: 'verificacao' | 'verificacao_forcada';
  configurada: boolean;
  status_http: number;
  motivo: string | null;
  duracao_ms: number;
}

/** Grava a consulta externa na tabela única de registros. Nunca guarda chaves, tokens ou respostas. */
export async function registrarVerificacao(admin: any, v: VerificacaoExterna): Promise<void> {
  try {
    const { error } = await admin.from('integracao_requisicoes').insert({
      requisicao_id: crypto.randomUUID(),
      integracao: v.integracao.slice(0, 60),
      recebida_em: new Date().toISOString(),
      metodo: 'GET',
      token_presente: v.configurada,
      autenticacao: 'autorizada',
      modo: v.modo,
      status_http: v.status_http,
      motivo: v.motivo,
      duracao_ms: Math.max(0, Math.round(v.duracao_ms)),
    });
    if (error) console.log(JSON.stringify({ evento: 'registro_verificacao_falhou', integracao: v.integracao, codigo: error.code ?? null }));
  } catch {
    console.log(JSON.stringify({ evento: 'registro_verificacao_falhou', integracao: v.integracao }));
  }
}
