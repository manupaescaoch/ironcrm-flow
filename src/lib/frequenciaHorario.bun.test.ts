import { expect, test } from 'bun:test';
import { indicadoresHorario, intervaloPeriodo, mapaHorario } from './frequenciaHorario';

test('4 semanas são 25/10 a 21/11/2026: 28 dias completos em Recife', () => {
  expect(intervaloPeriodo('quatro_semanas', new Date('2026-11-22T20:35:00Z'))).toEqual({ inicio: '2026-10-25', fim: '2026-11-21', diasForaDoLimite: 0 });
});
test('última semana preserva início do filtro CRM e exclui hoje: 16 a 21/11', () => {
  expect(intervaloPeriodo('ultima_semana', new Date('2026-11-22T20:35:00Z'))).toEqual({ inicio: '2026-11-16', fim: '2026-11-21', diasForaDoLimite: 0 });
});
test('meia-noite UTC ainda é o dia anterior no Recife', () => {
  expect(intervaloPeriodo('quatro_semanas', new Date('2026-11-23T01:00:00Z')).fim).toBe('2026-11-21');
  expect(intervaloPeriodo('quatro_semanas', new Date('2026-11-23T03:00:00Z')).fim).toBe('2026-11-22');
});
test('mês anterior com 31 dias respeita o limite de 30 dias e informa o dia de fora', () => {
  expect(intervaloPeriodo('mes_anterior', new Date(2026, 10, 22))).toEqual({ inicio: '2026-10-01', fim: '2026-10-30', diasForaDoLimite: 1 });
  expect(intervaloPeriodo('mes_anterior', new Date(2026, 9, 5))).toEqual({ inicio: '2026-09-01', fim: '2026-09-30', diasForaDoLimite: 0 });
});
test('indicadores ausentes ficam nulos, nunca zero', () => {
  const r = indicadoresHorario({ itens: [], totalEntradas: null, diasEsperados: null, diasCobertos: null });
  expect(r).toEqual({ entradas: null, mediaDia: null, cobertura: null, maior: null });
});
test('média por dia, cobertura, maior faixa e destaques', () => {
  const h = { itens: [{ dia: 1, hora: 18, entradas: 40, media: 10, ocorrencias: 4 }, { dia: 2, hora: 7, entradas: 20, media: 5, ocorrencias: 4 }, { dia: 3, hora: 9, entradas: null, media: null, ocorrencias: null }], totalEntradas: 280, diasEsperados: 28, diasCobertos: 14 };
  const r = indicadoresHorario(h);
  expect(r.mediaDia).toBe(20); expect(r.cobertura).toBe(0.5); expect(r.maior?.hora).toBe(18);
  const m = mapaHorario(h, 1);
  expect(m.horas).toEqual([7, 9, 18]); expect(m.intensidade(5)).toBe(0.5); expect(m.destaque(1, 18)).toBe(true); expect(m.destaque(2, 7)).toBe(false); expect(m.celula(0, 7)).toBeNull();
});
