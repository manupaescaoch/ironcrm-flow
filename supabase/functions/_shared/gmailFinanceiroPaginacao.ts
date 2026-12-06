// Seleção determinística da página: retentativas já processadas não podem expulsar IDs novos.
export function selecionarMensagensPagina(ids: string[], jaSelecionados: Set<string>, restante: number): string[] {
  if (restante <= 0) return [];
  const vistos = new Set(jaSelecionados);
  const out: string[] = [];
  for (const id of ids) {
    if (vistos.has(id)) continue;
    vistos.add(id);
    out.push(id);
    if (out.length === restante) break;
  }
  return out;
}

// Se o limite foi atingido antes de abrir uma página, não se pode marcar a consulta como concluída.
export function deveConcluirSincronizacao(nextPageToken: string | null, paginasAbertas: number): boolean {
  return !nextPageToken && paginasAbertas > 0;
}
