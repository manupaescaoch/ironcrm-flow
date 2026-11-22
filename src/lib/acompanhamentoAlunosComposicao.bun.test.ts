import { describe, expect, test } from 'bun:test';
import { comporE1E3, tratarE4, type EntradaComposicao } from './acompanhamentoAlunosComposicao';

// New tests only. These source-shaped fixtures do not prove OAuth, RLS or live OS data.
const U = '11111111-1111-4111-8111-111111111111';
const V = '22222222-2222-4222-8222-222222222222';
const REF = '2026-11-22';
const STAMP = '2026-11-22T05:00:00Z';
const snapshot = (): EntradaComposicao => ({ unidadeOS: U, referencia: REF, referenciaAntes: STAMP, referenciaDepois: STAMP,
  conexao: { unit_id: U, last_sync_at: STAMP, last_status: 'ok', blocked: false, enabled: false },
  ativos: { completa: true, registros: [{ unit_id: U, id_member: '9007199254740993', nome: 'SINTÉTICO', inicio: '2026-01-01', updated_at: STAMP }] },
  contratos: { completa: true, registros: [{ unit_id: U, id_member: '9007199254740993', id_member_membership: '101', nome: 'SINTÉTICO', plano: 'PLANO', inicio: '2026-01-01', fim: REF, status: 1, updated_at: STAMP }] },
  entradas: { completa: true, periodo: { start: '2026-10-01', end: REF }, registros: [{ unit_id: U, id_member: '9007199254740993', entry_key: 'e1', data: '2026-11-08T02:30:00Z', source_date: '2026-11-08T02:30:00' }] },
  logs: { completa: true, registros: ['ativos_oficiais', 'contratos', 'acessos'].map((recurso, i) => ({ unit_id: U, id: String(i + 1), recurso, status: 'ok', iniciado_em: STAMP, finalizado_em: STAMP })) },
  tecnico: { unidades: [{ unit_id: U, updated_at: STAMP, workouts: { status: 'ok', pages: 1, records: [{ unit_id: U, id_member: '9007199254740993', id: '901', expires: '2026-11-21', trainer: null }] }, assessments: { status: 'ok', pages: 0, records: [] } }] } });
function composed(s = snapshot()) {
  const r = comporE1E3(s);
  if (!r.data) throw Error('Fixture was not composed');
  return r.data;
}

describe('nova composição E1/E3 sem transporte', () => {
  test('cruza IDs decimais sem arredondar, com várias matrículas independentes', () => {
    const s = snapshot();
    s.contratos.registros.push({ ...s.contratos.registros[0], id_member_membership: '102' });
    const d = composed(s);
    expect(d.alunos.data[0].student_uid).toBe(`${U}:9007199254740993`);
    expect(d.alunos.data[0].membership_uids).toEqual([`${U}:101`, `${U}:102`]);
    expect(d.renovacoes.total).toBe(2);
  });
  test('faixas de renovação são exclusivas 0–7,8–15,16–30', () => {
    const s = snapshot();
    s.contratos.registros = ['2026-11-22', '2026-11-29', '2026-11-30', '2026-12-07', '2026-12-08', '2026-12-22'].map((fim, i) => ({ ...s.contratos.registros[0], fim, id_member_membership: String(i + 1) }));
    expect(composed(s).faixasRenovacao.map(b => b.total)).toEqual([2, 2, 2]);
  });
  test('contrato não iniciado e status 4/5 não se tornam vigentes', () => {
    const s = snapshot();
    s.contratos.registros = [
      { ...s.contratos.registros[0], inicio: '2026-11-23' },
      { ...s.contratos.registros[0], id_member_membership: '102', status: 4 },
      { ...s.contratos.registros[0], id_member_membership: '103', status: 5 },
    ];
    expect(composed(s).renovacoes.total).toBe(0);
  });
  test('status 3 e ausência global de treino continuam indisponíveis', () => {
    const d = composed();
    expect(d.contratosVencidos.total).toBeNull();
    expect(d.semTreinoGlobal.status).toBe('unavailable');
  });
  test('treino antigo vencido não oculta a prescrição mais recente válida', () => {
    const s = snapshot();
    if (!s.tecnico) throw Error('missing fixture');
    s.tecnico.unidades[0].workouts = { status: 'ok', pages: 1, records: [
      { unit_id: U, id_member: '9007199254740993', id: '901', expires: '2026-11-20', trainer: null },
      { unit_id: U, id_member: '9007199254740993', id: '902', expires: '2026-12-01', trainer: 'PROFESSOR SINTÉTICO' },
    ] };
    const d = composed(s);
    expect(d.treinos.data[0].technical_uid).toBe(`${U}:workout:902`);
    expect(d.vencidos.total).toBe(0);
  });
  test('validade nula não vira vencimento e aluno fora da base não vira ação', () => {
    const s = snapshot();
    if (!s.tecnico) throw Error('missing fixture');
    s.tecnico.unidades[0].workouts = { status: 'ok', records: [
      { unit_id: U, id_member: '9007199254740993', id: '901', expires: null, trainer: null },
      { unit_id: U, id_member: '2', id: '902', expires: '2026-11-20', trainer: null },
    ] };
    expect(composed(s).treinos.total).toBe(0);
  });
  test('Central e aba técnica preservam a mesma identidade de ação', () => {
    const d = composed();
    expect(d.central.data.find(r => r.kind === 'workout')?.action_uid).toBe(d.treinos.data[0].action_uid);
    expect(d.central.data.find(r => r.kind === 'renewal')?.action_uid).toBe(d.renovacoes.data[0].action_uid);
  });
  test('nome de professor não gera ID nem quantidade de professores comprovada', () => {
    const d = composed();
    expect(d.professores.data[0].teacher_uid).toBeNull();
    expect(d.professores.data[0].teacher_label).toBe('Sem professor informado');
    expect(d.professores.total).toBeNull();
  });
  test('horário original sem fuso preserva o dia Recife da presença física', () => {
    expect(composed().frequencia.data[0].days).toBe(14);
    expect(composed().faixasAusencia.map(b => b.total)).toEqual([0, 1, 0, 0]);
  });
  test('sem entrada observada não inventa ausência vitalícia ou dias', () => {
    const s = snapshot(); s.entradas.registros = [];
    const d = composed(s);
    expect(d.frequencia.total).toBe(0);
    expect(d.presencaDesconhecida.data[0].days).toBeNull();
    expect(d.presencaDesconhecida.total).toBe(1);
  });
  test('janela consultada curta não comprova ausência de 30 dias', () => {
    const s = snapshot(); s.entradas.periodo.start = '2026-11-21';
    expect(composed(s).frequencia.status).toBe('unavailable');
  });
  test('foto alterada durante paginação invalida toda composição', () => {
    const s = snapshot(); s.referenciaDepois = '2026-11-22T05:01:00Z';
    expect(comporE1E3(s)).toEqual({ status: 'unavailable', reason_code: 'incomplete_source', data: null });
  });
  test('coleção incompleta ou último log em falha não confirma totais', () => {
    const s = snapshot(); s.contratos.completa = false;
    expect(composed(s).renovacoes.total).toBeNull();
    s.contratos.completa = true;
    s.logs.registros.push({ ...s.logs.registros[1], id: '99', status: 'erro', iniciado_em: '2026-11-22T06:00:00Z' });
    expect(composed(s).renovacoes.total).toBeNull();
  });
  test('recurso técnico sem foto de hoje fica indisponível, sem total Central falso', () => {
    const s = snapshot(); if (!s.tecnico) throw Error('missing fixture');
    s.tecnico.unidades[0].updated_at = '2026-11-21T05:00:00Z';
    const d = composed(s);
    expect(d.treinos.status).toBe('unavailable');
    expect(d.central.status).toBe('partial');
    expect(d.central.total).toBeNull();
  });
  test('unidade divergente em qualquer fonte impede composição', () => {
    const s = snapshot(); s.ativos.registros[0].unit_id = V;
    expect(comporE1E3(s).reason_code).toBe('invalid_identity');
  });
  test('entrada repetida tem uma contagem; conflito na mesma chave bloqueia', () => {
    const s = snapshot(); s.entradas.registros.push({ ...s.entradas.registros[0] });
    expect(composed(s).operacao.four.data.reduce((n, r) => n + r.total, 0)).toBe(1);
    s.entradas.registros[1].id_member = '2';
    expect(comporE1E3(s).reason_code).toBe('invalid_identity');
  });
  test('operação usa semanas fechadas domingo–sábado e não inventa mês sem cobertura', () => {
    const d = composed();
    expect(d.operacao.last.period).toEqual({ start: '2026-11-15', end: '2026-11-21' });
    expect(d.operacao.four.period).toEqual({ start: '2026-10-25', end: '2026-11-21' });
    expect(d.operacao.month.total).toBeNull();
    expect(d.reservas.total).toBeNull();
  });
  test('média horária usa número de dias comprovados e total parcial não vira completo', () => {
    const d = composed();
    const r = d.operacao.four.data[0];
    expect(r.occurrences).toBe(4);
    expect(r.average).toBe(0.25);
    expect(d.operacao.four.total).toBe(1);
  });
  test('campos financeiros e raw são descartados pela composição', () => {
    const s = snapshot();
    const dirty = { ...s, ativos: { ...s.ativos, registros: [{ ...s.ativos.registros[0], cpf: 'NÃO RETORNAR', raw: {} }] } };
    const r = comporE1E3(dirty);
    expect(JSON.stringify(r)).not.toContain('NÃO RETORNAR');
    expect(r.data?.alunos.data[0]).not.toHaveProperty('raw');
  });
});

const comparison = () => ({ rows: [{ unitId: U, key: 'rótulo sem autoridade', period: { inicio: '2026-11-01', fim: REF },
  crm: { leads: 10, followups: 4, followupsAt: STAMP, ticket: 999, ticketSum: 9999 },
  chat: { responseMean: 30, responseMedian: 20, responseP90: 60, responseSample: 10, queue: 2 },
  forms: { nps: { geral: { respostas: 99, nps: 90 }, por_unidade: [{ unidade: 'UNIDADE AUTORIZADA', respostas: 5, nps: 40, promotores: 3, neutros: 1, detratores: 1, comentarios: ['NÃO RETORNAR'], distribuicoes: {} }] },
    cancelamentos: { por_unidade: [{ unidade: 'UNIDADE AUTORIZADA', respostas: 2, distribuicoes: {} }] } }, stamps: { crm: STAMP, chat: STAMP, forms: STAMP } }] });
const period = { start: '2026-11-01', end: REF };
describe('novo tratamento E4 agregado sem transporte', () => {
  test('somente unidade/período exatos entram, preservando amostra e denominadores', () => {
    const r = tratarE4(comparison(), U, period, 'UNIDADE AUTORIZADA');
    expect(r?.forms.nps?.respostas).toBe(5);
    expect(r?.forms.nps?.promotores).toBe(3);
    expect(r?.chat?.responseSample).toBe(10);
    expect(r?.crm?.followupsAt).toBe(STAMP);
  });
  test('geral/rede nunca substitui bloco da unidade sem vínculo confirmado', () => {
    expect(tratarE4(comparison(), U, period)?.forms.nps).toBeNull();
    expect(tratarE4(comparison(), U, period, 'OUTRA UNIDADE')?.forms.nps).toBeNull();
  });
  test('duplicação de unidade, resposta de outra unidade ou período são recusados', () => {
    const s = comparison(); s.rows.push(s.rows[0]);
    expect(tratarE4(s, U, period)).toBeNull();
    expect(tratarE4(comparison(), V, period)).toBeNull();
    expect(tratarE4(comparison(), U, { ...period, end: '2026-11-21' })).toBeNull();
  });
  test('bloco duplicado da mesma unidade não é escolhido arbitrariamente', () => {
    const s = comparison(); s.rows[0].forms.nps.por_unidade.push(s.rows[0].forms.nps.por_unidade[0]);
    expect(tratarE4(s, U, period, 'UNIDADE AUTORIZADA')?.forms.nps).toBeNull();
  });
  test('nenhuma resposta individual, comentário, fila nominal ou dado financeiro é repassado', () => {
    const r = tratarE4(comparison(), U, period, 'UNIDADE AUTORIZADA');
    expect(r?.crm).not.toHaveProperty('ticket');
    expect(r?.crm).not.toHaveProperty('ticketSum');
    expect(JSON.stringify(r)).not.toContain('NÃO RETORNAR');
    expect(r?.individual_responses).toBeNull();
    expect(r?.individual_queue).toBeNull();
  });
  test('NPS, média e percentil são preservados, não somados nem recalculados', () => {
    const r = tratarE4(comparison(), U, period, 'UNIDADE AUTORIZADA');
    expect(r?.forms.nps?.nps).toBe(40);
    expect(r?.chat?.responseMean).toBe(30);
    expect(r?.chat?.responseP90).toBe(60);
  });
  test('fonte sem data não vira indicador disponível', () => {
    const s = comparison();
    expect(tratarE4({ rows: [{ ...s.rows[0], stamps: { crm: null, chat: null, forms: null } }] }, U, period, 'UNIDADE AUTORIZADA')).toMatchObject({ crm: null, chat: null, forms: { nps: null, cancelamentos: null } });
  });
});