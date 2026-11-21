// Regras locais da origem comercial das indicações (descontos/conferência ficam no EVO OS).
export type StatusIndicacao = 'vinculada' | 'pendente_conciliacao';

export interface IndicacaoBase {
  lead_id: string;
  quem_indicou: string | null;
  indicador_lead_id: string | null;
}

// Sem vínculo por identidade a indicação fica pendente; nunca se vincula por nome.
export function statusIndicacao(i: IndicacaoBase): StatusIndicacao {
  return i.indicador_lead_id ? 'vinculada' : 'pendente_conciliacao';
}

// Indicação consolidada não aceita edição de nome nem remoção.
export function podeEditarIndicacao(i: IndicacaoBase): boolean {
  return !i.indicador_lead_id;
}

export type FiltroConciliacao = 'todas' | StatusIndicacao;
export function correspondeConciliacao(i: IndicacaoBase, filtro: FiltroConciliacao): boolean {
  return filtro === 'todas' || statusIndicacao(i) === filtro;
}

export function podeConfirmarVinculo(selecionado: string | undefined, confirmado: boolean): boolean {
  return !!selecionado && confirmado;
}

export function vinculoPersistido(row: { indicador_lead_id: string | null } | null, esperado: string): boolean {
  return row?.indicador_lead_id === esperado;
}

// Candidato válido: outro aluno, mesma unidade.
export function candidatoIndicadorValido(
  indicado: { lead_id: string; unidade_id: string },
  candidato: { id: string; unidade_id: string | null },
): boolean {
  return candidato.id !== indicado.lead_id && candidato.unidade_id === indicado.unidade_id;
}
