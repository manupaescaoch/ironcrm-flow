import { describe, expect, it } from 'bun:test';
import { competenciaRecife, mensalidadesPagas, montarCentral, SETUBAL_INDICACOES, type FinanceiroVerificado, type RegistroCentral } from './clubeIndicacoesCentral';
const agora = Date.parse('2026-12-07T11:00:00Z');
const pago = (id: string, mes: string): FinanceiroVerificado['pagamentos'][number] => ({ id, competenciaMensalidade: mes, valor: 200, confirmado: true, estornado: false, natureza: 'mensalidade_integral' });
const fonte = (abcId = '2'): FinanceiroVerificado => ({ unidadeId: SETUBAL_INDICACOES, abcId, contratoId: 'contrato-teste', competencia: '2026-12', sincronizadoEm: '2026-12-07T10:00:00Z', situacao: 'ativo', mensalidade: 200, historicoCompleto: true, pagamentos: [pago('p1', '2026-10'), pago('p2', '2026-11')] });
const registro: RegistroCentral = { id: 'r', interacao_id: 'h', indicado_abc_id: 2, indicador_abc_id: 1, indicado_nome: 'INDICADO', indicador_nome: 'INDICADOR', status: 'confirmada', registrado_em: '2026-10-01T12:00:00Z' };
describe('Central Fase 5: evidência, não estimativa', () => {
  it('competência obedece Recife na virada do mês', () => expect(competenciaRecife(new Date('2027-01-01T01:00:00Z'))).toBe('2026-12'));
  it('nome semelhante nunca confirma vínculo ou produz valores', () => {
    const r = montarCentral([{ id: 'h', quem_indicou: 'INDICADOR', indicado_nome: 'INDICADO', indicador_lead_id: null }], [], [{ id: '1', nome: 'INDICADOR', status: 'Active' }, { id: '2', nome: 'INDICADO', status: 'Active' }], '2026-12', [fonte(), fonte('1')], agora);
    expect(r.pendentes).toBe(1); expect(r.elegiveis).toBe(0); expect(r.grupos[0].mensalidade).toBeNull(); expect(r.linhas[0].confirmado).toBe(false);
  });
  it('histórico incompleto impede contar pagamentos', () => expect(mensalidadesPagas({ ...fonte(), historicoCompleto: false })).toBeNull());
  it('parcelas, antecipações, liquidações e estornos não são mensalidades pagas', () => {
    const pagamentos = (['parcela', 'antecipacao', 'liquidacao_bancaria'] as const).map((natureza, i) => ({ ...pago(String(i), '2026-10'), natureza }));
    expect(mensalidadesPagas({ ...fonte(), pagamentos: [...pagamentos, { ...pago('s', '2026-11'), estornado: true }] })).toBe(0);
  });
  it('duplicação de comprovantes ou mesma competência não cria segundo pagamento', () => expect(mensalidadesPagas({ ...fonte(), pagamentos: [pago('1', '2026-10'), pago('1', '2026-10'), pago('2', '2026-10')] })).toBe(1));
  it('evidência contraditória ou sem competência fica inconclusiva', () => {
    expect(mensalidadesPagas({ ...fonte(), pagamentos: [pago('1', '2026-10'), { ...pago('1', '2026-10'), estornado: true }] })).toBeNull();
    expect(mensalidadesPagas({ ...fonte(), pagamentos: [{ ...pago('1', '2026-10'), competenciaMensalidade: null }] })).toBeNull();
  });
  it('sem fonte financeira mantém benefício pendente e valores nulos', () => {
    const r = montarCentral([], [registro], [], '2026-12'); expect(r.pendentes).toBe(1); expect(r.grupos[0].desconto).toBeNull();
  });
  it('dois pagamentos integrais, vínculo confirmado e mensalidade real calculam só simulação', () => {
    const r = montarCentral([], [registro], [], '2026-12', [fonte(), fonte('1')], agora);
    expect(r.elegiveis).toBe(1); expect(r.grupos[0].percentual).toBe(5); expect(r.grupos[0].desconto).toBe(10); expect(r.grupos[0].mensalidadeFinal).toBe(190); expect(r.concessaoRealBloqueada).toBe(true);
  });
  it('outra unidade, outra competência, dado vencido ou ambíguo não autoriza cálculo', () => {
    for (const dados of [[{ ...fonte(), unidadeId: 'outra' }], [{ ...fonte(), competencia: '2026-11' }], [{ ...fonte(), sincronizadoEm: '2026-12-01T00:00:00Z' }], [fonte(), fonte()]]) {
      const r = montarCentral([], [registro], [], '2026-12', [...dados, fonte('1')], agora); expect(r.elegiveis).toBe(0); expect(r.grupos[0].desconto).toBeNull();
    }
  });
  it('vínculo confirmado substitui histórico no total sem duplicá-lo', () => {
    const r = montarCentral([{ id: 'h', quem_indicou: 'INDICADOR', indicado_nome: 'INDICADO', indicador_lead_id: null }], [registro], [], '2026-12'); expect(r.total).toBe(1);
  });
  it('inadimplência sem regra aprovada bloqueia cálculo do grupo', () => {
    const r = montarCentral([], [registro], [], '2026-12', [{ ...fonte(), situacao: 'inadimplente' }, fonte('1')], agora); expect(r.grupos[0].desconto).toBeNull(); expect(r.linhas[0].motivos[0]).toContain('pendente');
  });
});