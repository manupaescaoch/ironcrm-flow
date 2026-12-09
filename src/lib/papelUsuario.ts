/**
 * Leitura do papel (e das unidades) com tentativas controladas.
 * Falha de comunicação nunca rebaixa um papel já confirmado pelo servidor:
 * ou se mantém o último papel válido da mesma conta, ou a tela mostra o aviso de falha.
 */

export type PapelStatus = 'carregando' | 'ok' | 'erro' | 'sessao_expirada';

export type FalhaLeitura = { ok: false; sessaoExpirada: boolean };
export type ResultadoLeitura<T> = { ok: true; valor: T } | FalhaLeitura;

interface ErroLeitura { code?: string; status?: number; message?: string }

/** Esperas entre tentativas (3 tentativas no total). */
export const ESPERAS_TENTATIVAS_MS = [600, 1500];

export function erroDeSessao(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as ErroLeitura;
  if (e.status === 401 || e.code === 'PGRST301' || e.code === 'PGRST303') return true;
  return /jwt expired|invalid jwt|jwt is expired/i.test(String(e.message || ''));
}

interface OpcoesLeitura {
  esperas?: number[];
  esperar?: (ms: number) => Promise<void>;
  /** Tenta renovar a sessão uma vez; true = renovada. */
  renovarSessao?: () => Promise<boolean>;
}

export async function lerComTentativas<T>(
  ler: () => PromiseLike<{ data: T; error: unknown }>,
  opcoes: OpcoesLeitura = {},
): Promise<ResultadoLeitura<T>> {
  const esperas = opcoes.esperas ?? ESPERAS_TENTATIVAS_MS;
  const esperar = opcoes.esperar ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  let renovou = false;
  for (let i = 0; i <= esperas.length; i++) {
    let erro: unknown = null;
    try {
      const r = await ler();
      if (!r.error) return { ok: true, valor: r.data };
      erro = r.error;
    } catch (e) {
      erro = e;
    }
    if (erroDeSessao(erro)) {
      if (renovou || !opcoes.renovarSessao) return { ok: false, sessaoExpirada: true };
      renovou = true;
      const renovada = await opcoes.renovarSessao().catch(() => false);
      if (!renovada) return { ok: false, sessaoExpirada: true };
      i--; // a renovação não consome tentativa
      continue;
    }
    if (i < esperas.length) await esperar(esperas[i]);
  }
  return { ok: false, sessaoExpirada: false };
}

export interface PapelConhecido<R> { userId: string; role: R | null }

/** Decide papel e status após uma leitura; nunca troca um papel confirmado por "sem papel" numa falha. */
export function decidirPapel<R>(
  anterior: PapelConhecido<R> | null,
  userId: string,
  resultado: ResultadoLeitura<R | null>,
): { role: R | null; status: PapelStatus } {
  if (resultado.ok === true) return { role: (resultado as { valor: R | null }).valor, status: 'ok' };
  if ((resultado as FalhaLeitura).sessaoExpirada) return { role: null, status: 'sessao_expirada' };
  if (anterior && anterior.userId === userId) return { role: anterior.role, status: 'ok' };
  return { role: null, status: 'erro' };
}

/** Só a leitura mais recente pode gravar o resultado; respostas antigas ou fora de ordem são descartadas. */
export function criarSequencia() {
  let atual = 0;
  return {
    nova() {
      const minha = ++atual;
      return () => minha === atual;
    },
    invalidar() { atual++; },
  };
}

/**
 * Unidade inicial de quem não é admin: a salva neste navegador, depois a padrão do cadastro,
 * e por fim a primeira permitida. A padrão pode estar desativada (fora de `permitidas`);
 * nesse caso a pessoa entra em outra unidade ativa do próprio vínculo, nunca sem unidade.
 */
export function escolherUnidadeInicial<U extends { id: string }>(
  permitidas: U[],
  vinculos: Array<{ unidade_id: string; is_default: boolean | null }>,
  salvaId: string | null,
): U | null {
  const salva = salvaId ? permitidas.find((u) => u.id === salvaId) : undefined;
  if (salva) return salva;
  const padraoId = vinculos.find((v) => v.is_default)?.unidade_id;
  const padrao = padraoId ? permitidas.find((u) => u.id === padraoId) : undefined;
  return padrao ?? permitidas[0] ?? null;
}
