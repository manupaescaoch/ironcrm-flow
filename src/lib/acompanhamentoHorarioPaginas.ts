import type { PedidoLeitura, ResultadoLeitura, PaginaVisual } from './acompanhamentoAlunosLeitura';

export type ProgressoHorario = { resultado: ResultadoLeitura; paginasFaltando: boolean };
/** Follow sequential opaque cursors, publish first page early, never sum period totals. */
export async function lerPaginasHorario(
  pedido: PedidoLeitura,
  signal: AbortSignal,
  ler: (pedido: PedidoLeitura, signal: AbortSignal, forcar?: boolean) => Promise<ResultadoLeitura>,
  progresso: (estado: ProgressoHorario) => void,
  forcar = false,
): Promise<void> {
  let cursor: string | null = null;
  let pagina: PaginaVisual | null = null;
  const cursores = new Set<string>();
  // A week/hour grid contains only 168 unique slots; cap malformed cursor chains.
  for (let n = 0; n < 168 && !signal.aborted; n++) {
    const resultado = await ler({ ...pedido, cursor }, signal, forcar);
    if (signal.aborted) return;
    if (resultado.estado !== 'ok') {
      // Auth loss must not retain previously returned rows.
      progresso({ resultado: resultado.estado === 'sem_acesso' || !pagina ? resultado : { estado: 'ok', pagina: { ...pagina, parcial: true } }, paginasFaltando: Boolean(pagina) });
      return;
    }
    const atual = resultado.pagina;
    if (pagina) {
      const itens = new Map((pagina.horario?.itens ?? []).map(i => [`${i.dia}:${i.hora}`, i]));
      for (const i of atual.horario?.itens ?? []) itens.set(`${i.dia}:${i.hora}`, i);
      pagina = { ...pagina, parcial: pagina.parcial || atual.parcial,
        horario: pagina.horario ? { ...pagina.horario, itens: [...itens.values()] } : atual.horario,
        proximoCursor: atual.proximoCursor };
    } else pagina = atual;
    cursor = atual.proximoCursor;
    const repetido = cursor !== null && cursores.has(cursor);
    progresso({ resultado: { estado: 'ok', pagina }, paginasFaltando: cursor !== null });
    if (!cursor || repetido) return;
    cursores.add(cursor);
  }
}