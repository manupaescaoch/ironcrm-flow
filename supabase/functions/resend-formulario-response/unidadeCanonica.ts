// Resolve the single persisted unit for a supported form label.
// Unit names are stored with accents (e.g. "EVO SETÚBAL") while form labels are
// accent-free ("SETUBAL"), so comparison ignores accents and case. Exactly one
// match is required; zero or several matches refuse the request.

export function normalizarNomeUnidade(nome: string): string {
  return nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
}

export function escolherUnidadeCanonica(
  unidades: Array<{ id: string; nome: string | null }>,
  rotulo: string,
): string | null {
  const alvo = normalizarNomeUnidade(rotulo);
  if (!alvo) return null;
  const encontradas = unidades.filter((u) => normalizarNomeUnidade(u.nome ?? '').includes(alvo));
  return encontradas.length === 1 ? encontradas[0].id : null;
}
