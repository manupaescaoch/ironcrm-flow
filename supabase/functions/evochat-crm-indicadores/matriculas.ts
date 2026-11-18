import { diffDays } from './periodo.ts';

export const JANELA_VINCULO_DIAS = 30;

export interface MatriculaRow {
  id: string; lead_id: string | null; unidade_id: string | null; data_fechamento: string | null;
  valor_plano: number | string | null; plano_escolhido: string | null;
}
export interface ExperimentalRow {
  id: string; lead_id: string | null; unidade_id: string | null; data_experimental: string | null;
  compareceu: boolean | null; cancelado: boolean | null;
}
export type ClasseMatricula = 'com_experimental_verificavel' | 'sem_experimental_registrada' | 'vinculo_inconclusivo';
export interface ClassificacaoMatricula {
  classe: ClasseMatricula; motivo: string | null; experimental_vinculada_id: string | null;
}

/**
 * Vínculo verificável = experimental do mesmo lead, na mesma unidade, com presença
 * registrada (ou confirmada pelo controle), não cancelada, até JANELA_VINCULO_DIAS
 * antes da matrícula (inclusive no mesmo dia). Experimental antiga, sem presença,
 * de outra unidade ou posterior não comprova a origem: fica inconclusiva.
 */
export function classificarMatricula(m: MatriculaRow, experimentaisDoLead: ExperimentalRow[], presencasConfirmadas: Set<string>): ClassificacaoMatricula {
  if (!m.lead_id) return { classe: 'vinculo_inconclusivo', motivo: 'matricula_sem_lead', experimental_vinculada_id: null };
  const exps = experimentaisDoLead.filter((e) => e.lead_id === m.lead_id);
  if (!exps.length) return { classe: 'sem_experimental_registrada', motivo: null, experimental_vinculada_id: null };
  if (!m.data_fechamento) return { classe: 'vinculo_inconclusivo', motivo: 'matricula_sem_data', experimental_vinculada_id: null };
  const fech = m.data_fechamento.slice(0, 10);
  const ok = exps
    .filter((e) => e.data_experimental && e.unidade_id === m.unidade_id && e.cancelado !== true)
    .filter((e) => { const d = diffDays(e.data_experimental!, fech); return d >= 0 && d <= JANELA_VINCULO_DIAS; })
    .filter((e) => e.compareceu === true || presencasConfirmadas.has(e.id))
    .sort((a, b) => (b.data_experimental! < a.data_experimental! ? -1 : b.data_experimental! > a.data_experimental! ? 1 : a.id.localeCompare(b.id)));
  if (ok.length) return { classe: 'com_experimental_verificavel', motivo: null, experimental_vinculada_id: ok[0].id };
  const motivo = (() => {
    if (exps.every((e) => !e.data_experimental)) return 'experimental_sem_data';
    const mesmaUnidade = exps.filter((e) => e.data_experimental && e.unidade_id === m.unidade_id);
    if (!mesmaUnidade.length) return 'experimental_somente_em_outra_unidade';
    const anteriores = mesmaUnidade.filter((e) => diffDays(e.data_experimental!, fech) >= 0);
    if (!anteriores.length) return 'experimental_posterior_a_matricula';
    const naJanela = anteriores.filter((e) => diffDays(e.data_experimental!, fech) <= JANELA_VINCULO_DIAS);
    if (!naJanela.length) return 'experimental_fora_da_janela';
    if (naJanela.every((e) => e.cancelado === true)) return 'experimental_cancelada';
    return 'experimental_sem_presenca_confirmada';
  })();
  return { classe: 'vinculo_inconclusivo', motivo, experimental_vinculada_id: null };
}

export const valorPlano = (v: number | string | null) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null; };
