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

export interface ExperimentalDoLead { treinador: string | null; compareceu: boolean | null }
export interface SituacaoBonus { professor: string | null; presenca: 'confirmada' | 'faltou' | 'sem_experimental'; conta: boolean; motivo: string }

/** Explica, por matrícula, se ela conta para o bônus do treinador (só quem deu a aula com presença). */
export function situacaoBonusMatricula(exps: ExperimentalDoLead[], treinadorMatricula: string | null): SituacaoBonus {
  const dadas = exps.filter((e) => e.compareceu === true);
  const professorDada = dadas.find((e) => e.treinador)?.treinador ?? null;
  if (exps.length === 0) return { professor: null, presenca: 'sem_experimental', conta: false, motivo: 'Matrícula sem aula experimental' };
  if (dadas.length === 0) {
    return { professor: exps.find((e) => e.treinador)?.treinador ?? null, presenca: 'faltou', conta: false, motivo: 'Aluno não teve presença confirmada na experimental' };
  }
  if (!professorDada) return { professor: null, presenca: 'confirmada', conta: false, motivo: 'Experimental sem professor registrado' };
  if (!treinadorMatricula) return { professor: professorDada, presenca: 'confirmada', conta: false, motivo: 'Matrícula sem treinador informado' };
  if (dadas.some((e) => e.treinador === treinadorMatricula)) return { professor: treinadorMatricula, presenca: 'confirmada', conta: true, motivo: 'Conta: deu a aula e o aluno compareceu' };
  return { professor: professorDada, presenca: 'confirmada', conta: false, motivo: `Aula dada por ${professorDada}, não por ${treinadorMatricula}` };
}
