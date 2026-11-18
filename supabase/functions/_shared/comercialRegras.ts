// Regras comerciais puras compartilhadas. Cópia fiel das regras de
// funil-comercial-resumo (regras.ts, operacionais.ts, apresentacao.ts), com a
// classificação de ciclos exposta individualmente. A paridade com o original é
// garantida por evochat-crm-indicadores/paridade_test.ts; não alterar sem ele.

export function validDay(day: unknown): day is string {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const [y, m, d] = day.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}
export const recifeStart = (day: string) => `${day}T00:00:00-03:00`;
export const recifeDay = (time: string) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(time));

// ---------------- motivos de perda (catálogo fechado) ----------------
const safeLossLabels = [
  'Preço alto', 'Localização inconveniente', 'Falta de tempo', 'Preferiu outro lugar',
  'Desistiu / Sem interesse', 'Não conseguimos contato', 'Vai pensar (follow-up)',
  'Mudou de cidade', 'Outro', 'Preço', 'Não gostou do treino', 'Só estava testando',
  'Não tem interesse', 'Optou por outra academia', 'Problemas financeiros',
  'Problemas de saúde', 'Sem tempo disponível', 'Não atende / Telefone inválido',
  'NÃO INFORMADO',
];
export function safeLossReason(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) return 'NÃO INFORMADO';
  const label = value.trim();
  const known = safeLossLabels.find((item) => item.toLocaleLowerCase('pt-BR') === label.toLocaleLowerCase('pt-BR'));
  if (known) return label;
  const category = safeLossLabels.find((item) => label.toLocaleLowerCase('pt-BR').startsWith(`${item.toLocaleLowerCase('pt-BR')}:`));
  return category ?? 'Outro';
}

// ---------------- presença das experimentais ----------------
export interface ExperimentalEvent {
  id: string; lead_id: string | null; unidade_id: string | null; agendou_experimental: boolean;
  data_experimental: string | null; hora_experimental: string | null; compareceu: boolean | null;
  cancelado: boolean; reagendou: boolean;
  leads?: { data_aula_experimental: string | null } | null;
}
export interface AttendanceEvidence {
  id: string; interacao_id: string; lead_id: string; unidade_id: string;
  data_aula: string; hora_aula: string; status: string; resultado: string | null; respondido_em: string | null;
}
export const timeOf = (value: string | null) =>
  value && /^\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(value) && Number(value.slice(0, 2)) < 24 && Number(value.slice(3, 5)) < 60 ? value.slice(0, 5) : null;

export type CycleState =
  | 'comparecimentos_conclusivos' | 'faltas_conclusivas' | 'cancelamentos_conclusivos'
  | 'futuros_sem_resultado' | 'pendentes_confirmacao' | 'pendentes_sem_horario_verificavel' | 'revisao_necessaria';

export interface EventFlags {
  comparecimento_registrado: boolean;
  falta_confirmada: boolean;
  falta_sem_evidencia: boolean;
  cancelado: boolean;
  reagendou: boolean;
}
export interface Cycle {
  eventos: ExperimentalEvent[];
  unidade_id: string | null;
  estado: CycleState;
  motivo: string | null;
}

/** Seleciona eventos, classifica cada ciclo e marca cada evento, com as mesmas regras do resumo. */
export interface CycleOptions {
  /**
   * leads.data_aula_experimental gravada exatamente à meia-noite UTC representa só a data
   * (sem horário); comparar pelo dia de Recife a desloca para o dia anterior. Com esta opção,
   * esses valores são lidos pela data UTC. Padrão false = comportamento idêntico ao resumo.
   */
  dataLeadMeiaNoiteUtcComoData?: boolean;
}
export const leadDay = (value: string, opts: CycleOptions = {}) => {
  const iso = new Date(value).toISOString();
  return opts.dataLeadMeiaNoiteUtcComoData && iso.endsWith('T00:00:00.000Z') ? iso.slice(0, 10) : recifeDay(value);
};

export function classifyCycles(events: ExperimentalEvent[], evidence: AttendanceEvidence[], inicio: string, fim: string, now = new Date(), opts: CycleOptions = {}) {
  const selected = [...new Map(events.filter((e) => e.agendou_experimental === true && validDay(e.data_experimental) && e.data_experimental >= inicio && e.data_experimental < fim).map((e) => [e.id, e])).values()];
  const controls = new Map<string, AttendanceEvidence[]>();
  for (const item of evidence) { const list = controls.get(item.interacao_id) ?? []; list.push(item); controls.set(item.interacao_id, list); }
  const slotKey = (e: ExperimentalEvent) => JSON.stringify([e.lead_id, e.unidade_id, e.data_experimental, timeOf(e.hora_experimental) ?? 'sem_hora']);
  const personSlot = (e: ExperimentalEvent) => JSON.stringify([e.lead_id, e.data_experimental, timeOf(e.hora_experimental)]);
  const unitAssignments = new Map<string, Set<string | null>>();
  for (const e of selected) { if (e.lead_id && timeOf(e.hora_experimental)) { const set = unitAssignments.get(personSlot(e)) ?? new Set<string | null>(); set.add(e.unidade_id); unitAssignments.set(personSlot(e), set); } }
  function matching(e: ExperimentalEvent) {
    return (controls.get(e.id) ?? []).filter((c) => c.status === 'respondido' && c.respondido_em && c.lead_id === e.lead_id && c.unidade_id === e.unidade_id && c.data_aula === e.data_experimental && timeOf(c.hora_aula) === timeOf(e.hora_experimental) && timeOf(c.hora_aula) !== null);
  }
  const confirmedNegative = (e: ExperimentalEvent) => matching(e).some((c) => c.resultado === 'nao_compareceu');
  const flags = new Map<string, EventFlags>();
  const cycles = new Map<string, ExperimentalEvent[]>();
  for (const e of selected) {
    const neg = confirmedNegative(e);
    flags.set(e.id, {
      comparecimento_registrado: e.compareceu === true,
      falta_confirmada: neg,
      falta_sem_evidencia: e.compareceu === false && !neg,
      cancelado: e.cancelado === true,
      reagendou: e.reagendou === true,
    });
    const groupKey = e.lead_id ? slotKey(e) : JSON.stringify(['sem_lead', e.id]);
    const list = cycles.get(groupKey) ?? []; list.push(e); cycles.set(groupKey, list);
  }
  const out: Cycle[] = [];
  for (const group of cycles.values()) {
    const first = group[0]; if (!first) continue;
    let state: CycleState; let reason: string | null = null;
    const time = timeOf(first.hora_experimental);
    const responses = group.flatMap(matching);
    const yes = group.some((e) => e.compareceu === true) || responses.some((c) => c.resultado === 'compareceu');
    const no = responses.some((c) => c.resultado === 'nao_compareceu');
    const divergent = group.some((e) => e.leads?.data_aula_experimental && leadDay(e.leads.data_aula_experimental, opts) !== e.data_experimental);
    if (group.length > 1) { state = 'revisao_necessaria'; reason = 'multiplos_registros_mesmo_ciclo'; }
    else if (!first.lead_id) { state = 'revisao_necessaria'; reason = 'identidade_do_ciclo_ausente'; }
    else if ((unitAssignments.get(personSlot(first))?.size ?? 0) > 1) { state = 'revisao_necessaria'; reason = 'unidades_conflitantes_mesmo_horario'; }
    else if (divergent) { state = 'revisao_necessaria'; reason = 'data_atual_do_lead_divergente'; }
    else if (yes && no) { state = 'revisao_necessaria'; reason = 'resultados_contraditorios'; }
    else if (responses.some((c) => c.resultado === 'compareceu') && first.compareceu === false) { state = 'revisao_necessaria'; reason = 'resultado_atual_diverge_da_evidencia'; }
    else if (first.cancelado && (yes || no)) { state = 'revisao_necessaria'; reason = 'cancelamento_com_resultado_sem_sequencia'; }
    else if (first.reagendou) { state = 'revisao_necessaria'; reason = 'reagendamento_sem_ciclo_anterior_comprovado'; }
    else if (first.cancelado) state = 'cancelamentos_conclusivos';
    else if (yes) state = 'comparecimentos_conclusivos';
    else if (no) state = 'faltas_conclusivas';
    else if (first.compareceu === false) { state = 'revisao_necessaria'; reason = 'falta_pode_ser_valor_padrao'; }
    else if (!time) state = first.data_experimental && first.data_experimental <= recifeDay(now.toISOString()) ? 'pendentes_sem_horario_verificavel' : 'futuros_sem_resultado';
    else state = Date.parse(`${first.data_experimental}T${time}:00-03:00`) < now.getTime() ? 'pendentes_confirmacao' : 'futuros_sem_resultado';
    out.push({ eventos: group, unidade_id: first.unidade_id, estado: state, motivo: reason });
  }
  return { selected, flags, cycles: out };
}

const emptyCounts = () => ({ agendamentos_registrados: 0, comparecimentos_registrados: 0, faltas_registradas: 0, cancelamentos_registrados: 0, reagendamentos_registrados: 0, pendentes_confirmacao: 0, pendentes_sem_horario_verificavel: 0, revisao_necessaria: 0, comparecimentos_conclusivos: 0, faltas_conclusivas: 0, cancelamentos_conclusivos: 0, futuros_sem_resultado: 0, marcacoes_falta_sem_evidencia: 0, ciclos_analisados: 0 });
export type PresenceCounts = ReturnType<typeof emptyCounts>;

/** Contagens por unidade (chave = unidade_id ou 'unidade_nao_identificada'), mesmas regras do resumo. */
export function countPresence(events: ExperimentalEvent[], evidence: AttendanceEvidence[], unitIds: Set<string>, inicio: string, fim: string, now = new Date(), opts: CycleOptions = {}) {
  const { selected, flags, cycles } = classifyCycles(events, evidence, inicio, fim, now, opts);
  const keyOf = (u: string | null) => (u && unitIds.has(u) ? u : 'unidade_nao_identificada');
  const total = emptyCounts();
  const byUnit = new Map<string, PresenceCounts>();
  const reasons = new Map<string, Map<string, number>>();
  for (const e of selected) {
    const local = byUnit.get(keyOf(e.unidade_id)) ?? emptyCounts(); byUnit.set(keyOf(e.unidade_id), local);
    const f = flags.get(e.id)!;
    for (const t of [total, local]) {
      t.agendamentos_registrados++;
      if (f.comparecimento_registrado) t.comparecimentos_registrados++;
      if (f.falta_confirmada) t.faltas_registradas++;
      if (f.falta_sem_evidencia) t.marcacoes_falta_sem_evidencia++;
      if (f.cancelado) t.cancelamentos_registrados++;
      if (f.reagendou) t.reagendamentos_registrados++;
    }
  }
  for (const c of cycles) {
    const k = keyOf(c.unidade_id);
    const local = byUnit.get(k); if (!local) continue;
    total[c.estado]++; local[c.estado]++; total.ciclos_analisados++; local.ciclos_analisados++;
    if (c.motivo) { const m = reasons.get(k) ?? new Map<string, number>(); m.set(c.motivo, (m.get(c.motivo) ?? 0) + 1); reasons.set(k, m); }
  }
  return { total, byUnit, reasons };
}

export const attendanceRate = (c: PresenceCounts) => ({
  base_taxa_comparecimento: c.comparecimentos_conclusivos + c.faltas_conclusivas,
  taxa_comparecimento: c.revisao_necessaria > 0 || c.comparecimentos_conclusivos + c.faltas_conclusivas === 0 ? null : 100 * c.comparecimentos_conclusivos / (c.comparecimentos_conclusivos + c.faltas_conclusivas),
});
