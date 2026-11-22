import { z } from 'zod';

/** Document v2.0, 2026-11-21. Pure preparation, not an OS client or authorization gate. */
export const leitoresPorAba = {
  central: ['E1', 'E2', 'E3'], renovacoes: ['E3'], frequencia: ['E3', 'E5'],
  treinos: ['E1', 'E3'], vencidos: ['E1', 'E3'], aniversariantes: ['E2'],
  experiencia: ['E4'], comercial: ['CRM', 'E4'], operacao: ['E3'],
} as const;

const uuid = z.string().uuid();
const decimal = z.preprocess(value => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? String(value) : value, z.string().regex(/^\d+$/));
const timestamp = z.string().datetime({ offset: true }).nullable();
export function dataCalendario(valor: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const [ano, mes, dia] = valor.split('-').map(Number);
  const data = new Date(ano, mes - 1, dia);
  return data.getFullYear() === ano && data.getMonth() === mes - 1 && data.getDate() === dia;
}
const dataISO = z.string().refine(dataCalendario);
const periodo = z.object({ start: dataISO, end: dataISO }).strict().refine(p => p.start <= p.end);
const disponibilidade = z.enum(['available', 'partial', 'unavailable']);
const cobertura = z.object({
  authorized_unit_ids: z.array(uuid).min(1), covered_unit_ids: z.array(uuid),
  missing_unit_ids: z.array(uuid), complete: z.boolean(),
}).strict().superRefine((c, ctx) => {
  const autorizadas = new Set(c.authorized_unit_ids);
  const cobertas = new Set(c.covered_unit_ids);
  const faltantes = new Set(c.missing_unit_ids);
  if (autorizadas.size !== c.authorized_unit_ids.length || cobertas.size !== c.covered_unit_ids.length || faltantes.size !== c.missing_unit_ids.length ||
    [...cobertas, ...faltantes].some(id => !autorizadas.has(id)) || [...cobertas].some(id => faltantes.has(id)) ||
    [...autorizadas].some(id => !cobertas.has(id) && !faltantes.has(id)) || c.complete !== (faltantes.size === 0)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'invalid_coverage' });
  }
});

export const metadadosLeitura = z.object({
  contract_version: z.literal('2.0'), resource: z.string().min(1).max(80), status: disponibilidade,
  reference_date: dataISO, period: periodo.nullable(), updated_at: timestamp,
  last_attempt_at: timestamp, stale: z.boolean(),
  // Closed codes only: never expose free-form diagnostics from upstream.
  reason_code: z.enum(['delegation_pending', 'unit_unmapped', 'source_missing', 'source_stale', 'incomplete_source', 'invalid_identity', 'invalid_response', 'permission_denied', 'read_failed', 'unsupported_resource']).nullable(),
  coverage: cobertura,
  pagination: z.object({ limit: z.number().int().min(1).max(200), next_cursor: z.string().min(1).max(4096).nullable(), total: z.number().int().nonnegative().nullable() }).strict(),
}).strict().superRefine((m, ctx) => {
  if ((m.status === 'available' && (!m.coverage.complete || m.stale || !m.updated_at)) ||
    (!m.coverage.complete && m.status === 'available') ||
    (m.status !== 'available' && !m.reason_code) ||
    (m.status === 'unavailable' && m.pagination.total !== null)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'invalid_availability' });
  }
});
export type MetadadosLeitura = z.infer<typeof metadadosLeitura>;

/** Explicit UUID pairs supplied by the authenticated server, never inferred from names. */
export type VinculoUnidadeOS = { crm_unit_id: string; os_unit_id: string };
export function unidadeOSDoCatalogo(crmId: string, catalogo: readonly VinculoUnidadeOS[]) {
  if (!uuid.safeParse(crmId).success || catalogo.some(v => !uuid.safeParse(v.crm_unit_id).success || !uuid.safeParse(v.os_unit_id).success) ||
    new Set(catalogo.map(v => v.crm_unit_id)).size !== catalogo.length ||
    new Set(catalogo.map(v => v.os_unit_id)).size !== catalogo.length) return null;
  return catalogo.find(v => v.crm_unit_id === crmId)?.os_unit_id ?? null;
}

const aluno = z.object({
  unit_id: uuid, student_uid: z.string(), abc_member_id: decimal, display_name: z.string().max(200),
  membership_uids: z.array(z.string()), is_active: z.boolean().nullable(), active_reference_date: dataISO.nullable(),
  birth_date: dataISO.nullable(), phone_e164: z.string().regex(/^\+[1-9]\d{7,14}$/).nullable(),
  birth_date_valid: z.boolean(), phone_valid: z.boolean(), birthday_date: dataISO.nullable(),
  birthday_year: z.number().int().nullable(), age_on_birthday: z.number().int().nonnegative().nullable(),
  contact_status: z.enum(['pending', 'congratulated']).nullable(), contact_confirmed_at: timestamp, updated_at: timestamp,
}).superRefine((a, ctx) => {
  if (a.student_uid !== `${a.unit_id}:${a.abc_member_id}` ||
    a.membership_uids.some(id => !id.startsWith(`${a.unit_id}:`) || !/^\d+$/.test(id.slice(a.unit_id.length + 1))) ||
    new Set(a.membership_uids).size !== a.membership_uids.length ||
    a.birth_date_valid !== (a.birth_date !== null) || a.phone_valid !== (a.phone_e164 !== null) ||
    (a.is_active !== null && !a.active_reference_date)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'invalid_identity' });
  }
});

/** Validates proposed DTO only; raw E2 payload is not this shape. Unknown fields are stripped. */
export function normalizarAlunosDTO(valor: unknown, meta: MetadadosLeitura, incluirAniversario = false) {
  const m = metadadosLeitura.safeParse(meta);
  const parsed = z.array(aluno).safeParse(valor);
  if (!m.success || !parsed.success || (incluirAniversario && m.data.resource !== 'birthdays')) return null;
  const rows = parsed.data;
  if (m.data.status === 'unavailable' && rows.length) return null;
  if (rows.some(a => !m.data.coverage.covered_unit_ids.includes(a.unit_id) ||
    (a.birth_date !== null && a.birth_date > m.data.reference_date) ||
    (a.contact_status !== null && (a.birthday_year === null || a.birthday_date === null)) ||
    (a.contact_status === 'congratulated' && a.contact_confirmed_at === null))) return null;
  if (new Set(rows.map(a => a.student_uid)).size !== rows.length) return null;
  if (rows.length > m.data.pagination.limit || (m.data.pagination.total !== null && m.data.pagination.total < rows.length)) return null;
  return rows.map(a => incluirAniversario ? a : ({ ...a, birth_date: null, phone_e164: null, birth_date_valid: false, phone_valid: false,
    birthday_date: null, birthday_year: null, age_on_birthday: null, contact_status: null, contact_confirmed_at: null }));
}

const acompanhamento = z.object({
  action_uid: z.string().min(1), unit_id: uuid, student_uid: z.string(), membership_uid: z.string().nullable(),
  technical_uid: z.string().nullable(), teacher_uid: z.null(), teacher_label: z.string().max(200).nullable(),
  kind: z.enum(['renewal', 'absence', 'workout', 'assessment', 'birthday']), due_date: dataISO.nullable(),
  days: z.number().int().nullable(), state: z.string().min(1).max(80), availability: disponibilidade, source_updated_at: timestamp,
});
export function normalizarFollowupsDTO(valor: unknown, meta: MetadadosLeitura) {
  const m = metadadosLeitura.safeParse(meta);
  const parsed = z.array(acompanhamento).safeParse(valor);
  if (!m.success || !parsed.success) return null;
  const rows = parsed.data;
  if (m.data.status === 'unavailable' && rows.length) return null;
  if (rows.length > m.data.pagination.limit || (m.data.pagination.total !== null && m.data.pagination.total < rows.length)) return null;
  if (new Set(rows.map(r => r.action_uid)).size !== rows.length || rows.some(r =>
    !m.data.coverage.covered_unit_ids.includes(r.unit_id) ||
    !r.student_uid.startsWith(`${r.unit_id}:`) || !/^\d+$/.test(r.student_uid.slice(r.unit_id.length + 1)) ||
    (r.membership_uid !== null && (!r.membership_uid.startsWith(`${r.unit_id}:`) || !/^\d+$/.test(r.membership_uid.slice(r.unit_id.length + 1)))) ||
    (r.technical_uid !== null && (!r.technical_uid.startsWith(`${r.unit_id}:${r.kind}:`) || !/^\d+$/.test(r.technical_uid.slice(`${r.unit_id}:${r.kind}:`.length)))) ||
    (r.kind === 'renewal' && r.membership_uid === null) ||
    ((r.kind === 'workout' || r.kind === 'assessment') && !r.technical_uid) ||
    (r.availability === 'available' && !r.source_updated_at))) return null;
  return rows;
}

/** Projections copied from E3; declarative descriptors contain no host or credential. */
const recursosREST = {
  units: { select: 'id,name,slug,show_in_selector', order: 'id' },
  abc_evo_active_members: { select: 'unit_id,id_member,nome,contrato,tipo_contrato,inicio,fim,updated_at', order: 'unit_id,id_member', ativo: 'eq.true' },
  abc_evo_contracts: { select: 'unit_id,id_member_membership,id_member,nome,plano,inicio,fim,status,updated_at', order: 'unit_id,id_member_membership', ativo: 'eq.true', status: 'in.(1,4,5)' },
  abc_evo_entries: { select: 'unit_id,id_member,data,entry_key,source_date:raw->>date', order: 'unit_id,entry_key', presenca_valida: 'eq.true' },
  abc_evo_connections: { select: 'unit_id,last_sync_at,last_status,blocked,enabled', order: 'unit_id' },
  abc_evo_sync_logs: { select: 'id,unit_id,recurso,status,iniciado_em,finalizado_em', order: 'iniciado_em.desc,id' },
  unit_occupancy_config: { select: 'unit_id,default_capacity,hours,overrides,updated_at', order: 'unit_id' },
} as const;
const unidades = z.array(uuid).min(1);
const semDuplicatas = (ids: string[]) => new Set(ids).size === ids.length;
const pedido = z.discriminatedUnion('reader', [
  z.object({ reader: z.literal('E1'), unit_ids: unidades.max(10).refine(semDuplicatas) }).strict(),
  z.object({ reader: z.literal('E2'), unit_id: uuid }).strict(),
  z.object({ reader: z.literal('E3'), unit_ids: unidades.refine(semDuplicatas), resource: z.enum(['units', 'abc_evo_active_members', 'abc_evo_contracts', 'abc_evo_entries', 'abc_evo_connections', 'abc_evo_sync_logs', 'unit_occupancy_config']), offset: z.number().int().nonnegative().default(0), limit: z.number().int().min(1).max(1000).default(1000), period: periodo.optional() }).strict(),
  z.object({ reader: z.literal('E4'), unit_ids: unidades.max(3).refine(semDuplicatas), periods: z.array(periodo).min(1).max(16) }).strict(),
  z.object({ reader: z.literal('E5'), unit_id: uuid, days: z.union([z.literal(7), z.literal(14), z.literal(21), z.literal(30)]) }).strict(),
]);
/** Caller must supply the server-verified OS catalog. This does NOT authenticate that caller. */
export function prepararPedidoOS(valor: unknown, catalogoAutorizado: readonly string[]) {
  const parsed = pedido.safeParse(valor);
  if (!parsed.success) return null;
  const p = parsed.data;
  const ids = p.reader === 'E2' || p.reader === 'E5' ? [p.unit_id] : p.unit_ids;
  if (ids.some(id => !catalogoAutorizado.includes(id))) return null;
  switch (p.reader) {
    case 'E1': return { reader: p.reader, method: 'POST', path: '/functions/v1/abcevo-sync', body: { acao: 'acompanhamento', unit_ids: p.unit_ids } } as const;
    case 'E2': return { reader: p.reader, method: 'POST', path: '/rest/v1/rpc/student_birthdays', body: { _unit: p.unit_id } } as const;
    case 'E4': return { reader: p.reader, method: 'POST', path: '/functions/v1/comparison-local', body: { units: p.unit_ids, periods: p.periods.map(p => ({ inicio: p.start, fim: p.end })) } } as const;
    case 'E5': return { reader: p.reader, method: 'POST', path: '/rest/v1/rpc/frequencia_ausentes_geo', body: { _unit: p.unit_id, _dias: p.days } } as const;
    case 'E3': {
      if ((p.resource === 'abc_evo_entries' || p.resource === 'abc_evo_sync_logs') && !p.period) return null;
      const scope = p.resource === 'units' ? { id: `in.(${ids.join(',')})` } : { unit_id: `in.(${ids.join(',')})` };
      const janela = !p.period ? {} : p.resource === 'abc_evo_entries' ? { and: `(data.gte.${p.period.start}T00:00:00-03:00,data.lt.${diaSeguinte(p.period.end)}T00:00:00-03:00)` } :
        p.resource === 'abc_evo_sync_logs' ? { and: `(iniciado_em.gte.${p.period.start}T00:00:00-03:00,iniciado_em.lt.${diaSeguinte(p.period.end)}T00:00:00-03:00)` } : {};
      return { reader: p.reader, method: 'GET', path: `/rest/v1/${p.resource}`, query: { ...recursosREST[p.resource], ...scope, ...janela, offset: p.offset, limit: p.limit } } as const;
    }
  }
}
function diaSeguinte(valor: string) {
  const [ano, mes, dia] = valor.split('-').map(Number);
  const d = new Date(ano, mes - 1, dia + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Atomic in-memory collection: error or changed source discards every page. No actual fetch. */
export async function coletarPaginasOS<T>(ler: (offset: number, limit: number) => Promise<{ rows: T[]; reference: string; complete: boolean }>, limite = 1000, maxPaginas = 100) {
  if (!Number.isInteger(limite) || limite < 1 || limite > 1000 || !Number.isInteger(maxPaginas) || maxPaginas < 1) return null;
  const rows: T[] = [];
  let reference: string | null = null;
  try {
    for (let i = 0; i < maxPaginas; i++) {
      const page = await ler(i * limite, limite);
      if (!page.complete || !page.reference || (reference !== null && page.reference !== reference) || page.rows.length > limite) return null;
      reference = page.reference;
      rows.push(...page.rows);
      if (page.rows.length < limite) return { rows, reference };
    }
  } catch { /* Discard all partial data; never return upstream errors. */ }
  return null;
}

const registroTecnico = z.object({ unit_id: uuid, id_member: decimal, id: decimal,
  expires: dataISO.nullable(), trainer: z.string().max(200).nullable() });
const fotoTecnica = z.object({ status: z.string(), records: z.array(z.unknown()).optional(), pages: z.number().int().nonnegative().optional() });
/** E1 raw resource whitelist only. This does not calculate follow-ups or activate a reader. */
export function normalizarRecursoTecnicoE1(valor: unknown, unidadeOS: string, recurso: 'workout' | 'assessment') {
  const indisponivel = (reason: 'source_missing' | 'incomplete_source' | 'invalid_identity') =>
    ({ status: 'unavailable' as const, reason_code: reason, records: [] });
  const foto = fotoTecnica.safeParse(valor);
  if (!uuid.safeParse(unidadeOS).success || !foto.success || foto.data.status !== 'ok' || !foto.data.records) return indisponivel('source_missing');
  // Hitting the original collection cap does not prove that the source ended.
  if (foto.data.pages !== undefined && foto.data.pages >= 20) return indisponivel('incomplete_source');
  const parsed = z.array(registroTecnico).safeParse(foto.data.records);
  if (!parsed.success || parsed.data.some(r => r.unit_id !== unidadeOS) ||
    new Set(parsed.data.map(r => r.id)).size !== parsed.data.length) return indisponivel('invalid_identity');
  return { status: 'available' as const, reason_code: null, records: parsed.data.map(r => ({
    unit_id: r.unit_id, student_uid: `${r.unit_id}:${r.id_member}`, technical_uid: `${r.unit_id}:${recurso}:${r.id}`,
    due_date: r.expires, teacher_uid: null, teacher_label: r.trainer,
  })) };
}

const aniversarioBruto = z.object({ unit_id: uuid, id_member: decimal, nome: z.string().max(200),
  birth_date: z.string().nullable(), telefone: z.string().nullable(), updated_at: timestamp });
const contatoBruto = z.object({ id_member: decimal, year: z.number().int(), confirmed_at: z.string().datetime({ offset: true }) });

/** Same occurrence/phone rules as OS studentBirthdays.ts; IDs stay decimal strings.
 * Meta must be supplied by the future authenticated server from verified active-source coverage.
 * No caller authentication, requests, birthday confirmations or student matching are performed here.
 */
export function normalizarAniversariosE2(valor: unknown, meta: MetadadosLeitura) {
  const m = metadadosLeitura.safeParse(meta);
  const parsed = z.object({ students: z.array(aniversarioBruto), contacts: z.array(contatoBruto).optional() }).safeParse(valor);
  if (!m.success || !parsed.success || m.data.resource !== 'birthdays' || m.data.status === 'unavailable' ||
    m.data.coverage.authorized_unit_ids.length !== 1 || m.data.coverage.covered_unit_ids.length !== 1) return null;
  const unidade = m.data.coverage.covered_unit_ids[0];
  const { students, contacts } = parsed.data;
  if (students.some(s => s.unit_id !== unidade) || new Set(students.map(s => s.id_member)).size !== students.length ||
    (contacts && new Set(contacts.map(c => `${c.id_member}:${c.year}`)).size !== contacts.length)) return null;
  // RPC is unpaginated: a complete contacts array proves coverage, an omitted array does not.
  const dados = students.map(s => {
    const birth = s.birth_date && dataCalendario(s.birth_date) && s.birth_date <= m.data.reference_date ? s.birth_date : null;
    let n = (s.telefone ?? '').replace(/\D/g, '');
    if (n.startsWith('00')) n = n.slice(2);
    if (n.length === 10 || n.length === 11) n = `55${n}`;
    const phone = /^55[1-9]\d(?:[2-5]\d{7}|9\d{8})$/.test(n) ? `+${n}` : null;
    let occurrence: { date: string; year: number; age: number } | null = null;
    if (birth) {
      const [by, month, day] = birth.split('-').map(Number);
      const dateFor = (year: number) => `${year}-${String(month).padStart(2, '0')}-${String(month === 2 && day === 29 && new Date(year, 2, 0).getDate() === 28 ? 28 : day).padStart(2, '0')}`;
      let year = Number(m.data.reference_date.slice(0, 4));
      let date = dateFor(year);
      if (date < m.data.reference_date) { year++; date = dateFor(year); }
      occurrence = { date, year, age: year - by };
    }
    const contact = occurrence ? contacts?.find(c => c.id_member === s.id_member && c.year === occurrence.year) : undefined;
    return { unit_id: s.unit_id, student_uid: `${s.unit_id}:${s.id_member}`, abc_member_id: s.id_member,
      display_name: s.nome, membership_uids: [], is_active: true, active_reference_date: m.data.reference_date,
      birth_date: birth, phone_e164: phone, birth_date_valid: birth !== null, phone_valid: phone !== null,
      birthday_date: occurrence?.date ?? null, birthday_year: occurrence?.year ?? null, age_on_birthday: occurrence?.age ?? null,
      contact_status: !occurrence || !contacts ? null : contact ? 'congratulated' as const : 'pending' as const,
      contact_confirmed_at: contact?.confirmed_at ?? null, updated_at: s.updated_at };
  });
  // Unlike the DTO page validator this consumes the whole RPC, possibly over 200 students.
  // Pagination/total must be applied later, after server-side filtering; never truncate here.
  const validated = z.array(aluno).safeParse(dados);
  return validated.success ? validated.data : null;
}

const contagem = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const agregadoGeo = z.object({ ativos: contagem, ausentes: contagem.nullable() }).superRefine((v, ctx) => {
  if (v.ausentes !== null && v.ausentes > v.ativos) ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'invalid_count' });
});
const regiaoGeo = z.object({ regiao: z.string().min(1).max(200), ativos: contagem, ausentes: contagem.nullable() });
const faixaGeo = z.object({ faixa: z.enum(['Até 1 km', '1–2 km', '2–3 km', '3–5 km', 'Acima de 5 km']), ativos: contagem, ausentes: contagem.nullable() });

/** E5 whitelist: region aggregates only. The RPC's nominal lista is never parsed or returned.
 * The RPC contains no unit identity: the future authenticated transport must bind its request.
 * This converter alone is NOT evidence of authorization, unit or source freshness.
 */
export function normalizarRegioesE5(valor: unknown, dias: 7 | 14 | 21 | 30, referencia: string) {
  const indisponivel = () => ({ status: 'unavailable' as const, reason_code: 'source_missing' as const, data: null });
  if (![7, 14, 21, 30].includes(dias) || !dataCalendario(referencia)) return indisponivel();
  const p = z.object({ disponivel: z.literal(true), dias: z.number(), periodo_inicio: dataISO, periodo_fim: dataISO,
    cobertura_inicio: dataISO, ativos: contagem, ausentes: contagem,
    sem_bairro: contagem, sem_cep: contagem, sem_distancia: contagem, unidade_localizada: z.boolean(),
    regioes: z.array(regiaoGeo), faixas: z.array(faixaGeo) }).safeParse(valor);
  if (!p.success) return indisponivel();
  const d = p.data;
  const [ano, mes, dia] = referencia.split('-').map(Number);
  const shifted = (days: number) => {
    const date = new Date(ano, mes - 1, dia + days);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  };
  if (d.dias !== dias || d.periodo_inicio !== shifted(-dias) || d.periodo_fim !== shifted(-1) ||
    d.cobertura_inicio > d.periodo_inicio || d.ausentes > d.ativos ||
    [d.sem_bairro, d.sem_cep, d.sem_distancia].some(n => n > d.ativos) ||
    new Set(d.regioes.map(r => r.regiao)).size !== d.regioes.length || new Set(d.faixas.map(r => r.faixa)).size !== d.faixas.length ||
    [...d.regioes, ...d.faixas].some(r => !agregadoGeo.safeParse(r).success || r.ativos > d.ativos)) return indisponivel();
  const proteger = <T extends { ativos: number; ausentes: number | null }>(r: T) => ({ ...r,
    ausentes: r.ausentes === null || r.ausentes < 3 || r.ativos - r.ausentes < 3 ? null : r.ausentes });
  return { status: 'available' as const, reason_code: null,
    data: { ...d, regioes: d.regioes.map(proteger), faixas: d.faixas.map(proteger) } };
}