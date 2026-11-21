import { describe, expect, test } from 'bun:test';
import { escalaNaUnidade, escalasDaUnidade, importacaoNaUnidade, criarControleEscala, unidadeNoCabecalhoEscala } from './escalaUnidade';

const unidades = [
  { id: 'bv', nome: 'EVO BOA VIAGEM', slug: 'boa-viagem' },
  { id: 'md', nome: 'EVO MADALENA', slug: 'madalena' },
  { id: 'st', nome: 'EVO SETÚBAL', slug: 'setubal' },
];
const registros = unidades.map(u => ({ id: `escala-${u.id}`, unidade_id: u.id }));

describe('Escala usa exclusivamente a unidade global', () => {
  for (const u of unidades) test(`seleção de ${u.nome} não retorna outra unidade`, () => {
    expect(escalasDaUnidade(registros, u.id)).toEqual([{ id: `escala-${u.id}`, unidade_id: u.id }]);
  });
  test('sem unidade não mostra ou autoriza registros', () => {
    expect(escalasDaUnidade(registros, null)).toEqual([]);
    expect(escalaNaUnidade(registros[0], '')).toBe(false);
    expect(importacaoNaUnidade(registros, null)).toBe(false);
  });
  test('edição e duplicação recusam registro da unidade anterior', () => {
    expect(escalaNaUnidade({ unidade_id: 'bv' }, 'md')).toBe(false);
    expect(escalaNaUnidade({ unidade_id: 'md' }, 'md')).toBe(true);
  });
  test('importação não move silenciosamente registros de outra unidade', () => {
    expect(importacaoNaUnidade([{ unidade_id: 'bv' }, { unidade_id: 'md' }], 'bv')).toBe(false);
    expect(importacaoNaUnidade([{ unidade_id: 'bv' }], 'bv')).toBe(true);
    expect(importacaoNaUnidade([], 'bv')).toBe(false);
  });
  test('cabeçalhos conhecidos identificam e permitem recusar texto de outra unidade', () => {
    expect(unidadeNoCabecalhoEscala('ESCALA — BOA VIAGEM', unidades)?.id).toBe('bv');
    expect(unidadeNoCabecalhoEscala('EVO SETÚBAL', unidades)?.id).toBe('st');
    expect(unidadeNoCabecalhoEscala('ZONA NORTE', unidades)?.id).toBe('md');
    expect(unidadeNoCabecalhoEscala('ZONA SUL', unidades)?.id).toBe('bv');
    expect(unidadeNoCabecalhoEscala('07 E 08  MARIA  JOÃO', unidades)).toBeNull();
  });
  test('resposta antiga de filtros não sobrescreve a leitura atual', () => {
    const controle = criarControleEscala();
    const primeira = controle.novaLeitura();
    const segunda = controle.novaLeitura();
    expect(primeira()).toBe(false);
    expect(segunda()).toBe(true);
  });
  test('troca de unidade invalida respostas e continuação de importações anteriores', () => {
    const anterior = criarControleEscala();
    const retorno = anterior.novaLeitura();
    anterior.encerrar();
    expect(anterior.ativo()).toBe(false);
    expect(retorno()).toBe(false);
    const nova = criarControleEscala();
    expect(nova.ativo()).toBe(true);
    expect(nova.novaLeitura()()).toBe(true);
  });
});