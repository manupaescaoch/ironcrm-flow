import { expect, test } from 'bun:test';
import { semanaReferencia, telefoneWhatsApp } from './retencaoListas';
test('faltante: a semana começa na segunda', () => {
  expect(semanaReferencia(new Date(2026, 11, 3))).toBe('2026-11-30');
  expect(semanaReferencia(new Date(2026, 10, 30))).toBe('2026-11-30');
  expect(semanaReferencia(new Date(2026, 11, 6))).toBe('2026-11-30');
});
test('telefone sem DDD não abre WhatsApp', () => {
  expect(telefoneWhatsApp('(81) 99999-1234')).toBe('5581999991234');
  expect(telefoneWhatsApp('5581999991234')).toBe('5581999991234');
  expect(telefoneWhatsApp('9999-1234')).toBeNull();
  expect(telefoneWhatsApp(null)).toBeNull();
});
