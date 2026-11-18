import { attendanceRate, countPresence, recifeDay, safeLossReason, type AttendanceEvidence, type ExperimentalEvent, type PresenceCounts } from '../_shared/comercialRegras.ts';
import { classificarMatricula, valorPlano, type ExperimentalRow, type MatriculaRow, JANELA_VINCULO_DIAS } from './matriculas.ts';
import { dentro, type Periodo } from './periodo.ts';

export const MATURACAO_COORTE_DIAS = 30;
export const OPCOES_PRESENCA = { dataLeadMeiaNoiteUtcComoData: true } as const;
const DAY = 86400000;

export interface Indisponivel { valor: null; motivo: string }
export type Ind<T> = { valor: T; motivo?: undefined } | Indisponivel;
const ind = <T,>(valor: T): Ind<T> => ({ valor });
const nd = (motivo: string): Indisponivel => ({ valor: null, motivo });
const pct = (num: number, den: number, motivo = 'sem_registros_na_base'): Ind<number> =>
  den > 0 ? ind(Math.round((num / den) * 10000) / 100) : nd(motivo);

export interface LeadRow {
  id: string; unidade_id: string | null; telefone_normalizado: string | null; origem: string | null;
  ativo: boolean | null; is_matriculado: boolean | null; created_at: string; updated_at: string | null;
}
export interface AgendamentoRow { id: string; unidade_id: string | null; created_at: string }
export interface FollowupRow { unidade_id: string | null; tipo: string; status: string }
export interface CoorteInteracao {
  lead_id: string; unidade_id: string | null; created_at: string; agendou_experimental: boolean | null;
  compareceu: boolean | null; fechou_matricula: boolean | null; data_fechamento: string | null;
}
export interface MetaRow { unidade_id: string; alunos_ativos_manual: number | null; updated_at: string | null }

export interface DadosIndicadores {
  periodo: Periodo;
  agora: Date;
  unidadesConhecidas: Set<string>;
  leads: LeadRow[];                         // todos os leads de todas as unidades (fotografia)
  agendamentos: AgendamentoRow[];           // agendou_experimental, created_at no período
  eventos: ExperimentalEvent[];             // data_experimental no período (todas as unidades)
  evidencias: AttendanceEvidence[];         // controle de presença do período
  matriculas: MatriculaRow[];               // data_fechamento no período
  experimentaisDosMatriculados: ExperimentalRow[];
  presencasConfirmadas: Set<string>;        // interações com resposta 'compareceu' no controle
  followups: FollowupRow[];                 // FU comerciais D+ com data_prevista no período
  followupsAtrasados: Map<string, number>;  // por unidade, estado atual
  metas: MetaRow[];
  matriculasSemDataHistorico: Map<string, number>;
  interacoesSemLead: Map<string, number>;
  ultimaInteracao: Map<string, string | null>;
  coorteInteracoes: CoorteInteracao[];
}

const ORIGENS = ['WHATSAPP', 'INSTAGRAM', 'TRÁFEGO PAGO', 'INDICAÇÃO', 'VISITA PRESENCIAL', 'TERCEIROS', 'NÃO INFORMADO'];
export function origemOficial(o: string | null): string {
  const v = (o ?? '').trim().toUpperCase().replace(/\s+/g, ' ');
  if (!v) return 'NÃO INFORMADO';
  const sem = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return ORIGENS.find((x) => sem(x) === sem(v)) ?? (/^WHATS ?APP$/.test(sem(v)) ? 'WHATSAPP' : 'OUTRAS (FORA DA LISTA OFICIAL)');
}

const somaPresenca = (lista: PresenceCounts[]): PresenceCounts => {
  const out = { agendamentos_registrados: 0, comparecimentos_registrados: 0, faltas_registradas: 0, cancelamentos_registrados: 0, reagendamentos_registrados: 0, pendentes_confirmacao: 0, pendentes_sem_horario_verificavel: 0, revisao_necessaria: 0, comparecimentos_conclusivos: 0, faltas_conclusivas: 0, cancelamentos_conclusivos: 0, futuros_sem_resultado: 0, marcacoes_falta_sem_evidencia: 0, ciclos_analisados: 0 };
  for (const c of lista) for (const k of Object.keys(out) as (keyof PresenceCounts)[]) out[k] += c[k];
  return out;
};

/** Indicadores de um conjunto de unidades (uma unidade ou a rede). */
export function calcularIndicadores(d: DadosIndicadores, ids: string[]) {
  const set = new Set(ids);
  const naUnidade = <T extends { unidade_id: string | null }>(rows: T[]) => rows.filter((r) => r.unidade_id && set.has(r.unidade_id));
  const p = d.periodo;
  const leadsUnidade = naUnidade(d.leads);
  const leadsPeriodo = leadsUnidade.filter((l) => dentro(l.created_at, p));

  // ---------- fluxo no período ----------
  const porOrigem: Record<string, number> = {};
  for (const l of leadsPeriodo) { const k = origemOficial(l.origem); porOrigem[k] = (porOrigem[k] ?? 0) + 1; }

  const presenca = countPresence(d.eventos, d.evidencias, d.unidadesConhecidas, p.inicio, p.fim_exclusivo, new Date(p.referencia_ts), OPCOES_PRESENCA);
  const pc = somaPresenca(ids.map((id) => presenca.byUnit.get(id)).filter(Boolean) as PresenceCounts[]);
  const motivosRevisao: Record<string, number> = {};
  for (const id of ids) for (const [m, q] of presenca.reasons.get(id) ?? []) motivosRevisao[m] = (motivosRevisao[m] ?? 0) + q;
  const evidenciasUnidade = d.evidencias.filter((e) => set.has(e.unidade_id));
  const semControle = evidenciasUnidade.length === 0;

  const expsPorLead = new Map<string, ExperimentalRow[]>();
  for (const e of d.experimentaisDosMatriculados) if (e.lead_id) expsPorLead.set(e.lead_id, [...(expsPorLead.get(e.lead_id) ?? []), e]);
  const mats = naUnidade(d.matriculas);
  const classes = { com_experimental_verificavel: 0, sem_experimental_registrada: 0, vinculo_inconclusivo: 0 };
  const motivosInconclusivo: Record<string, number> = {};
  const valores: number[] = [];
  for (const m of mats) {
    const c = classificarMatricula(m, m.lead_id ? expsPorLead.get(m.lead_id) ?? [] : [], d.presencasConfirmadas);
    classes[c.classe]++;
    if (c.motivo) motivosInconclusivo[c.motivo] = (motivosInconclusivo[c.motivo] ?? 0) + 1;
    const v = valorPlano(m.valor_plano); if (v != null) valores.push(v);
  }
  const soma = Math.round(valores.reduce((a, b) => a + b, 0) * 100) / 100;

  const fus = naUnidade(d.followups);
  const fuStatus = (s: string) => fus.filter((f) => f.status === s).length;
  const fuPorTipo: Record<string, number> = {};
  for (const f of fus) fuPorTipo[f.tipo] = (fuPorTipo[f.tipo] ?? 0) + 1;

  const fluxo_periodo = {
    captacao: { leads_cadastrados: leadsPeriodo.length, por_origem: porOrigem, base_data: 'leads.created_at' },
    agendamentos_registrados: { valor: naUnidade(d.agendamentos).length, base_data: 'interacoes.created_at (agendou_experimental)' },
    experimentais: {
      base_data: 'interacoes.data_experimental',
      agendadas_para_o_periodo: pc.agendamentos_registrados,
      comparecimentos_registrados: pc.comparecimentos_registrados,
      comparecimentos_confirmados: pc.comparecimentos_conclusivos,
      faltas_confirmadas: semControle ? nd('controle_de_presenca_sem_registros_no_periodo') : ind(pc.faltas_conclusivas),
      marcacoes_de_falta_sem_evidencia: pc.marcacoes_falta_sem_evidencia,
      cancelamentos: pc.cancelamentos_registrados,
      cancelamentos_conclusivos: pc.cancelamentos_conclusivos,
      reagendamentos: pc.reagendamentos_registrados,
      pendentes_confirmacao: pc.pendentes_confirmacao,
      pendentes_sem_horario_verificavel: pc.pendentes_sem_horario_verificavel,
      futuros_sem_resultado: pc.futuros_sem_resultado,
      revisao_necessaria: pc.revisao_necessaria,
      motivos_revisao: motivosRevisao,
      ciclos_analisados: pc.ciclos_analisados,
    },
    matriculas: {
      base_data: 'interacoes.data_fechamento',
      total: mats.length,
      ...classes,
      motivos_vinculo_inconclusivo: motivosInconclusivo,
    },
    ticket_medio: valores.length
      ? { valor: Math.round((soma / valores.length) * 100) / 100, soma_valor_plano: soma, matriculas_com_valor: valores.length, matriculas_sem_valor: mats.length - valores.length }
      : { ...nd(mats.length ? 'matriculas_sem_valor_do_plano' : 'sem_matriculas_no_periodo'), soma_valor_plano: null, matriculas_com_valor: 0, matriculas_sem_valor: mats.length },
    followups_comerciais: {
      base_data: 'follow_ups.data_prevista', tipos: 'D+1, D+7, D+15, D+30',
      previstos: fus.length, concluidos: fuStatus('concluido'), pendentes: fuStatus('pendente') + fuStatus('enviando'), cancelados: fuStatus('cancelado'), por_tipo: fuPorTipo,
    },
  };

  // ---------- fotografia atual ----------
  const metas = ids.map((id) => d.metas.find((m) => m.unidade_id === id) ?? null);
  const manualOk = metas.every((m) => m && m.alunos_ativos_manual != null);
  const matriculadosAtivos = leadsUnidade.filter((l) => l.ativo && l.is_matriculado).length;
  const fotografia_atual = {
    medido_em: d.agora.toISOString(),
    alunos_ativos: {
      oficial: manualOk
        ? { valor: metas.reduce((a, m) => a + (m!.alunos_ativos_manual ?? 0), 0), fonte: 'gestao_metas.alunos_ativos_manual', atualizado_em: metas.map((m) => m!.updated_at).sort().at(0) ?? null }
        : { ...nd('alunos_ativos_manual_nao_informado'), fonte: 'gestao_metas.alunos_ativos_manual', atualizado_em: null },
      leads_matriculados_ativos_no_crm: matriculadosAtivos,
      observacao: 'O número oficial é o informado pela gestão. A contagem do CRM é referência e pode divergir (renovações, saídas não registradas).',
    },
    leads_ativos: leadsUnidade.filter((l) => l.ativo).length,
    followups_comerciais_atrasados: ids.reduce((a, id) => a + (d.followupsAtrasados.get(id) ?? 0), 0),
  };

  // ---------- coorte ----------
  const corteMaturacao = d.agora.getTime() - MATURACAO_COORTE_DIAS * DAY;
  const coorte = leadsPeriodo.filter((l) => Date.parse(l.created_at) <= corteMaturacao);
  const intPorLead = new Map<string, CoorteInteracao[]>();
  for (const i of d.coorteInteracoes) intPorLead.set(i.lead_id, [...(intPorLead.get(i.lead_id) ?? []), i]);
  let ag = 0, cp = 0, mt = 0;
  for (const l of coorte) {
    const ini = Date.parse(l.created_at); const fim = ini + MATURACAO_COORTE_DIAS * DAY;
    const its = (intPorLead.get(l.id) ?? []).filter((i) => i.unidade_id === l.unidade_id);
    const agend = its.filter((i) => i.agendou_experimental && Date.parse(i.created_at) >= ini - DAY && Date.parse(i.created_at) <= fim);
    if (agend.length) ag++;
    if (agend.some((i) => i.compareceu === true)) cp++;
    if (its.some((i) => i.fechou_matricula && i.data_fechamento && Date.parse(`${i.data_fechamento}T12:00:00-03:00`) >= ini - DAY && Date.parse(`${i.data_fechamento}T12:00:00-03:00`) <= fim)) mt++;
  }
  const conversao_coorte = {
    criterio: `Leads cadastrados no período com pelo menos ${MATURACAO_COORTE_DIAS} dias; eventos da mesma unidade em até ${MATURACAO_COORTE_DIAS} dias do cadastro.`,
    leads_na_coorte: coorte.length,
    leads_fora_da_coorte_imaturos: leadsPeriodo.length - coorte.length,
    agendaram: ag, compareceram: cp, matricularam: mt,
    taxa_agendamento: pct(ag, coorte.length, 'sem_leads_maduros'),
    taxa_comparecimento_entre_agendados: pct(cp, ag, 'sem_agendamentos_na_coorte'),
    taxa_matricula: pct(mt, coorte.length, 'sem_leads_maduros'),
  };
  const r = attendanceRate(pc);
  const taxa_comparecimento_conclusiva = r.taxa_comparecimento == null
    ? { ...nd(pc.revisao_necessaria > 0 ? 'ciclos_em_revisao_no_periodo' : 'sem_ciclos_com_resultado_seguro'), base: r.base_taxa_comparecimento }
    : { valor: Math.round(r.taxa_comparecimento * 100) / 100, base: r.base_taxa_comparecimento };

  // ---------- qualidade ----------
  // duplicidade é sempre dentro da mesma unidade (o mesmo telefone em unidades diferentes é outra pessoa comercial)
  const porTel = new Map<string, LeadRow[]>();
  for (const l of leadsUnidade) if (l.telefone_normalizado) { const k = `${l.unidade_id}|${l.telefone_normalizado}`; porTel.set(k, [...(porTel.get(k) ?? []), l]); }
  const dup = [...porTel.values()].filter((g) => g.length > 1);
  const telefonesDaUnidade = new Set(leadsUnidade.map((l) => l.telefone_normalizado).filter(Boolean) as string[]);
  const unidadesPorTel = new Map<string, Set<string>>();
  for (const l of d.leads) if (l.telefone_normalizado && l.unidade_id) { const s = unidadesPorTel.get(l.telefone_normalizado) ?? new Set<string>(); s.add(l.unidade_id); unidadesPorTel.set(l.telefone_normalizado, s); }
  const conflitosUnidades = ids.length > 1
    ? [...unidadesPorTel.entries()].filter(([, s]) => [...s].filter((u) => set.has(u)).length > 1).length
    : [...telefonesDaUnidade].filter((t) => (unidadesPorTel.get(t)?.size ?? 0) > 1).length;
  const passados = pc.ciclos_analisados - pc.futuros_sem_resultado;
  const conclusivos = pc.comparecimentos_conclusivos + pc.faltas_conclusivas + pc.cancelamentos_conclusivos;
  const ultLead = leadsUnidade.map((l) => l.updated_at ?? l.created_at).sort().at(-1) ?? null;
  const ultInt = ids.map((id) => d.ultimaInteracao.get(id) ?? null).filter(Boolean).sort().at(-1) ?? null;
  const qualidade = {
    cobertura_telefone_normalizado: { ...pct(leadsUnidade.filter((l) => l.telefone_normalizado).length, leadsUnidade.length), com_telefone: leadsUnidade.filter((l) => l.telefone_normalizado).length, total_leads: leadsUnidade.length, referencia: 'fotografia_atual' },
    cobertura_valor_plano: { ...pct(valores.length, mats.length, 'sem_matriculas_no_periodo'), com_valor: valores.length, total: mats.length, referencia: 'matriculas_do_periodo' },
    cobertura_data_matricula: { matriculas_sem_data_historico: ids.reduce((a, id) => a + (d.matriculasSemDataHistorico.get(id) ?? 0), 0), observacao: 'Matrículas sem data não entram em nenhum período; contagem do histórico completo.' },
    cobertura_desfecho_experimentais: { ...pct(conclusivos, passados, 'sem_experimentais_passadas_no_periodo'), com_desfecho_conclusivo: conclusivos, ciclos_passados: passados },
    duplicidades_telefone_na_unidade: { telefones: dup.length, leads_envolvidos: dup.reduce((a, g) => a + g.length, 0), telefones_com_mais_de_um_ativo: dup.filter((g) => g.filter((l) => l.ativo).length > 1).length },
    telefones_em_mais_de_uma_unidade: conflitosUnidades,
    registros_sem_correspondencia: { interacoes_sem_lead: ids.reduce((a, id) => a + (d.interacoesSemLead.get(id) ?? 0), 0), leads_sem_telefone: leadsUnidade.filter((l) => !l.telefone_normalizado).length },
    matriculas_sem_vinculo_verificavel: classes.vinculo_inconclusivo,
    ultima_atualizacao: { lead: ultLead, interacao: ultInt },
  };

  return { fluxo_periodo, fotografia_atual, conversao_coorte, taxas_mesma_populacao: { taxa_comparecimento_conclusiva }, qualidade };
}

export const DEFINICOES = {
  fluxo_periodo: 'Eventos que ocorreram no período, cada um pela própria data (indicada em base_data). Não são taxas: populações diferentes não são divididas entre si.',
  fotografia_atual: 'Estado no momento da consulta, independente do período.',
  conversao_coorte: `Acompanha os mesmos leads do cadastro em diante; as taxas dividem subconjuntos da mesma população.`,
  presenca_datas: 'Data atual do lead gravada à meia-noite UTC é lida como data (sem horário), para não acusar divergência falsa. O resumo comercial antigo não faz essa leitura.',
  faltas_confirmadas: 'Somente com resposta "não compareceu" no controle de presença, vinculada à mesma interação, lead, unidade, data e hora. "Não compareceu" sem evidência aparece em marcacoes_de_falta_sem_evidencia. null quando a unidade não tem controle de presença no período.',
  comparecimentos_confirmados: 'Ciclos com presença registrada ou confirmada, sem conflito, cancelamento ou reagendamento.',
  matriculas: `com_experimental_verificavel: experimental do mesmo lead e unidade, com presença, não cancelada, até ${JANELA_VINCULO_DIAS} dias antes da matrícula. sem_experimental_registrada: o lead não tem experimental. vinculo_inconclusivo: há experimental, mas ela não comprova a origem.`,
  ticket_medio: 'Média de valor_plano das matrículas do período com valor maior que zero.',
  cancelamentos: 'Experimentais canceladas. Cancelamentos de plano estão fora desta fase.',
  unidade: 'Unidade gravada no registro (interação ou lead), sem trocar pela unidade atual do lead.',
  rede: 'Soma das três unidades. Cada lead conta na sua unidade; o mesmo telefone em unidades diferentes conta em cada uma.',
  motivo_perda: 'Categoria segura de um catálogo fechado; textos livres não são retornados.',
};
export { safeLossReason };
