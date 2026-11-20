import { describe, expect, test } from 'bun:test';
import { janelasGestao } from './useGestaoOperacional';

// Regras da Gestão Operacional: semana de segunda a domingo da data de hoje,
// mês pelo mês escolhido no filtro e FU atrasado = previsto até ontem.
describe('janelas de datas da Gestão Operacional', () => {
  const hoje = new Date(2026, 10, 18, 12, 0); // quarta, 18/11/2026
  const j = janelasGestao(new Date(2026, 9, 15), hoje); // filtro em outubro/2026

  test('semana atual vai de segunda 16/11 a domingo 22/11', () => {
    expect([j.semIni, j.semFim]).toEqual(['2026-11-16', '2026-11-22']);
  });

  test('semana anterior vai de 09/11 a 15/11', () => {
    expect([j.antIni, j.antFim]).toEqual(['2026-11-09', '2026-11-15']);
  });

  test('mês segue o filtro (outubro) e o anterior é setembro', () => {
    expect([j.mesIni, j.mesFim, j.mesAntIni, j.mesAntFim]).toEqual(['2026-10-01', '2026-10-31', '2026-09-01', '2026-09-30']);
  });

  test('FU atrasado conta o que estava previsto até ontem (17/11)', () => {
    expect(j.fuLimite).toBe('2026-11-17');
  });
});
