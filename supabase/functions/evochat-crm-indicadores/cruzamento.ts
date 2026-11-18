import { classifyCycles, recifeDay, safeLossReason, timeOf, type AttendanceEvidence, type ExperimentalEvent } from '../_shared/comercialRegras.ts';
import { classificarMatricula, valorPlano, type ExperimentalRow } from './matriculas.ts';
import { canonicalPhone } from './telefone.ts';
import { chaveDoId, UNIDADES, type UnidadeChave } from './unidades.ts';
import { origemOficial, OPCOES_PRESENCA } from './indicadores.ts';

export const MAX_ITENS = 200;
export const MAX_CANDIDATOS = 20;

export interface ItemCruzamento { evochat_lead_id?: string | null; crm_lead_id?: string | null; telefone?: string | null; unidade?: UnidadeChave | null }
export interface LeadCrm {
  id: string; unidade_id: string | null; telefone_normalizado: string | null; ativo: boolean | null;
  created_at: string; origem: string | null; status_funil: string | null; motivo_perda: string | null;
  data_perda: string | null; is_matriculado: boolean | null; data_aula_experimental: string | null;
}
export interface InteracaoCrm extends ExperimentalEvent {
  created_at: string; fechou_matricula: boolean | null; data_fechamento: string | null;
  valor_plano: number | string | null; plano_escolhido: string | null; data_reagendamento: string | null;
}
export interface FollowupCrm { lead_id: string; tipo: string; status: string; data_prevista: string | null; concluido_em: string | null }

export interface BaseCruzamento {
  leadsPorId: Map<string, LeadCrm>;
  leadsPorTelefone: Map<string, LeadCrm[]>;
  interacoesPorLead: Map<string, InteracaoCrm[]>;
  evidenciasPorLead: Map<string, AttendanceEvidence[]>;
  followupsPorLead: Map<string, FollowupCrm[]>;
}

export type StatusCruzamento =
  | 'confirmado_por_id' | 'conflito_id_telefone' | 'conflito_id_unidade' | 'conflito_id_telefone_unidade'
  | 'id_crm_nao_encontrado' | 'id_crm_nao_encontrado_telefone_encontrado'
  | 'telefone_unico' | 'telefone_multiplo' | 'outra_unidade' | 'sem_correspondencia' | 'dados_insuficientes';

const PENDENTE_OK = new Set<StatusCruzamento>(['confirmado_por_id', 'telefone_unico']);
const unidadeInfo = (id: string | null) => { const k = chaveDoId(id); return k ? { chave: k, id } : { chave: null, id }; };
const recentes = (a: LeadCrm, b: LeadCrm) => (b.created_at > a.created_at ? 1 : b.created_at < a.created_at ? -1 : a.id.localeCompare(b.id));

export function historicoDoLead(lead: LeadCrm, base: BaseCruzamento, agora: Date) {
  const ints = base.interacoesPorLead.get(lead.id) ?? [];
  const evid = base.evidenciasPorLead.get(lead.id) ?? [];
  const eventos = ints.filter((i) => i.agendou_experimental).map((i) => ({ ...i, leads: { data_aula_experimental: lead.data_aula_experimental } }));
  const { flags, cycles } = classifyCycles(eventos, evid, '0000-01-01', '9999-12-31', agora, OPCOES_PRESENCA);
  const estadoPorEvento = new Map<string, { estado: string; motivo: string | null }>();
  for (const c of cycles) for (const e of c.eventos) estadoPorEvento.set(e.id, { estado: c.estado, motivo: c.motivo });
  const confirmadas = new Set(evid.filter((c) => c.status === 'respondido' && c.resultado === 'compareceu').map((c) => c.interacao_id));
  const experimentais = eventos
    .sort((a, b) => (a.data_experimental ?? '').localeCompare(b.data_experimental ?? '') || a.created_at.localeCompare(b.created_at))
    .map((e) => {
      const st = estadoPorEvento.get(e.id); const f = flags.get(e.id);
      return {
        interacao_id: e.id,
        agendamento_registrado_em: e.created_at,
        data_experimental: e.data_experimental,
        hora_experimental: timeOf(e.hora_experimental),
        unidade: unidadeInfo(e.unidade_id),
        estado: st?.estado ?? 'sem_data_valida',
        motivo_revisao: st?.motivo ?? null,
        comparecimento_registrado: e.compareceu === true,
        comparecimento_confirmado: st?.estado === 'comparecimentos_conclusivos',
        falta_confirmada: st?.estado === 'faltas_conclusivas',
        falta_sem_evidencia: f?.falta_sem_evidencia ?? false,
        cancelado: e.cancelado === true,
        reagendou: e.reagendou === true,
        data_reagendamento: e.data_reagendamento,
        pendente_confirmacao: st?.estado === 'pendentes_confirmacao' || st?.estado === 'pendentes_sem_horario_verificavel',
      };
    });
  const expRows: ExperimentalRow[] = eventos.map((e) => ({ id: e.id, lead_id: e.lead_id, unidade_id: e.unidade_id, data_experimental: e.data_experimental, compareceu: e.compareceu, cancelado: e.cancelado }));
  const matriculas = ints.filter((i) => i.fechou_matricula)
    .sort((a, b) => (a.data_fechamento ?? '').localeCompare(b.data_fechamento ?? ''))
    .map((m) => {
      const c = classificarMatricula(m, expRows, confirmadas);
      const v = valorPlano(m.valor_plano);
      return {
        interacao_id: m.id, data_matricula: m.data_fechamento, unidade: unidadeInfo(m.unidade_id),
        valor_plano: v, valor_plano_motivo: v == null ? 'valor_nao_informado' : undefined,
        plano: m.plano_escolhido ?? null,
        classificacao: c.classe, motivo_classificacao: c.motivo, experimental_vinculada_id: c.experimental_vinculada_id,
      };
    });
  const fus = (base.followupsPorLead.get(lead.id) ?? []).filter((f) => f.tipo.startsWith('D+'));
  const hoje = agora.getTime();
  const followups_comerciais = {
    total: fus.length,
    concluidos: fus.filter((f) => f.status === 'concluido').length,
    pendentes: fus.filter((f) => f.status === 'pendente' || f.status === 'enviando').length,
    atrasados: fus.filter((f) => (f.status === 'pendente' || f.status === 'enviando') && f.data_prevista && Date.parse(f.data_prevista) < hoje).length,
    cancelados: fus.filter((f) => f.status === 'cancelado').length,
    etapas: fus.sort((a, b) => (a.data_prevista ?? '').localeCompare(b.data_prevista ?? '')).map((f) => ({ tipo: f.tipo, status: f.status, data_prevista: f.data_prevista, concluido_em: f.concluido_em })),
  };
  return {
    crm_lead_id: lead.id,
    criado_em: lead.created_at,
    origem: origemOficial(lead.origem),
    status_funil: lead.status_funil,
    ativo: lead.ativo === true,
    matriculado_atualmente: lead.is_matriculado === true,
    unidade_captacao: unidadeInfo(lead.unidade_id),
    motivo_perda: lead.status_funil === 'perdido' || lead.motivo_perda ? safeLossReason(lead.motivo_perda) : null,
    data_perda: lead.data_perda,
    experimentais,
    matriculas,
    followups_comerciais,
  };
}

export function cruzarItem(item: ItemCruzamento, indice: number, base: BaseCruzamento, agora: Date, incluirHistorico = true) {
  const tel = canonicalPhone(item.telefone ?? null);
  const unidadeId = item.unidade ? UNIDADES[item.unidade] : null;
  const porTel = tel ? [...(base.leadsPorTelefone.get(tel) ?? [])].sort(recentes) : [];
  const porId = item.crm_lead_id ? base.leadsPorId.get(item.crm_lead_id) ?? null : null;
  const avisos: string[] = [];
  let status: StatusCruzamento;
  let candidatos: LeadCrm[] = [];
  let sugestao: string | null = null;

  if (item.crm_lead_id) {
    if (porId) {
      const telDiverge = !!tel && !!porId.telefone_normalizado && porId.telefone_normalizado !== tel;
      const uniDiverge = !!unidadeId && porId.unidade_id !== unidadeId;
      if (tel && !porId.telefone_normalizado) avisos.push('lead_crm_sem_telefone_para_conferir');
      status = telDiverge && uniDiverge ? 'conflito_id_telefone_unidade' : telDiverge ? 'conflito_id_telefone' : uniDiverge ? 'conflito_id_unidade' : 'confirmado_por_id';
      candidatos = [porId, ...porTel.filter((l) => l.id !== porId.id)];
      if (porTel.some((l) => l.id !== porId.id)) avisos.push('telefone_tambem_em_outros_leads');
    } else {
      status = porTel.length ? 'id_crm_nao_encontrado_telefone_encontrado' : 'id_crm_nao_encontrado';
      candidatos = porTel;
    }
  } else if (!tel) {
    status = 'dados_insuficientes';
  } else if (!porTel.length) {
    status = 'sem_correspondencia';
  } else {
    const naUnidade = unidadeId ? porTel.filter((l) => l.unidade_id === unidadeId) : porTel;
    candidatos = porTel;
    if (unidadeId && !naUnidade.length) status = 'outra_unidade';
    else if (naUnidade.length === 1) {
      status = 'telefone_unico';
      if (porTel.length > 1) avisos.push('telefone_tambem_em_outra_unidade');
    } else {
      status = 'telefone_multiplo';
      sugestao = (naUnidade.find((l) => l.ativo) ?? naUnidade[0]).id;
    }
  }
  if (candidatos.length > MAX_CANDIDATOS) avisos.push('candidatos_truncados');
  const pendente = !PENDENTE_OK.has(status);
  return {
    indice,
    evochat_lead_id: item.evochat_lead_id ?? null,
    crm_lead_id_informado: item.crm_lead_id ?? null,
    unidade_informada: item.unidade ?? null,
    status,
    pendente_validacao: pendente,
    crm_lead_id_confirmado: pendente ? null : candidatos[0]?.id ?? null,
    sugestao_crm_lead_id: sugestao,
    observacao_sugestao: sugestao ? 'Somente sugestão (ativo mais recente na unidade). Nenhuma matrícula é atribuída automaticamente.' : undefined,
    avisos,
    candidatos: candidatos.slice(0, MAX_CANDIDATOS).map((l) => ({
      crm_lead_id: l.id,
      correspondencia: { por_id: !!porId && porId.id === l.id, por_telefone: !!tel && l.telefone_normalizado === tel },
      na_unidade_informada: unidadeId ? l.unidade_id === unidadeId : null,
      sugerido: sugestao === l.id,
      ...(incluirHistorico ? { historico: historicoDoLead(l, base, agora) } : { unidade_captacao: unidadeInfo(l.unidade_id), ativo: l.ativo === true, criado_em: l.created_at }),
    })),
  };
}

export function resumoCruzamento(resultados: ReturnType<typeof cruzarItem>[]) {
  const por_status: Record<string, number> = {};
  for (const r of resultados) por_status[r.status] = (por_status[r.status] ?? 0) + 1;
  return { itens: resultados.length, pendentes_validacao: resultados.filter((r) => r.pendente_validacao).length, sem_correspondencia: (por_status.sem_correspondencia ?? 0) + (por_status.id_crm_nao_encontrado ?? 0), por_status };
}
export { recifeDay };
