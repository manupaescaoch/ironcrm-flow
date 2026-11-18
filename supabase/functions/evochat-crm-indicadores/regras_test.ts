import { resolverPeriodo, PeriodoInvalido } from './periodo.ts';
import { canonicalPhone } from './telefone.ts';
import { classificarMatricula } from './matriculas.ts';
import { calcularIndicadores, origemOficial, type DadosIndicadores } from './indicadores.ts';
import { cruzarItem, type BaseCruzamento, type LeadCrm, type InteracaoCrm } from './cruzamento.ts';
import { UNIDADES } from './unidades.ts';
import { permitir, _resetLimites } from './limites.ts';

const assertEq = (a: unknown, b: unknown, msg = '') => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg} esperado ${JSON.stringify(b)} obtido ${JSON.stringify(a)}`); };
const now = new Date('2026-11-18T23:30:00Z'); // 20:30 em Recife
const M = UNIDADES.madalena, B = UNIDADES.boa_viagem, S = UNIDADES.setubal;

// ---------- período ----------
Deno.test('período: dia, 7 dias, 30 dias e mês atual em Recife', () => {
  const late = new Date('2026-11-19T02:30:00Z'); // ainda 18/11 em Recife
  assertEq(resolverPeriodo({ tipo: 'dia' }, null, late).inicio, '2026-11-18');
  const p7 = resolverPeriodo({ tipo: 'ultimos_7_dias' }, null, now); assertEq([p7.inicio, p7.fim, p7.dias], ['2026-11-12', '2026-11-18', 7]);
  const p30 = resolverPeriodo({ tipo: 'ultimos_30_dias' }, null, now); assertEq([p30.inicio, p30.dias], ['2026-10-20', 30]);
  const pm = resolverPeriodo({ tipo: 'mes_atual' }, null, now); assertEq([pm.inicio, pm.fim], ['2026-11-01', '2026-11-18']);
});
Deno.test('período: corte das 20h limita o fim e a referência', () => {
  const p = resolverPeriodo({ tipo: 'dia', data: '2026-11-18' }, '20:00', now);
  assertEq(p.fim_ts, '2026-11-18T20:00:00-03:00');
  assertEq(p.referencia_ts, '2026-11-18T23:00:00.000Z');
  const sem = resolverPeriodo({ tipo: 'dia', data: '2026-11-18' }, null, now);
  assertEq(sem.fim_ts, '2026-11-19T00:00:00-03:00');
});
Deno.test('período: recusa invertido, inválido e acima de 366 dias', () => {
  for (const r of [{ tipo: 'personalizado', inicio: '2026-11-10', fim: '2026-11-01' }, { tipo: 'personalizado', inicio: '2026-02-30', fim: '2026-03-01' }, { tipo: 'personalizado', inicio: '2025-01-01', fim: '2026-01-02' }] as const) {
    let ok = false; try { resolverPeriodo(r, null, now); } catch (e) { ok = e instanceof PeriodoInvalido; } if (!ok) throw new Error('deveria recusar');
  }
  assertEq(resolverPeriodo({ tipo: 'personalizado', inicio: '2025-01-01', fim: '2026-01-01' }, null, now).dias, 366);
});

// ---------- telefone ----------
Deno.test('telefone: mesma regra do banco (55, 9º dígito, fixo)', () => {
  assertEq(canonicalPhone('+55 (81) 9 9999-8888'), '81999998888');
  assertEq(canonicalPhone('81 9999-8888'), '81999998888');
  assertEq(canonicalPhone('558199998888'), '81999998888');
  assertEq(canonicalPhone('8133334444'), '8133334444');
  assertEq(canonicalPhone(''), null);
});

// ---------- matrículas ----------
const mat = (p = {}) => ({ id: 'm', lead_id: 'l', unidade_id: M, data_fechamento: '2026-11-10', valor_plano: 512, plano_escolhido: 'Anual', ...p });
const exp = (p = {}) => ({ id: 'e', lead_id: 'l', unidade_id: M, data_experimental: '2026-11-05', compareceu: true, cancelado: false, ...p });
Deno.test('matrícula: vinculada só com experimental verificável recente', () => {
  assertEq(classificarMatricula(mat(), [exp()], new Set()).classe, 'com_experimental_verificavel');
  assertEq(classificarMatricula(mat(), [exp({ data_experimental: '2026-11-10' })], new Set()).classe, 'com_experimental_verificavel');
  assertEq(classificarMatricula(mat(), [exp({ compareceu: null })], new Set(['e'])).classe, 'com_experimental_verificavel');
});
Deno.test('matrícula: sem experimental registrada', () => assertEq(classificarMatricula(mat(), [], new Set()).classe, 'sem_experimental_registrada'));
Deno.test('matrícula: experimental antiga, sem presença, outra unidade ou posterior é inconclusiva', () => {
  const casos: [Record<string, unknown>, string][] = [
    [{ data_experimental: '2026-09-01' }, 'experimental_fora_da_janela'],
    [{ compareceu: false }, 'experimental_sem_presenca_confirmada'],
    [{ unidade_id: B }, 'experimental_somente_em_outra_unidade'],
    [{ data_experimental: '2026-11-12' }, 'experimental_posterior_a_matricula'],
    [{ cancelado: true }, 'experimental_cancelada'],
  ];
  for (const [p, motivo] of casos) { const c = classificarMatricula(mat(), [exp(p)], new Set()); assertEq([c.classe, c.motivo], ['vinculo_inconclusivo', motivo], motivo); }
  assertEq(classificarMatricula(mat({ data_fechamento: null }), [exp()], new Set()).motivo, 'matricula_sem_data');
});

// ---------- indicadores ----------
const lead = (id: string, u: string, tel: string | null, p = {}) => ({ id, unidade_id: u, telefone_normalizado: tel, origem: 'INSTAGRAM', ativo: true, is_matriculado: false, created_at: '2026-11-05T15:00:00Z', updated_at: '2026-11-05T15:00:00Z', ...p });
function dados(p: Partial<DadosIndicadores> = {}): DadosIndicadores {
  return {
    periodo: resolverPeriodo({ tipo: 'personalizado', inicio: '2026-11-01', fim: '2026-11-18' }, null, now), agora: now,
    unidadesConhecidas: new Set([M, B, S]), leads: [], agendamentos: [], eventos: [], evidencias: [], matriculas: [],
    experimentaisDosMatriculados: [], presencasConfirmadas: new Set(), followups: [], followupsAtrasados: new Map(), metas: [],
    matriculasSemDataHistorico: new Map(), interacoesSemLead: new Map(), ultimaInteracao: new Map(), coorteInteracoes: [], ...p,
  };
}
Deno.test('indicadores: indisponível vem null com motivo, nunca zero', () => {
  const r = calcularIndicadores(dados(), [M]);
  assertEq(r.fluxo_periodo.ticket_medio.valor, null); assertEq((r.fluxo_periodo.ticket_medio as any).motivo, 'sem_matriculas_no_periodo');
  assertEq(r.fluxo_periodo.experimentais.faltas_confirmadas, { valor: null, motivo: 'controle_de_presenca_sem_registros_no_periodo' });
  assertEq(r.fotografia_atual.alunos_ativos.oficial.valor, null);
  assertEq(r.qualidade.cobertura_telefone_normalizado.valor, null);
  assertEq(r.conversao_coorte.taxa_matricula, { valor: null, motivo: 'sem_leads_maduros' });
});
Deno.test('indicadores: falso "não compareceu" sem evidência não vira falta', () => {
  const ev = { id: 'i1', lead_id: 'l1', unidade_id: S, agendou_experimental: true, data_experimental: '2026-11-03', hora_experimental: '09:00', compareceu: false, cancelado: false, reagendou: false, leads: null };
  const r = calcularIndicadores(dados({ eventos: [ev], evidencias: [{ id: 'p', interacao_id: 'outra', lead_id: 'x', unidade_id: S, data_aula: '2026-11-03', hora_aula: '10:00', status: 'respondido', resultado: 'compareceu', respondido_em: 'x' }] }), [S]);
  assertEq(r.fluxo_periodo.experimentais.faltas_confirmadas, { valor: 0 });
  assertEq(r.fluxo_periodo.experimentais.marcacoes_de_falta_sem_evidencia, 1);
  assertEq(r.fluxo_periodo.experimentais.revisao_necessaria, 1);
});
Deno.test('indicadores: ticket médio ignora matrícula sem valor e informa cobertura', () => {
  const r = calcularIndicadores(dados({ matriculas: [mat({ id: 'm1', valor_plano: 512 }), mat({ id: 'm2', valor_plano: 0 }), mat({ id: 'm3', valor_plano: 566.1 })] }), [M]);
  assertEq(r.fluxo_periodo.ticket_medio.valor, 539.05); assertEq(r.fluxo_periodo.ticket_medio.matriculas_sem_valor, 1);
  assertEq(r.qualidade.cobertura_valor_plano.valor, 66.67);
});
Deno.test('indicadores: duplicidade na unidade e telefone em mais de uma unidade', () => {
  const leads = [lead('a', M, '81999990001'), lead('b', M, '81999990001', { ativo: false }), lead('c', B, '81999990001'), lead('d', S, '81999990002'), lead('e', M, null)];
  const m = calcularIndicadores(dados({ leads }), [M]).qualidade;
  assertEq(m.duplicidades_telefone_na_unidade, { telefones: 1, leads_envolvidos: 2, telefones_com_mais_de_um_ativo: 0 });
  assertEq(m.telefones_em_mais_de_uma_unidade, 1);
  assertEq(m.cobertura_telefone_normalizado.valor, 66.67);
  assertEq(calcularIndicadores(dados({ leads }), [S]).qualidade.telefones_em_mais_de_uma_unidade, 0);
  assertEq(calcularIndicadores(dados({ leads }), [M, B, S]).qualidade.telefones_em_mais_de_uma_unidade, 1);
});
Deno.test('indicadores: rede soma as três unidades, incluindo Setúbal', () => {
  const leads = [lead('a', M, '1'), lead('b', B, '2'), lead('c', S, '3'), lead('d', S, '4')];
  const metas = [{ unidade_id: M, alunos_ativos_manual: 300, updated_at: 'x' }, { unidade_id: B, alunos_ativos_manual: 200, updated_at: 'x' }, { unidade_id: S, alunos_ativos_manual: 212, updated_at: 'x' }];
  const r = calcularIndicadores(dados({ leads, metas }), [M, B, S]);
  assertEq(r.fluxo_periodo.captacao.leads_cadastrados, 4);
  assertEq(r.fotografia_atual.alunos_ativos.oficial.valor, 712);
  const sem = calcularIndicadores(dados({ leads, metas: metas.slice(0, 2) }), [M, B, S]);
  assertEq(sem.fotografia_atual.alunos_ativos.oficial.valor, null);
});
Deno.test('indicadores: origem normalizada na lista oficial', () => {
  assertEq(origemOficial('whatsapp'), 'WHATSAPP'); assertEq(origemOficial('Trafego Pago'), 'TRÁFEGO PAGO');
  assertEq(origemOficial(null), 'NÃO INFORMADO'); assertEq(origemOficial('GOOGLE'), 'OUTRAS (FORA DA LISTA OFICIAL)');
});
Deno.test('indicadores: corte das 20h exclui cadastro posterior no último dia', () => {
  const p = resolverPeriodo({ tipo: 'dia', data: '2026-11-18' }, '20:00', now);
  const leads = [lead('a', M, '1', { created_at: '2026-11-18T22:59:00Z' }), lead('b', M, '2', { created_at: '2026-11-18T23:01:00Z' })];
  assertEq(calcularIndicadores(dados({ periodo: p, leads }), [M]).fluxo_periodo.captacao.leads_cadastrados, 1);
});

// ---------- cruzamento ----------
const L = (id: string, u: string, tel: string | null, p: Partial<LeadCrm> = {}): LeadCrm => ({ id, unidade_id: u, telefone_normalizado: tel, ativo: true, created_at: '2026-11-01T12:00:00Z', origem: 'WHATSAPP', status_funil: 'aula_agendada', motivo_perda: null, data_perda: null, is_matriculado: false, data_aula_experimental: null, ...p });
function base(leads: LeadCrm[], ints: InteracaoCrm[] = []): BaseCruzamento {
  const porTel = new Map<string, LeadCrm[]>(); for (const l of leads) if (l.telefone_normalizado) porTel.set(l.telefone_normalizado, [...(porTel.get(l.telefone_normalizado) ?? []), l]);
  const porLead = new Map<string, InteracaoCrm[]>(); for (const i of ints) porLead.set(i.lead_id!, [...(porLead.get(i.lead_id!) ?? []), i]);
  return { leadsPorId: new Map(leads.map((l) => [l.id, l])), leadsPorTelefone: porTel, interacoesPorLead: porLead, evidenciasPorLead: new Map(), followupsPorLead: new Map() };
}
const ID1 = '11111111-1111-1111-1111-111111111111', ID2 = '22222222-2222-2222-2222-222222222222', ID3 = '33333333-3333-3333-3333-333333333333';
Deno.test('cruzamento: confirmado por ID e conflitos ficam pendentes', () => {
  const b = base([L(ID1, M, '81999990001')]);
  const ok = cruzarItem({ evochat_lead_id: 'chat-1', crm_lead_id: ID1, telefone: '81 99999-0001', unidade: 'madalena' }, 0, b, now);
  assertEq([ok.status, ok.pendente_validacao, ok.crm_lead_id_confirmado, ok.evochat_lead_id], ['confirmado_por_id', false, ID1, 'chat-1']);
  assertEq(cruzarItem({ crm_lead_id: ID1, telefone: '81999990009' }, 0, b, now).status, 'conflito_id_telefone');
  const u = cruzarItem({ crm_lead_id: ID1, unidade: 'setubal' }, 0, b, now); assertEq([u.status, u.pendente_validacao, u.crm_lead_id_confirmado], ['conflito_id_unidade', true, null]);
  assertEq(cruzarItem({ crm_lead_id: ID1, telefone: '81999990009', unidade: 'setubal' }, 0, b, now).status, 'conflito_id_telefone_unidade');
  assertEq(cruzarItem({ crm_lead_id: ID2 }, 0, b, now).status, 'id_crm_nao_encontrado');
  assertEq(cruzarItem({ crm_lead_id: ID2, telefone: '81999990001' }, 0, b, now).status, 'id_crm_nao_encontrado_telefone_encontrado');
});
Deno.test('cruzamento: telefone múltiplo devolve todos e só sugere, sem confirmar', () => {
  const b = base([L(ID1, M, '81999990001', { created_at: '2026-10-01T00:00:00Z' }), L(ID2, M, '81999990001', { ativo: false, created_at: '2026-11-10T00:00:00Z' }), L(ID3, B, '81999990001')]);
  const r = cruzarItem({ telefone: '81999990001', unidade: 'madalena' }, 0, b, now);
  assertEq([r.status, r.pendente_validacao, r.crm_lead_id_confirmado, r.sugestao_crm_lead_id, r.candidatos.length], ['telefone_multiplo', true, null, ID1, 3]);
  const semUnidade = cruzarItem({ telefone: '81999990001' }, 0, b, now); assertEq(semUnidade.status, 'telefone_multiplo');
});
Deno.test('cruzamento: único, outra unidade, sem correspondência e dados insuficientes', () => {
  const b = base([L(ID1, M, '81999990001'), L(ID3, B, '81999990001')]);
  const u = cruzarItem({ telefone: '81999990001', unidade: 'madalena' }, 0, b, now);
  assertEq([u.status, u.crm_lead_id_confirmado, u.avisos], ['telefone_unico', ID1, ['telefone_tambem_em_outra_unidade']]);
  assertEq(cruzarItem({ telefone: '81999990001', unidade: 'setubal' }, 0, b, now).status, 'outra_unidade');
  assertEq(cruzarItem({ telefone: '81900000000' }, 0, b, now).status, 'sem_correspondencia');
  assertEq(cruzarItem({ evochat_lead_id: 'x' }, 0, b, now).status, 'dados_insuficientes');
});
Deno.test('cruzamento: histórico sem dados pessoais e com matrícula classificada', () => {
  const ints: InteracaoCrm[] = [
    { id: 'e1', lead_id: ID1, unidade_id: M, agendou_experimental: true, data_experimental: '2026-11-05', hora_experimental: '09:00:00', compareceu: true, cancelado: false, reagendou: false, created_at: '2026-11-01T13:00:00Z', fechou_matricula: false, data_fechamento: null, valor_plano: null, plano_escolhido: null, data_reagendamento: null },
    { id: 'm1', lead_id: ID1, unidade_id: M, agendou_experimental: false, data_experimental: null, hora_experimental: null, compareceu: null, cancelado: false, reagendou: false, created_at: '2026-11-06T13:00:00Z', fechou_matricula: true, data_fechamento: '2026-11-06', valor_plano: 0, plano_escolhido: 'Anual', data_reagendamento: null },
  ];
  const r = cruzarItem({ crm_lead_id: ID1 }, 0, base([L(ID1, M, '81999990001', { data_aula_experimental: '2026-11-05T12:00:00Z', motivo_perda: 'Preço: muito caro, ligar 8199' })], ints), now);
  const h = (r.candidatos[0] as any).historico;
  const txt = JSON.stringify(r);
  if (txt.includes('81999990001') || txt.includes('8199')) throw new Error('telefone ou texto livre vazou');
  assertEq(h.experimentais[0].comparecimento_confirmado, true);
  assertEq([h.matriculas[0].classificacao, h.matriculas[0].experimental_vinculada_id, h.matriculas[0].valor_plano], ['com_experimental_verificavel', 'e1', null]);
  assertEq(h.motivo_perda, 'Preço');
});

// ---------- limite ----------
Deno.test('limite: bloqueia acima de 30 por minuto e libera depois', () => {
  _resetLimites();
  for (let i = 0; i < 30; i++) assertEq(permitir('k', 1000).ok, true);
  assertEq(permitir('k', 1000).ok, false);
  assertEq(permitir('k', 62_000).ok, true);
});

Deno.test('presença: data do lead à meia-noite UTC não gera divergência falsa', () => {
  const ev = { id: 'i1', lead_id: 'l1', unidade_id: S, agendou_experimental: true, data_experimental: '2026-11-03', hora_experimental: '09:00', compareceu: true, cancelado: false, reagendou: false, leads: { data_aula_experimental: '2026-11-03T00:00:00+00:00' } };
  const r = calcularIndicadores(dados({ eventos: [ev] }), [S]);
  assertEq([r.fluxo_periodo.experimentais.comparecimentos_confirmados, r.fluxo_periodo.experimentais.revisao_necessaria], [1, 0]);
  const outra = { ...ev, leads: { data_aula_experimental: '2026-11-10T00:00:00+00:00' } };
  assertEq(calcularIndicadores(dados({ eventos: [outra] }), [S]).fluxo_periodo.experimentais.revisao_necessaria, 1);
});
Deno.test('qualidade: rede soma duplicidades de cada unidade, sem juntar unidades', () => {
  const leads = [lead('a', M, '1'), lead('b', B, '1'), lead('c', S, '2'), lead('d', S, '2')];
  const q = calcularIndicadores(dados({ leads }), [M, B, S]).qualidade;
  assertEq(q.duplicidades_telefone_na_unidade.telefones, 1);
  assertEq(q.telefones_em_mais_de_uma_unidade, 1);
});
