import { describe, expect, test } from 'bun:test';
import { matriculaContaParaTreinador, registrarAula, type AulasPorLead } from './bonusTreinador';

describe('comissão do treinador só com aula dada', () => {
  test('treinador que deu a aula com presença recebe', () => {
    const m: AulasPorLead = new Map();
    registrarAula(m, 'lead1', 'LEVI');
    expect(matriculaContaParaTreinador(m, 'lead1', 'LEVI')).toBe(true);
  });
  test('sem aula dada (faltou ou matrícula direta) não recebe', () => {
    const m: AulasPorLead = new Map();
    expect(matriculaContaParaTreinador(m, 'lead1', 'LEVI')).toBe(false);
  });
  test('aula dada por outro treinador não credita este', () => {
    const m: AulasPorLead = new Map();
    registrarAula(m, 'lead1', 'PEDRO');
    expect(matriculaContaParaTreinador(m, 'lead1', 'LEVI')).toBe(false);
  });
});
