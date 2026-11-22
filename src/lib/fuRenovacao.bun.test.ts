import { describe, expect, test } from 'bun:test';
import { ETAPAS_RENOVACAO, RENOVACAO_DISPAROS_REAIS, RENOVACAO_D1_REAL, UNIDADES_RENOVACAO, planejarRenovacao, chaveRenovacao, dataAvisoRenovacao, type ContratoRenovacao, type ContextoRenovacao, type RegistroRenovacao, type EtapaRenovacao } from '../../supabase/functions/_shared/fuRenovacao';

const unidade = UNIDADES_RENOVACAO[0];
const contrato = (p: Partial<ContratoRenovacao> = {}): ContratoRenovacao => ({ unidadeId: unidade, contratoId: 'contrato-sintetico', alunoId: 'aluno-sintetico', identidadeComprovada: true, vencimento: '2026-12-23', vencimentoComprovado: true, cobertura: 'completa', referencia: '2026-11-23', renovado: false, situacao: 'vigente', vencidoSemRenovacaoComprovadoEm: null, ...p });
const contexto = (p: Partial<ContextoRenovacao> = {}): ContextoRenovacao => ({ unidadeId: unidade, agora: new Date('2026-11-23T11:00:00Z'), ativadoEm: '2026-11-23', grupos: { comercial: 1, coordenadores: 1, gerencia: 1 }, autorizado: true, d1ComprovacaoDisponivel: false, ...p });
const registro = (p: Partial<RegistroRenovacao> = {}): RegistroRenovacao => ({ chave: chaveRenovacao(unidade, 'contrato-sintetico', 'D-30'), unidadeId: unidade, contratoId: 'contrato-sintetico', etapa: 'D-30', data: '2026-11-23', vencimento: '2026-12-23', status: 'pendente', aviso: 'nao_enviado', ...p });
const decisao = (etapa: EtapaRenovacao, c = contrato(), ctx = contexto(), r: RegistroRenovacao[] = []) => {
  const d = planejarRenovacao(c, ctx, r).find(x => x.etapa === etapa);
  if (!d) throw new Error('etapa_ausente'); return d;
};

describe('FU renovação — preparação sem rede', () => {
  test('disparos reais e D+1 operacional permanecem desligados', () => {
    expect(RENOVACAO_DISPAROS_REAIS).toBe(false); expect(RENOVACAO_D1_REAL).toBe(false);
    expect(planejarRenovacao(contrato(), contexto({ ativadoEm: null })).every(x => x.acao === 'nenhuma')).toBe(true);
  });
  for (const [etapa, dias, responsavel, grupo, vencimento, d1] of [
    ['D-30', -30, 'Coordenador técnico', 'coordenadores', '2026-12-23', false],
    ['D-15', -15, 'Recepção', 'comercial', '2026-12-08', false],
    ['D-7', -7, 'Recepção', 'comercial', '2026-11-30', false],
    ['D-3', -3, 'Gerente', 'gerencia', '2026-11-26', false],
    ['D-1', -1, 'Recepção', 'comercial', '2026-11-24', false],
    ['D+1', 1, 'Gerente', 'gerencia', '2026-11-22', true],
  ] as const) test(`${etapa}: data oficial e responsável exatos, somente simulação`, () => {
    const e = ETAPAS_RENOVACAO.find(x => x.id === etapa);
    expect(e?.dias).toBe(dias); expect(e?.responsavel).toBe(responsavel); expect(e?.grupo).toBe(grupo);
    const d = decisao(etapa, contrato({ vencimento, situacao: d1 ? 'vencido' : 'vigente', vencidoSemRenovacaoComprovadoEm: d1 ? '2026-11-23' : null }), contexto({ d1ComprovacaoDisponivel: d1 }));
    expect(d.dataOficial).toBe('2026-11-23'); expect(d.status).toBe('elegivel_simulacao'); expect(d.acao).toBe('criar');
  });
  for (const id of UNIDADES_RENOVACAO) test(`unidade ${UNIDADES_RENOVACAO.indexOf(id) + 1}: mesma régua, chave isolada`, () => {
    const d = decisao('D-30', contrato({ unidadeId: id }), contexto({ unidadeId: id }));
    expect(d.status).toBe('elegivel_simulacao'); expect(d.chave).toBe(chaveRenovacao(id, 'contrato-sintetico', 'D-30'));
  });
  test('contratos distintos do mesmo aluno não se confundem', () => {
    expect(decisao('D-30').chave).not.toBe(decisao('D-30', contrato({ contratoId: 'outro-contrato' })).chave);
  });
  test('contrato precisa de identidade confiável', () => {
    for (const p of [{ contratoId: null }, { alunoId: null }, { identidadeComprovada: false }]) expect(decisao('D-30', contrato(p)).motivo).toBe('sem_identidade_contrato');
  });
  test('cobertura parcial, antiga ou vencimento não comprovado bloqueiam', () => {
    for (const p of [{ cobertura: 'parcial' as const }, { referencia: '2026-11-22' }, { vencimentoComprovado: false }, { vencimento: '2026-02-30' }]) expect(decisao('D-30', contrato(p)).motivo).toBe('sem_cobertura_atualizada');
  });
  test('ausência de registro nunca significa ausência de renovação', () => {
    expect(decisao('D-30', contrato({ renovado: null })).motivo).toBe('renovacao_nao_comprovada');
  });
  test('renovação confirmada suspende pendente e preserva tarefa concluída', () => {
    expect(decisao('D-30', contrato({ renovado: true }), contexto(), [registro()]).acao).toBe('suspender');
    const r = registro({ status: 'concluida' }); const antes = JSON.stringify(r);
    expect(decisao('D-30', contrato({ renovado: true }), contexto(), [r]).status).toBe('preservada'); expect(JSON.stringify(r)).toBe(antes);
  });
  test('cancelamento suspende pendente e nunca gera contato', () => {
    expect(decisao('D-30', contrato({ situacao: 'cancelado' }), contexto(), [registro()]).acao).toBe('suspender');
  });
  test('etapa anterior à ativação não é recuperada mesmo deslocada para segunda', () => {
    expect(decisao('D-30', contrato({ vencimento: '2026-12-22' })).status).toBe('sem_retroativo');
  });
  test('execução atrasada não cria tarefa retroativa', () => {
    expect(decisao('D-30', contrato({ referencia: '2026-11-24' }), contexto({ agora: new Date('2026-11-24T11:00:00Z') })).status).toBe('sem_retroativo');
  });
  test('fins de semana e feriados passam ao próximo dia útil, data oficial intacta', () => {
    expect(dataAvisoRenovacao('2026-11-22', 0)).toBe('2026-11-23');
    expect(dataAvisoRenovacao('2026-12-08', 0)).toBe('2026-12-09');
  });
  test('horário Recife bloqueia geração fora de 08h–18h', () => {
    for (const t of ['2026-11-23T10:59:00Z', '2026-11-23T21:00:00Z']) expect(decisao('D-30', contrato(), contexto({ agora: new Date(t) })).motivo).toBe('aguardando_janela_util');
  });
  test('grupo ausente ou ambíguo não admite fallback', () => {
    for (const n of [0, 2]) expect(decisao('D-30', contrato(), contexto({ grupos: { coordenadores: n, comercial: 1 } })).motivo).toBe('grupo_ausente_ou_ambiguo');
  });
  test('unidade divergente, não oficial ou permissão ausente bloqueiam', () => {
    expect(decisao('D-30', contrato(), contexto({ unidadeId: UNIDADES_RENOVACAO[1] })).motivo).toBe('unidade_ou_permissao');
    expect(decisao('D-30', contrato(), contexto({ autorizado: false })).motivo).toBe('unidade_ou_permissao');
    expect(decisao('D-30', contrato({ unidadeId: 'nao-oficial' }), contexto({ unidadeId: 'nao-oficial' })).motivo).toBe('unidade_ou_permissao');
  });
  test('tarefa existente não duplica e duplicidade prévia bloqueia', () => {
    expect(decisao('D-30', contrato(), contexto(), [registro()]).acao).toBe('nenhuma');
    expect(decisao('D-30', contrato(), contexto(), [registro(), registro()]).motivo).toBe('identidade_duplicada');
  });
  test('confirmação de contato não conclui acompanhamento nem recria etapa', () => {
    const r = registro({ status: 'contato_confirmado' });
    expect(decisao('D-30', contrato(), contexto(), [r]).status).toBe('preservada'); expect(r.status).toBe('contato_confirmado');
  });
  test('entrega realizada ou incerta nunca é reenviada', () => {
    for (const aviso of ['enviado', 'incerto'] as const) expect(decisao('D-30', contrato(), contexto(), [registro({ aviso })]).status).toBe('preservada');
  });
  test('vencimento alterado recalcula só tarefa pendente futura com prova', () => {
    const c = contrato({ vencimento: '2026-12-25' }), r = registro({ data: '2026-11-24' });
    const d = decisao('D-30', c, contexto(), [r]); expect(d.acao).toBe('recalcular'); expect(d.data).toBe('2026-11-25'); expect(r.data).toBe('2026-11-24');
    expect(decisao('D-30', { ...c, vencimentoComprovado: false }, contexto(), [r]).acao).toBe('nenhuma');
    expect(decisao('D-30', c, contexto(), [registro()]).motivo).toBe('alteracao_nao_futura');
  });
  test('D+1 precisa de cobertura explícita de vencido não renovado no dia', () => {
    const c = contrato({ vencimento: '2026-11-22', situacao: 'vencido' });
    expect(decisao('D+1', c).motivo).toBe('d1_sem_comprovacao_os');
    expect(decisao('D+1', c, contexto({ d1ComprovacaoDisponivel: true })).motivo).toBe('d1_sem_comprovacao_os');
    expect(decisao('D+1', { ...c, vencidoSemRenovacaoComprovadoEm: '2026-11-22' }, contexto({ d1ComprovacaoDisponivel: true })).motivo).toBe('d1_sem_comprovacao_os');
  });
  test('D+1 bloqueia contrato vigente; etapa pré-vencimento bloqueia vencido', () => {
    expect(decisao('D+1', contrato(), contexto({ d1ComprovacaoDisponivel: true })).motivo).toBe('d1_sem_comprovacao_os');
    expect(decisao('D-1', contrato({ vencimento: '2026-11-22', situacao: 'vencido' })).motivo).toBe('contrato_nao_vigente');
  });
});