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
  elegivel: 'Elegível', carencia: 'Em carência', inativo: 'Inativo no cadastro', pendente_conferencia: 'Pendente de conferência',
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

// Contrato de apresentação da leitura oficial confirmada; sem cálculo de benefícios.
export interface IndicadorOS {
  indicador_id: string | number;
  nome: string;
  indicador_ativo?: boolean | null;
  beneficio_vigente?: boolean | string | number | null;
  percentual_vigente?: number | null;
  percentual_futuro?: number | null;
  indicados: {
    indicado_id: string | number; nome: string;
    status: 'pendente' | 'carencia' | 'elegivel' | 'cancelado' | 'nao_verificado';
    motivo?: string | null; percentual?: number | null; percentual_em_carencia?: number | null;
    data_indicacao?: string | null; segundo_debito?: string | boolean | number | null; crm_lead_id?: string | null;
  }[];
}
export interface PublicacaoOS {
  ultima_conferencia: string | null; desatualizado: boolean;
  estado: 'ok' | 'abc_nao_verificado' | 'sem_conferencia'; sync_abc?: unknown;
  indicadores: IndicadorOS[];
}
export interface ConsultaOS {
  estado: 'ok' | 'sem_chave' | 'chave_invalida' | 'chave_sem_unidade' | 'sem_conferencia' | 'indisponivel' | 'resposta_invalida' | 'sem_acesso';
  publicacao: PublicacaoOS | null;
}
export function publicacaoDesatualizada(p: PublicacaoOS, agora = Date.now()) {
  const data = Date.parse(p.ultima_conferencia ?? '');
  return p.desatualizado || p.estado !== 'ok' || !Number.isFinite(data) || agora - data > LIMITE_CONFERENCIA_MS;
}
