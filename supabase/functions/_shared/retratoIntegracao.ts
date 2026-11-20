// Último estado válido (retrato) das verificações de integrações externas (Z-API/D-API, Telegram).
// Guardado na tabela existente public.integracoes (uma linha por provider) e auditado na tabela
// única public.integracao_requisicoes. As telas leem o retrato; a consulta externa só acontece
// quando ele venceu, quando um admin pede "verificar agora" (intervalo mínimo) ou, com o provedor
// fora do ar, depois de uma espera que dobra a cada falha. Uma reserva atômica na própria linha
// impede duas consultas simultâneas ao mesmo provedor.
// Falha da consulta externa nunca apaga o retrato: a tela continua com o último estado válido.

export const VALIDADE_RETRATO_MS = 5 * 60_000;
export const INTERVALO_MINIMO_FORCADO_MS = 30_000;
export const PRAZO_CONSULTA_MS = 10_000;
export const ESPERA_FALHA_BASE_MS = 30_000;
export const ESPERA_FALHA_MAX_MS = 10 * 60_000;
/** A reserva expira sozinha se a função cair no meio da consulta. */
export const DURACAO_RESERVA_MS = PRAZO_CONSULTA_MS + 10_000;

export interface RetratoIntegracao {
  provider: string;
  status: string;
  active: boolean;
  external_id: string | null;
  external_name: string | null;
  external_username: string | null;
  connected_at: string | null;
  updated_at: string;
  verificado_em: string | null;
  tentativa_em: string | null;
  falhas_seguidas: number;
  reservada_ate: string | null;
}

type EstadoControle = Pick<RetratoIntegracao, 'status' | 'updated_at'> &
  Partial<Pick<RetratoIntegracao, 'verificado_em' | 'tentativa_em' | 'falhas_seguidas' | 'reservada_ate'>>;

const ms = (iso: string | null | undefined) => (iso ? Date.parse(iso) : NaN);

/** Momento em que o status foi confirmado (linhas antigas sem a coluna usam updated_at). */
export function confirmadoEm(r: EstadoControle): string {
  return r.verificado_em ?? r.updated_at;
}

/** Espera depois de n falhas seguidas: 30 s, 1, 2, 4, 8 min, até 10 min. */
export function esperaPorFalhas(falhas: number, base = ESPERA_FALHA_BASE_MS, max = ESPERA_FALHA_MAX_MS): number {
  if (falhas <= 0) return 0;
  return Math.min(max, base * 2 ** Math.min(falhas - 1, 20));
}

export type Decisao = { consultar: true } | { consultar: false; motivo: 'retrato_valido' | 'em_andamento' | 'intervalo_minimo' | 'espera_falhas' };

/** Decide se é preciso consultar o serviço externo ou se o retrato guardado serve. */
export function decidirVerificacao(retrato: EstadoControle | null, agora: number, forcar: boolean): Decisao {
  if (!retrato) return { consultar: true };
  const reservada = ms(retrato.reservada_ate);
  if (Number.isFinite(reservada) && reservada > agora) return { consultar: false, motivo: 'em_andamento' };
  const tentativa = ms(retrato.tentativa_em ?? confirmadoEm(retrato));
  const desdeTentativa = Number.isFinite(tentativa) ? agora - tentativa : Infinity;
  if (desdeTentativa < 0) return { consultar: true };
  if (forcar) {
    return desdeTentativa >= INTERVALO_MINIMO_FORCADO_MS ? { consultar: true } : { consultar: false, motivo: 'intervalo_minimo' };
  }
  const falhas = retrato.falhas_seguidas ?? 0;
  if (falhas > 0 || retrato.status !== 'conectado') {
    // Provedor fora do ar ou chip desconectado: espera progressiva entre tentativas.
    return desdeTentativa >= esperaPorFalhas(Math.max(falhas, 1)) ? { consultar: true } : { consultar: false, motivo: 'espera_falhas' };
  }
  const confirmado = ms(confirmadoEm(retrato));
  const idade = Number.isFinite(confirmado) ? agora - confirmado : Infinity;
  return idade >= VALIDADE_RETRATO_MS ? { consultar: true } : { consultar: false, motivo: 'retrato_valido' };
}

/** Compatibilidade com os testes antigos: só diz se consulta. */
export function precisaVerificar(retrato: EstadoControle | null, agora: number, forcar: boolean): boolean {
  return decidirVerificacao(retrato, agora, forcar).consultar;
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

const COLUNAS = 'provider, status, active, external_id, external_name, external_username, connected_at, updated_at, verificado_em, tentativa_em, falhas_seguidas, reservada_ate';

export async function lerRetratos(admin: any, providers: string[]): Promise<Map<string, RetratoIntegracao>> {
  const mapa = new Map<string, RetratoIntegracao>();
  const { data, error } = await admin.from('integracoes').select(COLUNAS).in('provider', providers);
  if (error) return mapa; // sem retrato = consulta externa, como antes
  for (const r of data ?? []) mapa.set(r.provider, r as RetratoIntegracao);
  return mapa;
}

/**
 * Reserva atômica: só uma requisição por provedor consulta o serviço externo de cada vez.
 * O UPDATE condicional é reavaliado sob trava de linha, então duas chamadas simultâneas
 * nunca ganham as duas. Sem linha ainda (provedor novo), cria a linha e tenta de novo.
 */
export async function reservarVerificacao(admin: any, provider: string, agora = Date.now()): Promise<boolean> {
  const agoraIso = new Date(agora).toISOString();
  const tentar = () => admin
    .from('integracoes')
    .update({ reservada_ate: new Date(agora + DURACAO_RESERVA_MS).toISOString(), tentativa_em: agoraIso })
    .eq('provider', provider)
    .or(`reservada_ate.is.null,reservada_ate.lt.${agoraIso}`)
    .select('provider');
  let { data, error } = await tentar();
  if (error) return true; // sem como reservar: segue como antes, sem travar a tela
  if (data && data.length) return true;
  const { data: existe } = await admin.from('integracoes').select('provider').eq('provider', provider).maybeSingle();
  if (existe) return false; // outra requisição está consultando
  await admin.from('integracoes').upsert({ provider, status: 'nao_configurado', active: false }, { onConflict: 'provider', ignoreDuplicates: true });
  ({ data, error } = await tentar());
  return !!error || !!(data && data.length);
}

/** Libera a reserva depois de uma falha de comunicação, sem tocar no status guardado. */
export async function registrarFalhaComunicacao(admin: any, provider: string, falhasAnteriores: number): Promise<void> {
  await admin.from('integracoes')
    .update({ reservada_ate: null, falhas_seguidas: falhasAnteriores + 1 })
    .eq('provider', provider);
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
