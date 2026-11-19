
type PageResult<T> = { data: T[] | null; error: unknown; count?: number | null };

const PAGE_SIZE = 500;
/** Páginas lidas ao mesmo tempo depois que o total é conhecido. */
const CONCORRENCIA = 4;

/**
 * Fresh, deterministically ordered query per page; never publish a partial result.
 * Com contagem exata, a 1ª página informa o total e as demais são lidas em paralelo
 * (no máximo CONCORRENCIA por vez), mantendo a ordem e as mesmas verificações.
 */
export async function fetchAllRows<T>(
  query: (from: number, to: number) => PromiseLike<PageResult<T>>,
): Promise<PageResult<T>> {
  const first = await query(0, PAGE_SIZE - 1);
  if (first.error) return { data: null, error: first.error };
  if (!first.data) return { data: null, error: new Error('Resposta incompleta; tente novamente.') };
  if (first.count == null) return sequencial(query, [...first.data]);

  const expected = first.count;
  if (first.data.length >= expected || first.data.length < PAGE_SIZE) {
    return first.data.length === expected
      ? { data: first.data, error: null }
      : { data: null, error: new Error('Consulta incompleta; tente novamente.') };
  }

  const inicios: number[] = [];
  for (let from = PAGE_SIZE; from < expected; from += PAGE_SIZE) inicios.push(from);
  const paginas: T[][] = [first.data];
  for (let i = 0; i < inicios.length; i += CONCORRENCIA) {
    const lote = await Promise.all(inicios.slice(i, i + CONCORRENCIA).map((from) => query(from, from + PAGE_SIZE - 1)));
    for (const page of lote) {
      if (page.error) return { data: null, error: page.error };
      if (!page.data) return { data: null, error: new Error('Resposta incompleta; tente novamente.') };
      if (page.count != null && page.count !== expected) {
        return { data: null, error: new Error('Os registros mudaram durante a consulta; tente novamente.') };
      }
      paginas.push(page.data);
    }
  }
  const rows = paginas.flat();
  if (rows.length !== expected) return { data: null, error: new Error('Consulta incompleta; tente novamente.') };
  return { data: rows, error: null };
}

/** Sem contagem exata: lê página por página até uma vir incompleta (comportamento anterior). */
async function sequencial<T>(
  query: (from: number, to: number) => PromiseLike<PageResult<T>>,
  rows: T[],
): Promise<PageResult<T>> {
  if (rows.length < PAGE_SIZE) return { data: rows, error: null };
  for (let from = PAGE_SIZE; ; from += PAGE_SIZE) {
    const page = await query(from, from + PAGE_SIZE - 1);
    if (page.error) return { data: null, error: page.error };
    if (!page.data) return { data: null, error: new Error('Resposta incompleta; tente novamente.') };
    rows.push(...page.data);
    if (page.data.length < PAGE_SIZE) return { data: rows, error: null };
  }
}
