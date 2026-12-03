/**
 * Regra de comissão/conversão do treinador: a matrícula só conta para o
 * treinador que DEU a aula experimental com presença confirmada (compareceu = true)
 * para aquele mesmo aluno. Matrícula direta ou com falta na experimental não pontua.
 */
export type AulasPorLead = Map<string, Set<string>>;

export function registrarAula(mapa: AulasPorLead, leadId: string, treinador: string) {
  const s = mapa.get(leadId) || new Set<string>();
  s.add(treinador);
  mapa.set(leadId, s);
}

export function matriculaContaParaTreinador(mapa: AulasPorLead, leadId: string, treinador: string): boolean {
  return mapa.get(leadId)?.has(treinador) ?? false;
}
