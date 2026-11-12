import { describe, expect, test } from 'bun:test';
import { unidadeContaPermitida, unidadeInicialConta } from './contasPagarUnidade';

const permitidas = [
  { id: 'setubal', nome: 'EVO SETÚBAL' },
  { id: 'madalena', nome: 'EVO MADALENA' },
];

describe('unidade da nova conta', () => {
  test('começa na unidade do topo quando a pessoa tem acesso a ela', () => {
    expect(unidadeInicialConta('madalena', permitidas)).toBe('madalena');
  });
  test('cai na primeira unidade permitida quando a do topo não é permitida', () => {
    expect(unidadeInicialConta('boa-viagem', permitidas)).toBe('setubal');
  });
  test('sem unidades permitidas não marca nenhuma', () => {
    expect(unidadeInicialConta('setubal', [])).toBeNull();
  });
  test('recusa unidade fora da lista da pessoa', () => {
    expect(unidadeContaPermitida('boa-viagem', permitidas)).toBe(false);
    expect(unidadeContaPermitida(null, permitidas)).toBe(false);
    expect(unidadeContaPermitida('setubal', permitidas)).toBe(true);
  });
});
