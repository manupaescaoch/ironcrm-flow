/**
 * Proteções do clique "Enviado/Realizado" dos FU na Operação.
 * - Só considera enviado depois que o servidor devolve o registro concluído.
 * - Leituras antigas (iniciadas antes da confirmação) não ressuscitam o aluno.
 * - Recarregamentos concorrentes: só o resultado da leitura mais recente é aplicado.
 */

export const fuChave = (leadId: string, tipo: string) => `${leadId}|${tipo}`;

/** Confirmações já gravadas no servidor, para filtrar leituras que começaram antes delas. */
export class FuConfirmados {
  private porChave = new Map<string, number>();
  marcar(chave: string, em = Date.now()) { this.porChave.set(chave, em); }
  esquecer(chave: string) { this.porChave.delete(chave); }
  tem(chave: string) { return this.porChave.has(chave); }
  /** Leituras iniciadas depois da confirmação refletem o servidor e encerram a proteção local. */
  aplicar<T>(itens: T[], chaveDe: (item: T) => string, inicioLeitura: number): T[] {
    for (const [chave, em] of this.porChave) if (inicioLeitura > em) this.porChave.delete(chave);
    return itens.filter((item) => !this.porChave.has(chaveDe(item)));
  }
}

/** Só a leitura mais recente pode atualizar a tela. */
export function createLatestGate() {
  let atual = 0;
  return { begin: () => ++atual, isLatest: (token: number) => token === atual };
}

/** Agrupa avisos em tempo real: espera `delayMs` e nunca roda duas leituras ao mesmo tempo. */
export function createCoalescedRefresh(run: () => Promise<unknown>, delayMs: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running = false;
  let again = false;
  const exec = async () => {
    if (running) { again = true; return; }
    running = true;
    try { await run(); } catch { /* a própria leitura informa o erro */ } finally {
      running = false;
      if (again) { again = false; schedule(); }
    }
  };
  const schedule = () => { clearTimeout(timer); timer = setTimeout(exec, delayMs); };
  return { schedule, cancel: () => clearTimeout(timer) };
}

export class FuGravacaoError extends Error {}

export interface FuGravado { id: string; status: string; concluido_em: string | null; concluido_por: string | null }

/** Exige que o servidor tenha devolvido exatamente um FU com o status esperado. */
export function exigirGravado(rows: unknown, status: 'concluido' | 'pendente' = 'concluido'): FuGravado {
  const lista = Array.isArray(rows) ? rows : rows ? [rows] : [];
  const row = lista[0] as Partial<FuGravado> | undefined;
  if (lista.length !== 1 || !row?.id || row.status !== status || (status === 'concluido' && !row.concluido_em)) {
    throw new FuGravacaoError('O servidor não confirmou a gravação.');
  }
  return row as FuGravado;
}

/** Nome de quem confirmou, sem depender de dados editáveis para permissão (apenas registro). */
export function responsavelFu(meta: Record<string, unknown> | undefined, email: string | undefined, papel: string) {
  const nome = String(meta?.full_name || meta?.name || meta?.display_name || (email ?? '').split('@')[0] || '').trim();
  return nome ? `${nome.toUpperCase()} (${papel})` : papel;
}

export const erroEnvioFu = (nome: string) =>
  `Não consegui registrar o envio de ${nome}. Nada foi marcado; tente de novo.`;
