import { describe, expect, test } from 'bun:test';
import { enderecoVisual, resolverVisual } from './visualTeste';

describe('sessão visual isolada', () => {
  test('original é padrão sem escolha', () => {
    expect(resolverVisual('', null)).toBe('original');
    expect(resolverVisual('?visual=invalido', 'invalido')).toBe('original');
  });
  test('crm2 é ativado somente por escolha explícita ou sessão de teste', () => {
    expect(resolverVisual('?visual=crm2', null)).toBe('crm2');
    expect(resolverVisual('?aba=canais', 'crm2')).toBe('crm2');
  });
  test('retorno explícito prevalece sobre sessão ativa', () => {
    expect(resolverVisual('?visual=original', 'crm2')).toBe('original');
  });
  test('a navegação preserva filtros, rota e âncora', () => {
    expect(enderecoVisual('/indicacoes', '?unidade=boa_viagem', '#pendentes', 'crm2'))
      .toBe('/indicacoes?unidade=boa_viagem&visual=crm2#pendentes');
  });
  test('voltar elimina apenas o parâmetro visual', () => {
    expect(enderecoVisual('/admin/automacoes', '?aba=canais&visual=crm2', '', 'original'))
      .toBe('/admin/automacoes?aba=canais');
  });
});