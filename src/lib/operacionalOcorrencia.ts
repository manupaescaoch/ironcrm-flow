/** Only an explicit execution identity proves occurrence ownership. Never infer from timestamps. */
export function separarPorOcorrencia<T extends { execucao_id: string | null }>(registros: T[], execucaoIds: string[]) {
  const ids = new Set(execucaoIds);
  return {
    ocorrencia: registros.filter(r => r.execucao_id !== null && ids.has(r.execucao_id)),
    geral: registros.filter(r => r.execucao_id === null),
  };
}