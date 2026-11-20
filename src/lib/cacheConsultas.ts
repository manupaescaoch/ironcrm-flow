/**
 * Cache local de consultas (somente memória da aba).
 *
 * - Escopo sempre inclui usuário + módulo + unidade + parâmetros: um usuário nunca vê o
 *   retrato de outro, e trocar de unidade não mistura números.
 * - Nada é gravado em localStorage/IndexedDB: dados de alunos não ficam no computador
 *   depois de fechar a aba ou sair.
 * - Um retrato só é mostrado enquanto a leitura nova acontece (stale-while-revalidate);
 *   a fonte de verdade continua sendo o banco, com as mesmas regras de acesso.
 */

export type ModuloCache = 'dashboard' | 'gestao_operacional';

export const MODULOS_CACHE: readonly ModuloCache[] = ['dashboard', 'gestao_operacional'] as const;

/** Retrato mais velho que isso não é mostrado: volta ao carregamento normal. */
export const IDADE_MAXIMA_MS = 30 * 60_000;
/** Limite de retratos guardados na aba (os mais antigos saem primeiro). */
export const MAX_RETRATOS = 40;
/** Intervalo mínimo entre cliques em "Atualizar agora". */
export const INTERVALO_ATUALIZACAO_MANUAL_MS = 15_000;

export interface Retrato<T> {
  dados: T;
  salvoEm: number;
}

export function chaveEscopo(
  userId: string,
  modulo: ModuloCache,
  unidadeId: string,
  parametros: ReadonlyArray<string | number | boolean | null>,
): string {
  if (!userId || !unidadeId) throw new Error('Escopo de cache exige usuário e unidade.');
  return [userId, modulo, unidadeId, ...parametros.map((p) => String(p))].join('|');
}

export class CacheRetratos {
  private mapa = new Map<string, Retrato<unknown>>();
  constructor(
    private readonly agora: () => number = Date.now,
    private readonly idadeMaxima = IDADE_MAXIMA_MS,
    private readonly maximo = MAX_RETRATOS,
  ) {}

  ler<T>(chave: string): Retrato<T> | null {
    const r = this.mapa.get(chave);
    if (!r) return null;
    if (this.agora() - r.salvoEm > this.idadeMaxima) {
      this.mapa.delete(chave);
      return null;
    }
    return r as Retrato<T>;
  }

  salvar<T>(chave: string, dados: T): Retrato<T> {
    const r = { dados, salvoEm: this.agora() };
    this.mapa.delete(chave);
    this.mapa.set(chave, r);
    while (this.mapa.size > this.maximo) {
      const maisAntiga = this.mapa.keys().next().value as string;
      this.mapa.delete(maisAntiga);
    }
    return r;
  }

  /** Remove retratos de um módulo (opcionalmente só de uma unidade), para todos os usuários da aba. */
  invalidar(modulo: ModuloCache, unidadeId?: string) {
    for (const chave of [...this.mapa.keys()]) {
      const [, m, u] = chave.split('|');
      if (m === modulo && (!unidadeId || u === unidadeId)) this.mapa.delete(chave);
    }
  }

  limpar() {
    this.mapa.clear();
  }

  get tamanho() {
    return this.mapa.size;
  }
}

/** Instância única da aba. */
export const cacheRetratos = new CacheRetratos();

/** Chamar depois de qualquer gravação que mude os números do módulo. */
export function invalidarCacheLocal(modulo: ModuloCache, unidadeId?: string) {
  cacheRetratos.invalidar(modulo, unidadeId);
}

/**
 * Leituras somadas no banco (uma chamada em vez de várias) ficam ligadas por padrão e só são
 * desligadas com `false` explícito na mesma chave do servidor, para voltar atrás sem novo deploy.
 */
export type LeituraAgregada = 'gestao_operacional_agregado';
export function leituraAgregadaLigada(valor: unknown, leitura: LeituraAgregada): boolean {
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) return true;
  return (valor as Record<string, unknown>)[leitura] !== false;
}

/** Lê a chave `cache_local_modulos` do app_config; qualquer valor inválido = tudo desligado. */
export function modulosLigados(valor: unknown): Set<ModuloCache> {
  const ligados = new Set<ModuloCache>();
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) return ligados;
  for (const m of MODULOS_CACHE) {
    if ((valor as Record<string, unknown>)[m] === true) ligados.add(m);
  }
  return ligados;
}

/** Limita o botão "Atualizar agora" a um clique por intervalo. */
export function criarLimitador(intervaloMs = INTERVALO_ATUALIZACAO_MANUAL_MS, agora: () => number = Date.now) {
  let ultimo = -Infinity;
  return {
    tentar(): { ok: true } | { ok: false; esperaMs: number } {
      const t = agora();
      const espera = ultimo + intervaloMs - t;
      if (espera > 0) return { ok: false, esperaMs: espera };
      ultimo = t;
      return { ok: true };
    },
  };
}

export type EstadoAtualizacao =
  | { fase: 'carregando' }
  | { fase: 'atualizando'; dadosDe: number }
  | { fase: 'atualizado'; dadosDe: number }
  | { fase: 'falhou'; dadosDe: number | null };
