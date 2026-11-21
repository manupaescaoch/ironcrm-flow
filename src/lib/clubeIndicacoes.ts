// Modelo interno de apresentação, NÃO é o esquema do endpoint EVO OS.
// O adaptador do contrato oficial só pode ser implementado após inspecionar o OS.
export type SituacaoBeneficio = 'elegivel' | 'carencia' | 'inativo' | 'pendente_conferencia';
export interface ResultadoIndicador {
  indicador_lead_id: string;
  percentual_vigente: number | null;
  percentual_futuro: number | null;
  percentual_carencia: number | null;
  indicados: { interacao_id: string; lead_indicado_id: string; status: SituacaoBeneficio; percentual: number | null }[];
}
export interface ConferenciaIndicacoes {
  unidade_id: string;
  conferido_em: string | null;
  abc_confirmado: boolean | null;
  stale: boolean;
  resultados: ResultadoIndicador[];
}
export type EstadoLeituraBeneficios = 'sem_chave' | 'contrato_pendente' | 'sem_conferencia' | 'desatualizado' | 'erro' | 'atualizado' | 'sem_acesso';
export interface LeituraBeneficios {
  estado: EstadoLeituraBeneficios;
  conferencia: ConferenciaIndicacoes | null;
}
export const nomesSituacoes: Record<SituacaoBeneficio, string> = {
  elegivel: 'Elegível', carencia: 'Em carência', inativo: 'Inativo na ABC EVO', pendente_conferencia: 'Pendente de conferência',
};
const LIMITE_CONFERENCIA_MS = 48 * 60 * 60 * 1000;
export function estadoConferencia(atual: ConferenciaIndicacoes | null, agora = Date.now()): EstadoLeituraBeneficios {
  if (!atual?.conferido_em) return 'sem_conferencia';
  const data = Date.parse(atual.conferido_em);
  if (!Number.isFinite(data) || data > agora) return 'erro';
  return atual.stale || atual.abc_confirmado !== true || agora - data > LIMITE_CONFERENCIA_MS ? 'desatualizado' : 'atualizado';
}
export function resultadoDaUnidade(atual: ConferenciaIndicacoes | null, unidadeId: string, indicadorId: string) {
  return atual?.unidade_id === unidadeId ? atual.resultados.find(r => r.indicador_lead_id === indicadorId) : undefined;
}
export function percentualOficial(valor: number | null | undefined): string {
  return typeof valor === 'number' && Number.isFinite(valor) && valor >= 0 ? `${valor}%` : 'Não disponível';
}
// Não usa fetch/invoke, não consulta tabela candidata e não assume formato de resposta.
// Chave específica ainda não criada e contrato inacessível: chamadas fechadas por padrão.
export function leituraBeneficiosBloqueada(): LeituraBeneficios {
  return { estado: 'sem_chave', conferencia: null };
}
export function podeConsultarUnidade(usuarioId: string | undefined, papelConfirmado: boolean, unidadeId: string, unidadesPermitidas: { id: string }[]): boolean {
  return !!usuarioId && papelConfirmado && unidadesPermitidas.some(u => u.id === unidadeId);
}
