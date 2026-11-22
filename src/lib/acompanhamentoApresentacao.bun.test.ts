import { describe, expect, test } from 'bun:test';
import { faixasExclusivas, ordenarRegistros, intervaloAniversario } from './acompanhamentoApresentacao';

describe('apresentação do acompanhamento', () => {
  test('faixas exclusivas 7/15/30 viram cards separados', () => {
    expect(faixasExclusivas([{ desde: 0, ate: 7, total: 4 }, { desde: 8, ate: 15, total: 2 }, { desde: 16, ate: 30, total: 9 }])).toEqual({ 'Vencem em até 7 dias': 4, 'Vencem de 8 a 15 dias': 2, 'Vencem de 16 a 30 dias': 9 });
  });
  test('faixa acumulada não é rotulada como exclusiva', () => {
    const r = faixasExclusivas([{ desde: 0, ate: 7, total: 4 }, { desde: 0, ate: 15, total: 6 }]);
    expect(r['Vencem de 8 a 15 dias']).toBeNull();
    expect(r['Vencem de 16 a 30 dias']).toBeNull();
  });
  test('ordena datas dd/mm/aaaa e deixa vazios por último', () => {
    const rows = [{ celulas: ['B', '10/12/2026'] }, { celulas: ['C', null] }, { celulas: ['A', '02/01/2026'] }];
    expect(ordenarRegistros(rows, 1, false).map(r => r.celulas[0])).toEqual(['A', 'B', 'C']);
    expect(ordenarRegistros(rows, 1, true).map(r => r.celulas[0])).toEqual(['B', 'A', 'C']);
  });
  test('janelas de aniversário: hoje, 7 dias e mês', () => {
    const d = new Date(2026, 10, 22);
    expect(intervaloAniversario('hoje', d)).toEqual({ inicio: '2026-11-22', fim: '2026-11-22' });
    expect(intervaloAniversario('sete_dias', d)).toEqual({ inicio: '2026-11-22', fim: '2026-11-28' });
    expect(intervaloAniversario('mes', d)).toEqual({ inicio: '2026-11-01', fim: '2026-11-30' });
  });
});
