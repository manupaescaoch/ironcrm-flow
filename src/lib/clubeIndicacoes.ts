export type SituacaoBeneficio = 'elegivel' | 'carencia' | 'inativo' | 'pendente_conferencia';
export interface ResultadoIndicador {
  indicador_lead_id: string;
  percentual_vigente: number;
  percentual_futuro: number;
  indicados: { interacao_id: string; lead_indicado_id: string; status: SituacaoBeneficio; percentual: number }[];
}
export interface ConferenciaIndicacoes {
  sincronizacao_id: string;
  unidade_id: string;
  status: 'sucesso' | 'falha';
  recebida_em: string;
  conferido_em: string | null;
  valido_ate: string | null;
  resultados: ResultadoIndicador[];
  motivo: string | null;
}
export const nomesSituacoes: Record<SituacaoBeneficio, string> = {
  elegivel: 'Elegível', carencia: 'Em carência', inativo: 'Inativo na ABC EVO', pendente_conferencia: 'Pendente de conferência',
};
export function estadoConferencia(atual: ConferenciaIndicacoes | null, ultimo: ConferenciaIndicacoes | null, agora = Date.now()) {
  if (!atual) return ultimo?.status === 'falha' ? 'falha' : 'aguardando';
  if (ultimo?.status === 'falha' && Date.parse(ultimo.recebida_em) >= Date.parse(atual.recebida_em)) return 'falha';
  const validade = atual.valido_ate ? Date.parse(atual.valido_ate) : NaN;
  return !Number.isFinite(validade) || validade <= agora ? 'desatualizado' : 'atualizado';
}
export function resultadoDaUnidade(atual: ConferenciaIndicacoes | null, unidadeId: string, indicadorId: string) {
  return atual?.unidade_id === unidadeId ? atual.resultados.find(r => r.indicador_lead_id === indicadorId) : undefined;
}
