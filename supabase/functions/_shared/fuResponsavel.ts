/** Names must belong to a persisted, active, role-eligible unit employee. */
export function nomeResponsavelFu(atribuido: string | null, staff: readonly {nome: string; user_id: string | null}[], roles: readonly {user_id: string}[]) {
  const candidatos = new Map<string, string>();
  for (const s of staff) {
    if (s.user_id && s.nome?.trim() && roles.some(r => r.user_id === s.user_id)) candidatos.set(s.user_id, s.nome.trim());
  }
  const nomes = [...candidatos.values()];
  const comparar = (s: string) => s.trim().toLocaleUpperCase('pt-BR');
  const matches = atribuido ? nomes.filter(n => comparar(n) === comparar(atribuido)) : [];
  if (matches.length === 1) return matches[0];
  return nomes.length === 1 ? nomes[0] : null;
}
/** Catalog uses the historical category; the actual destination must be singular. */
export function destinoTecnicoSingular(title: string | null) {
  return /^COORDENADOR(?:\s*\||\s*-|$)/i.test(title?.trim() ?? '');
}

/** Responsáveis informados pela gestão, usados quando não há vínculo individual comprovado. */
const RESPONSAVEL_PADRAO: Record<string, {coordenador?: string; gerente?: string}> = {
  '00000000-0000-0000-0000-000000000000': { coordenador: 'FÁBIO', gerente: 'MARCELO' },
};
export function responsavelPadraoUnidade(unidadeId: string | null, papel: 'coordenador' | 'gerente') {
  return (unidadeId && RESPONSAVEL_PADRAO[unidadeId]?.[papel]) || null;
}
