import { describe, expect, it } from 'bun:test';
import { processarCompetencia, consolidarHistorico, PARAMETROS_HOMOLOGACAO as P, type IndicadoMotor } from './clubeIndicacoesMotor';

const ok = (id: string, pg = 2): IndicadoMotor => ({ abcId: id, situacao: 'ativo', pagamentosConfirmados: pg, indicadoEm: '2026-10-01' });

describe('motor de benefícios (simulação)', () => {
  it('5% cumulativo sobre a mensalidade contratual real', () => {
    const r = processarCompetencia({ abcId: 'A', mensalidadeContratual: 200, indicados: [ok('1'), ok('2'), ok('3')] }, '2026-12');
    expect(r.percentual).toBe(15); expect(r.descontoSimulado).toBe(30);
  });
  it('só após o segundo pagamento confirmado', () => {
    const r = processarCompetencia({ abcId: 'A', mensalidadeContratual: 200, indicados: [ok('1', 1)] }, '2026-12');
    expect(r.linhas[0].status).toBe('carencia'); expect(r.descontoSimulado).toBe(0);
  });
  it('sem mensalidade oficial não concede nada', () => {
    const r = processarCompetencia({ abcId: 'A', mensalidadeContratual: null, indicados: [ok('1')] }, '2026-12');
    expect(r.descontoSimulado).toBeNull(); expect(r.bloqueio).toContain('nenhum benefício');
  });
  it('dados ausentes ficam pendentes, sem benefício', () => {
    const r = processarCompetencia({ abcId: 'A', mensalidadeContratual: 200, indicados: [{ ...ok('1'), situacao: null }, { ...ok('2'), pagamentosConfirmados: null }] }, '2026-12');
    expect(r.linhas.map(l => l.status)).toEqual(['pendente_dados', 'pendente_dados']); expect(r.percentual).toBe(0);
  });
  it('inadimplência, trancamento, cancelamento e reativação ficam pendentes de regra', () => {
    const r = processarCompetencia({ abcId: 'A', mensalidadeContratual: 200, indicados: (['inadimplente', 'trancado', 'cancelado', 'reativado'] as const).map((s, i) => ({ ...ok(String(i)), situacao: s })) }, '2026-12');
    expect(r.linhas.every(l => l.status === 'pendente_regra')).toBe(true);
  });
  it('regras parametrizadas mudam o resultado quando aprovadas', () => {
    const r = processarCompetencia({ abcId: 'A', mensalidadeContratual: 100, indicados: [ok('1'), ok('2'), ok('3'), { ...ok('4'), situacao: 'inadimplente' }] }, '2026-12', { ...P, teto: 10, inadimplencia: 'suspende' });
    expect(r.percentual).toBe(10); expect(r.linhas[3].status).toBe('inelegivel');
    const c = processarCompetencia({ abcId: 'A', mensalidadeContratual: 100, indicados: [{ ...ok('1'), indicadoEm: '2026-01-01' }] }, '2026-12', { ...P, dataCorte: '2026-06-01' });
    expect(c.linhas[0].status).toBe('inelegivel');
  });
  it('autoindicação e duplicidade não contam', () => {
    const r = processarCompetencia({ abcId: 'A', mensalidadeContratual: 100, indicados: [ok('A'), ok('1'), ok('1')] }, '2026-12');
    expect(r.linhas.map(l => l.status)).toEqual(['inelegivel', 'elegivel', 'duplicado']); expect(r.percentual).toBe(5);
  });
  it('revalidação mensal e reprocessamento idempotente', () => {
    const h = new Map();
    const dez = processarCompetencia({ abcId: 'A', mensalidadeContratual: 100, indicados: [ok('1')] }, '2026-12');
    expect(consolidarHistorico(h, dez)).toEqual({ novas: 1, alteradas: 0 });
    expect(consolidarHistorico(h, dez)).toEqual({ novas: 0, alteradas: 0 });
    const jan = processarCompetencia({ abcId: 'A', mensalidadeContratual: 100, indicados: [{ ...ok('1'), situacao: 'cancelado' }] }, '2027-01', { ...P, cancelamento: 'encerra' });
    expect(jan.percentual).toBe(0); expect(consolidarHistorico(h, jan).novas).toBe(1); expect(h.size).toBe(2);
  });
});
