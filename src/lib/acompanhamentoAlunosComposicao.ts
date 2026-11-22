import { z } from 'zod';
import { dataCalendario, normalizarRecursoTecnicoE1 } from './acompanhamentoAlunosContrato';

/** Pure composition of existing OS reads, not an endpoint or an authorization gate.
 * Calendar/selection rules ported from OS studentFollowup.ts, abcEvo.ts and hourlyEntries.ts.
 * Differences are defensive parsing and decimal-string IDs, never nominal CRM matching.
 * Complete flags and before/after references must come from the future authenticated reader.
 */
const unit = z.string().uuid();
const date = z.string().refine(dataCalendario);
const stamp = z.string().datetime({ offset: true });
const id = z.preprocess(v => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 ? String(v) : v, z.string().regex(/^\d+$/));
const text = z.string().max(200);
const active = z.object({ unit_id: unit, id_member: id, nome: text, inicio: date.nullable(), updated_at: stamp.nullable() });
const contract = z.object({ unit_id: unit, id_member: id, id_member_membership: id, nome: text,
  plano: text.nullable(), inicio: date.nullable(), fim: date.nullable(), status: z.union([z.literal(1), z.literal(4), z.literal(5)]), updated_at: stamp.nullable() });
const entry = z.object({ unit_id: unit, id_member: id, entry_key: z.string().min(1).max(300), data: stamp,
  source_date: z.string().max(80).nullable() });
const log = z.object({ unit_id: unit, id: z.union([id, unit]), recurso: text, status: text, iniciado_em: stamp, finalizado_em: stamp.nullable() });
const collection = <T extends z.ZodTypeAny>(row: T) => z.object({ completa: z.boolean(), registros: z.array(row) });
const snapshot = z.object({ unidadeOS: unit, referencia: date, referenciaAntes: stamp, referenciaDepois: stamp,
  conexao: z.object({ unit_id: unit, last_sync_at: stamp.nullable(), last_status: text.nullable(), blocked: z.boolean(), enabled: z.boolean() }).nullable(),
  ativos: collection(active), contratos: collection(contract),
  entradas: collection(entry).extend({ periodo: z.object({ start: date, end: date }).refine(p => p.start <= p.end) }), logs: collection(log),
  tecnico: z.object({ unidades: z.array(z.object({ unit_id: unit, updated_at: stamp.nullable(),
    ultima_tentativa_em: stamp.nullable().optional(), assessments: z.unknown(), workouts: z.unknown() })) }).nullable() });
export type EntradaComposicao = z.infer<typeof snapshot>;
export type AcaoComposta = { action_uid: string; unit_id: string; student_uid: string; display_name: string;
  membership_uid: string | null; technical_uid: string | null; teacher_uid: null; teacher_label: string | null;
  kind: 'renewal' | 'absence' | 'workout' | 'assessment'; due_date: string | null; days: number | null; state: string };
type Motivo = 'source_missing' | 'source_stale' | 'incomplete_source' | 'invalid_identity' | 'invalid_response' | 'unsupported_resource';
export type SerieComposta<T> = { status: 'available' | 'partial' | 'unavailable'; reason_code: Motivo | null;
  data: T[]; total: number | null; updated_at: string | null };
const missing = <T>(reason: Motivo = 'source_missing'): SerieComposta<T> => ({ status: 'unavailable', reason_code: reason, data: [], total: null, updated_at: null });
const available = <T>(data: T[], updated_at: string): SerieComposta<T> => ({ status: 'available', reason_code: null, data, total: data.length, updated_at });
const day = (value: string) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(value));
const distance = (end: string, reference: string) => {
  const local = (v: string) => { const [y, m, d] = v.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
  return Math.round((local(end) - local(reference)) / 86400000);
};
function shift(value: string, days: number) {
  const [y, m, d] = value.split('-').map(Number);
  const v = new Date(y, m - 1, d + days);
  return `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, '0')}-${String(v.getDate()).padStart(2, '0')}`;
}
function entryLocal(value: z.infer<typeof entry>) {
  const raw = value.source_date ?? value.data;
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?$/.test(raw)) {
    const hour = Number(raw.slice(11, 13));
    return dataCalendario(raw.slice(0, 10)) && hour < 24 && Number(raw.slice(14, 16)) < 60 && Number(raw.slice(17, 19)) < 60
      ? { day: raw.slice(0, 10), hour } : null;
  }
  if (!stamp.safeParse(raw).success) return null;
  return { day: day(raw), hour: Number(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife', hour: '2-digit', hourCycle: 'h23' }).format(new Date(raw))) };
}
function merge<T>(series: SerieComposta<T>[]): SerieComposta<T> {
  const covered = series.filter(s => s.status === 'available');
  if (!covered.length) return missing();
  const partial = covered.length !== series.length;
  return { status: partial ? 'partial' : 'available', reason_code: partial ? 'incomplete_source' : null,
    data: covered.flatMap(s => s.data), total: partial ? null : covered.reduce((n, s) => n + s.data.length, 0),
    updated_at: covered.map(s => s.updated_at).filter((s): s is string => s !== null).sort()[0] ?? null };
}

export function comporE1E3(valor: unknown) {
  const p = snapshot.safeParse(valor);
  if (!p.success) return { status: 'unavailable' as const, reason_code: 'invalid_response' as const, data: null };
  const s = p.data;
  const reject = (reason_code: Motivo) => ({ status: 'unavailable' as const, reason_code, data: null });
  const collections = [s.ativos.registros, s.contratos.registros, s.entradas.registros, s.logs.registros];
  if (collections.some(rows => rows.some(r => r.unit_id !== s.unidadeOS)) ||
    (s.conexao && s.conexao.unit_id !== s.unidadeOS) || s.tecnico?.unidades.some(r => r.unit_id !== s.unidadeOS) ||
    new Set(s.ativos.registros.map(r => r.id_member)).size !== s.ativos.registros.length ||
    new Set(s.contratos.registros.map(r => r.id_member_membership)).size !== s.contratos.registros.length || (s.tecnico && s.tecnico.unidades.length !== 1)) return reject('invalid_identity');
  if (s.referenciaAntes !== s.referenciaDepois) return reject('incomplete_source');
  const covered = (resource: string, complete: boolean) => {
    const last = s.logs.registros.filter(l => l.recurso === resource).sort((a, b) => b.iniciado_em.localeCompare(a.iniciado_em) || b.id.localeCompare(a.id))[0];
    return complete && s.logs.completa && s.conexao && !s.conexao.blocked && s.conexao.last_status === 'ok' &&
      s.conexao.last_sync_at && day(s.conexao.last_sync_at) === s.referencia && last?.status === 'ok' &&
      last.finalizado_em !== null && day(last.iniciado_em) === s.referencia;
  };
  const ativosOk = covered('ativos_oficiais', s.ativos.completa);
  const timestamp = s.conexao?.last_sync_at ?? s.referenciaDepois;
  const studentKey = (member: string) => `${s.unidadeOS}:${member}`;
  const action = (member: string, name: string, kind: AcaoComposta['kind'], suffix: string, due_date: string | null, days: number | null, state: string): AcaoComposta => ({
    action_uid: `${s.unidadeOS}:${kind}:${suffix}`, unit_id: s.unidadeOS, student_uid: studentKey(member), display_name: name,
    membership_uid: null, technical_uid: null, teacher_uid: null, teacher_label: null, kind, due_date, days, state });
  // Membership identity is independent of the student; preserve every matching contract.
  const alunos = ativosOk ? available(s.ativos.registros.map(a => ({ unit_id: s.unidadeOS, student_uid: studentKey(a.id_member),
    abc_member_id: a.id_member, display_name: a.nome, membership_uids: s.contratos.completa && covered('contratos', true)
      ? s.contratos.registros.filter(c => c.id_member === a.id_member).map(c => `${s.unidadeOS}:${c.id_member_membership}`) : [],
    is_active: true, active_reference_date: s.referencia })), timestamp) : missing('source_stale');
  const renewals = covered('contratos', s.contratos.completa) ? available(s.contratos.registros.filter(c => c.status === 1 && c.fim &&
    (!c.inicio || distance(c.inicio, s.referencia) <= 0) && distance(c.fim, s.referencia) >= 0 && distance(c.fim, s.referencia) <= 30)
    .map(c => ({ ...action(c.id_member, c.nome, 'renewal', c.id_member_membership, c.fim, c.fim ? distance(c.fim, s.referencia) : null, 'Vigente'),
      membership_uid: `${s.unidadeOS}:${c.id_member_membership}` })).sort((a, b) => (a.days ?? 0) - (b.days ?? 0)), timestamp) : missing<AcaoComposta>('source_stale');
  const renewalBands = [[0, 7], [8, 15], [16, 30]].map(([min, max]) => ({ min, max, ...renewals,
    data: renewals.data.filter(r => r.days !== null && r.days >= min && r.days <= max),
    total: renewals.status === 'available' ? renewals.data.filter(r => r.days !== null && r.days >= min && r.days <= max).length : null }));
  const entries = new Map<string, z.infer<typeof entry>>();
  for (const e of s.entradas.registros) {
    const previous = entries.get(e.entry_key);
    if (previous && JSON.stringify(previous) !== JSON.stringify(e)) return reject('invalid_identity');
    if (!entryLocal(e)) return reject('invalid_response');
    entries.set(e.entry_key, e);
  }
  const entriesOk = covered('acessos', s.entradas.completa);
  // A short query cannot establish 30-day absence even when its own pages are complete.
  const frequencyOk = ativosOk && entriesOk && s.entradas.periodo.start <= shift(s.referencia, -30) && s.entradas.periodo.end >= s.referencia;
  const latest = new Map<string, string>();
  const hourly = new Map<string, { unit_id: string; date: string; hour: number; entries: number }>();
  for (const e of entries.values()) {
    const local = entryLocal(e);
    if (!local || local.day > s.referencia || local.day < s.entradas.periodo.start || local.day > s.entradas.periodo.end) continue;
    if (distance(local.day, s.referencia) >= -30 && local.day > (latest.get(e.id_member) ?? '')) latest.set(e.id_member, local.day);
    // Only completed days enter operational aggregates; never declare today's zero complete.
    if (local.day === s.referencia) continue;
    const key = `${local.day}:${local.hour}`;
    const row = hourly.get(key) ?? { unit_id: s.unidadeOS, date: local.day, hour: local.hour, entries: 0 };
    row.entries++; hourly.set(key, row);
  }
  const absences = frequencyOk ? available(s.ativos.registros.flatMap(a => {
    const last = latest.get(a.id_member);
    const days = last ? -distance(last, s.referencia) : null;
    return last && days !== null && days >= 7 ? [action(a.id_member, a.nome, 'absence', a.id_member, last, days, 'Ausente')] : [];
  }).sort((a, b) => (b.days ?? 0) - (a.days ?? 0)), timestamp) : missing<AcaoComposta>('source_stale');
  const unknown = frequencyOk ? available(s.ativos.registros.filter(a => !latest.has(a.id_member)).map(a => ({ student_uid: studentKey(a.id_member),
    display_name: a.nome, days: null, state: a.inicio && distance(a.inicio, s.referencia) > -7 ? 'Contrato recente sem presença observada' : 'Presença não observada na janela' })), timestamp) : missing('source_stale');
  const technical = (resource: 'workout' | 'assessment') => {
    const t = s.tecnico?.unidades[0];
    if (!ativosOk || !t?.updated_at || day(t.updated_at) !== s.referencia) return missing<AcaoComposta>('source_stale');
    const r = normalizarRecursoTecnicoE1(resource === 'workout' ? t.workouts : t.assessments, s.unidadeOS, resource);
    if (r.status !== 'available') return missing<AcaoComposta>(r.reason_code ?? 'source_missing');
    const data: AcaoComposta[] = [];
    for (const a of s.ativos.registros) {
      const current = r.records.filter(r => r.student_uid === studentKey(a.id_member) && r.due_date !== null)
        .sort((a, b) => (b.due_date ?? '').localeCompare(a.due_date ?? '') || a.technical_uid.localeCompare(b.technical_uid))[0];
      if (!current?.due_date) continue;
      const days = distance(current.due_date, s.referencia);
      if (days > 30) continue;
      data.push({ ...action(a.id_member, a.nome, resource, `${a.id_member}:${current.technical_uid}`, current.due_date, days, days < 0 ? 'Vencido' : 'A vencer'),
        technical_uid: current.technical_uid, teacher_label: current.teacher_label });
    }
    return available(data.sort((a, b) => (a.days ?? 0) - (b.days ?? 0)), t.updated_at);
  };
  const workouts = technical('workout'), assessments = technical('assessment');
  const expired = merge([workouts, assessments].map(r => ({ ...r, data: r.data.filter(a => a.days !== null && a.days < 0) })));
  // Labels are presentation groups inside this unit, not global teacher identities.
  const trainers = new Map<string, { unit_id: string; teacher_uid: null; teacher_label: string; workouts: number; assessments: number }>();
  expired.data.forEach(r => {
    const label = r.teacher_label?.trim() || 'Sem professor informado';
    const row = trainers.get(label) ?? { unit_id: s.unidadeOS, teacher_uid: null, teacher_label: label, workouts: 0, assessments: 0 };
    if (r.kind === 'workout') row.workouts++; else row.assessments++;
    trainers.set(label, row);
  });
  const central = merge([renewals, absences, workouts, assessments]);
  // Same closed-week/month definitions as OS entryPeriods; only proven completed days count.
  const [year, month, referenceDay] = s.referencia.split('-').map(Number);
  const weekday = new Date(year, month - 1, referenceDay).getDay();
  const weekEnd = shift(s.referencia, -weekday - 1);
  const monthStart = new Date(year, month - 2, 1), monthEnd = new Date(year, month - 1, 0);
  const iso = (v: Date) => `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, '0')}-${String(v.getDate()).padStart(2, '0')}`;
  const periods = { four: { start: shift(weekEnd, -27), end: weekEnd }, last: { start: shift(weekEnd, -6), end: weekEnd },
    month: { start: iso(monthStart), end: iso(monthEnd) } };
  const provenDays = new Set<string>();
  s.logs.registros.filter(l => l.recurso === 'acessos' && l.status === 'ok' && l.finalizado_em !== null).forEach(l => {
    const first = new Date(new Date(l.iniciado_em).getTime() - 30 * 86400000).toISOString().slice(0, 10);
    const end = shift(day(l.iniciado_em), -1);
    for (let d = first; d <= end && d < s.referencia; d = shift(d, 1)) {
      if (d >= s.entradas.periodo.start && d <= s.entradas.periodo.end) provenDays.add(d);
    }
  });
  const operationPeriod = (period: { start: string; end: string }) => {
    if (!entriesOk) return { period, ...missing<{ weekday: number; hour: number; total: number; occurrences: number; average: number }>('source_stale') };
    const dates = [...provenDays].filter(d => d >= period.start && d <= period.end).sort();
    const expected = distance(period.end, period.start) + 1;
    const hours = [...new Set([...hourly.values()].filter(r => dates.includes(r.date)).map(r => r.hour))].sort((a, b) => a - b);
    const data = [];
    for (let wd = 0; wd < 7; wd++) for (const hour of hours) {
      const matching = dates.filter(d => { const [y, m, day] = d.split('-').map(Number); return new Date(y, m - 1, day).getDay() === wd; });
      if (!matching.length) continue;
      const total = matching.reduce((n, d) => n + (hourly.get(`${d}:${hour}`)?.entries ?? 0), 0);
      if (total) data.push({ weekday: wd, hour, total, occurrences: matching.length, average: total / matching.length });
    }
    return { period, status: dates.length === expected ? 'available' as const : dates.length ? 'partial' as const : 'unavailable' as const,
      reason_code: dates.length === expected ? null : 'incomplete_source' as const, data,
      total: dates.length === expected ? data.reduce((n, r) => n + r.total, 0) : null, updated_at: timestamp };
  };
  return { status: 'composed' as const, reason_code: null, data: { unidadeOS: s.unidadeOS, referencia: s.referencia,
    alunos, renovacoes: renewals, faixasRenovacao: renewalBands, contratosVencidos: missing<AcaoComposta>('unsupported_resource'),
    frequencia: absences, presencaDesconhecida: unknown,
    faixasAusencia: [[7, 13], [14, 20], [21, 29], [30, Infinity]].map(([min, max]) => ({ min, max, ...absences,
      data: absences.data.filter(r => r.days !== null && r.days >= min && r.days <= max),
      total: absences.status === 'available' ? absences.data.filter(r => r.days !== null && r.days >= min && r.days <= max).length : null })),
    treinos: workouts, avaliacoes: assessments, semTreinoGlobal: missing<AcaoComposta>('unsupported_resource'),
    vencidos: expired, professores: { ...expired, data: [...trainers.values()], total: null }, central,
    operacao: { four: operationPeriod(periods.four), last: operationPeriod(periods.last), month: operationPeriod(periods.month) },
    reservas: missing('unsupported_resource'), ocupacaoSimultanea: missing('unsupported_resource') } };
}

// E4 is aggregate-only. Preserve samples, absolute counts and dates; never sum means or NPS.
const number = z.number().finite().nullable().optional();
const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER).nullable().optional();
const percentage = z.number().min(0).max(100).nullable().optional();
const distribution = z.object({ valor: text, total: count, percentual: percentage });
const summary = z.object({ unidade: text, respostas: count, solicitacoes: count, nps: z.number().min(-100).max(100).nullable().optional(),
  promotores: count, neutros: count, detratores: count, percentual_promotores: percentage, percentual_neutros: percentage,
  percentual_detratores: percentage, media_nota: z.number().min(0).max(10).nullable().optional(), com_comentario: count,
  media_estrelas: z.object({ estrutura: z.number().min(0).max(5).nullable(), equipe: z.number().min(0).max(5).nullable(), treino: z.number().min(0).max(5).nullable() }).optional(),
  distribuicoes: z.object({ pontos_positivos: z.array(distribution).optional(), pontos_melhoria: z.array(distribution).optional(),
    tempo_aluno: z.array(distribution).optional(), status_tratativa: z.array(distribution).optional(), motivos: z.array(distribution).optional(),
    problemas: z.array(distribution).optional(), planos: z.array(distribution).optional(), solucoes_retencao: z.array(distribution).optional(),
    vai_treinar_outro_local: z.array(distribution).optional(), proxima_escolha: z.array(distribution).optional(), fator_escolha: z.array(distribution).optional(),
    acompanhamento: z.array(distribution).optional(), evolucao: z.array(distribution).optional(), status: z.array(distribution).optional() }).optional() });
const crm = z.object({ leads: count, agendadas: count, realizadas: count, matriculas: count, immediateNum: count, immediateDen: count,
  followups: count, followupsAt: stamp.nullable().optional() });
const chat = z.object({ conversas: count, responseMean: number, responseMedian: number, responseP90: number, responseSample: count,
  sla: percentage, ai: percentage, human: percentage, aiCount: count, humanCount: count, queue: count, queue2: count, queue24: count });
const comparison = z.object({ rows: z.array(z.object({ unitId: unit, key: text, period: z.object({ inicio: date, fim: date }),
  crm: crm.nullable(), chat: chat.nullable(), forms: z.unknown(),
  stamps: z.object({ crm: stamp.nullable(), chat: stamp.nullable(), forms: stamp.nullable() }) })) });

/** Explicit server-supplied unit label is needed because forms.por_unidade has no UUID.
 * No inferred aliases, general/network block, personal responses or financial values are returned.
 * Omitting the verified label makes forms unavailable while other scoped aggregates can survive.
 */
export function tratarE4(valor: unknown, unidadeOS: string, periodo: { start: string; end: string }, rotuloFormularioVerificado?: string) {
  const p = comparison.safeParse(valor);
  if (!p.success || !unit.safeParse(unidadeOS).success || !dataCalendario(periodo.start) || !dataCalendario(periodo.end) || periodo.start > periodo.end) return null;
  if (p.data.rows.length !== 1) return null;
  const r = p.data.rows[0];
  if (!r || r.unitId !== unidadeOS || r.period.inicio !== periodo.start || r.period.fim !== periodo.end) return null;
  const formBlock = (kind: 'nps' | 'cancelamentos') => {
    if (!rotuloFormularioVerificado || !r.stamps.forms) return null;
    const root = z.object({ nps: z.object({ por_unidade: z.array(z.unknown()) }), cancelamentos: z.object({ por_unidade: z.array(z.unknown()) }) }).safeParse(r.forms);
    if (!root.success) return null;
    const rows = root.data[kind].por_unidade.map(v => summary.safeParse(v));
    // Malformed or duplicate scoped blocks never fall back to geral or another unit.
    if (rows.some(v => !v.success)) return null;
    const matches = rows.flatMap(v => v.success && v.data.unidade === rotuloFormularioVerificado ? [v.data] : []);
    return matches.length === 1 ? matches[0] : null;
  };
  return { unit_id: unidadeOS, period: { ...periodo },
    crm: r.stamps.crm ? r.crm : null, chat: r.stamps.chat ? r.chat : null,
    forms: { nps: formBlock('nps'), cancelamentos: formBlock('cancelamentos') },
    stamps: r.stamps, individual_responses: null, individual_queue: null };
}