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

import { situacaoBonusMatricula } from './bonusTreinador';
describe('motivo por matrícula', () => {
  test('conta quando o mesmo professor deu a aula com presença', () => {
    expect(situacaoBonusMatricula([{ treinador: 'LEVI', compareceu: true }], 'LEVI').conta).toBe(true);
  });
  test('sem experimental não conta', () => {
    const s = situacaoBonusMatricula([], 'LEVI');
    expect(s.conta).toBe(false); expect(s.presenca).toBe('sem_experimental');
  });
  test('faltou não conta', () => {
    const s = situacaoBonusMatricula([{ treinador: 'LEVI', compareceu: false }], 'LEVI');
    expect(s.conta).toBe(false); expect(s.presenca).toBe('faltou');
  });
  test('aula de outro professor não conta', () => {
    const s = situacaoBonusMatricula([{ treinador: 'PEDRO', compareceu: true }], 'LEVI');
    expect(s.conta).toBe(false); expect(s.professor).toBe('PEDRO');
  });
});
