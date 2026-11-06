import { describe, expect, test } from 'bun:test';
import { formatCep, parseCep } from './cep';

describe('CEP do lead', () => {
  test('vazio é permitido', () => expect(parseCep('')).toBeNull());
  test('8 dígitos com máscara é aceito', () => expect(parseCep('50030-230')).toBe('50030230'));
  test('7 dígitos é recusado', () => expect(parseCep('5003023')).toBe(false));
  test('máscara 00000-000', () => expect(formatCep('50030230')).toBe('50030-230'));
});
