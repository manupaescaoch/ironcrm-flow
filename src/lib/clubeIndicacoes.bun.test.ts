import { describe, it, expect } from 'bun:test';
import { estadoConferencia, resultadoDaUnidade, type ConferenciaIndicacoes } from './clubeIndicacoes';
const atual: ConferenciaIndicacoes = {
  sincronizacao_id: 'sync', unidade_id: 'bv', status: 'sucesso', recebida_em: '2026-11-21T10:00:00Z',
  conferido_em: '2026-11-21T09:00:00Z', valido_ate: '2026-11-22T09:00:00Z', motivo: null,
  resultados: [{ indicador_lead_id: 'ana', percentual_vigente: 10, percentual_futuro: 15, indicados: [
    { interacao_id: 'i', lead_indicado_id: 'bia', status: 'carencia', percentual: 5 },
  ] }],
};
describe('consulta oficial do Clube de Indicações', () => {
  it('mostra os percentuais oficiais sem recalcular com base nos registros comerciais', () => {
    const r = resultadoDaUnidade(atual, 'bv', 'ana');
    expect(r?.percentual_vigente).toBe(10); expect(r?.percentual_futuro).toBe(15);
    expect(r?.indicados[0].percentual).toBe(5); expect(r?.indicados[0].status).toBe('carencia');
  });
  it('não reutiliza resultado de outra unidade', () => { expect(resultadoDaUnidade(atual, 'mad', 'ana')).toBeUndefined(); });
  it('não inventa 0% quando não há conferência', () => { expect(resultadoDaUnidade(null, 'bv', 'ana')).toBeUndefined(); expect(estadoConferencia(null, null)).toBe('aguardando'); });
  it('expira na validade definida pelo EVO OS', () => {
    expect(estadoConferencia(atual, atual, Date.parse('2026-11-22T08:59:59Z'))).toBe('atualizado');
    expect(estadoConferencia(atual, atual, Date.parse('2026-11-22T09:00:00Z'))).toBe('desatualizado');
  });
  it('falha posterior preserva resultado anterior e identifica falha', () => {
    const falha = { ...atual, status: 'falha' as const, recebida_em: '2026-11-21T11:00:00Z', resultados: [] };
    expect(estadoConferencia(atual, falha)).toBe('falha'); expect(resultadoDaUnidade(atual, 'bv', 'ana')?.percentual_vigente).toBe(10);
    expect(estadoConferencia(null, falha)).toBe('falha');
  });
  it('falha antiga não rebaixa conferência mais recente', () => { expect(estadoConferencia(atual, { ...atual, status: 'falha', recebida_em: '2026-11-20T10:00:00Z' }, Date.parse('2026-11-21T12:00:00Z'))).toBe('atualizado'); });
});
