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

export const CRITERIOS_CONFERENCIA = {
  cadastro_aluno: 'Cadastro do aluno conferido',
  confirmacao_aluno: 'Confirmado com o aluno',
  registro_interno: 'Registro interno conferido',
} as const;
export type CriterioConferencia = keyof typeof CRITERIOS_CONFERENCIA;
export function evidenciaValida(criterio: string, observacao: string): boolean {
  return Object.prototype.hasOwnProperty.call(CRITERIOS_CONFERENCIA, criterio) && observacao.trim().length >= 10 && observacao.trim().length <= 500;
}
export function progressoConciliacao(rows: Pick<IndicacaoBase, 'indicador_lead_id'>[]) {
  const vinculadas = rows.filter(r => !!r.indicador_lead_id).length;
  return { total: rows.length, vinculadas, pendentes: rows.length - vinculadas };
}

export function vinculoPersistido(row: { indicador_lead_id: string | null; indicacao_evidencia?: unknown } | null, esperado: string,
  confirmacao?: { usuarioId: string; criterio: string; observacao: string }): boolean {
  if (row?.indicador_lead_id !== esperado) return false;
  if (!confirmacao) return true;
  if (!row.indicacao_evidencia || typeof row.indicacao_evidencia !== 'object') return false;
  const e = row.indicacao_evidencia as Record<string, unknown>;
  return e.confirmacao_expressa === true && e.usuario_id === confirmacao.usuarioId &&
    e.criterio === confirmacao.criterio && e.observacao === confirmacao.observacao.trim() &&
    typeof e.confirmada_em === 'string' && Number.isFinite(Date.parse(e.confirmada_em));
}

// Candidato válido: outro aluno, mesma unidade.
export function candidatoIndicadorValido(
  indicado: { lead_id: string; unidade_id: string },
  candidato: { id: string; unidade_id: string | null },
): boolean {
  return candidato.id !== indicado.lead_id && candidato.unidade_id === indicado.unidade_id;
}
