import { expect, test } from 'bun:test';
import { calcularNps } from './npsKpi';
test('NPS = % promotores − % detratores', () => {
  expect(calcularNps([10, 9, 8, 7, 6])?.score).toBe(20);
  expect(calcularNps([0, 3])?.score).toBe(-100);
  expect(calcularNps([])).toBeNull();
});
