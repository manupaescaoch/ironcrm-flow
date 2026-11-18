import { describe, expect, test } from 'bun:test';
import { dadosPagamento, textoParaCopiar } from './contasPagarCopiar';

describe('copiar dados de pagamento', () => {
  test('boleto é copiado só com números', () => {
    expect(textoParaCopiar('codigo_barras', '46191.11000 00000.000059 11349.648011 1 16340000018000'))
      .toBe('46191110000000000005911349648011116340000018000');
    expect(textoParaCopiar('linha_digitavel', '0019.0000 9')).toBe('001900009');
  });

  test('Pix e link são copiados como estão', () => {
    expect(textoParaCopiar('codigo_pix', ' 000201BR.GOV.BCB.PIX 52 ')).toBe('000201BR.GOV.BCB.PIX 52');
    expect(textoParaCopiar('chave_pix', 'financeiro@evo.com')).toBe('financeiro@evo.com');
  });

  test('mesmo boleto em dois campos aparece uma vez só', () => {
    const lista = dadosPagamento({ linha_digitavel: '1234.5 678', codigo_barras: '12345678', chave_pix: null });
    expect(lista.map((d) => d.tipo)).toEqual(['linha_digitavel']);
  });

  test('ordem: Pix copia e cola, boleto, chave Pix, link', () => {
    const lista = dadosPagamento({ link_pagamento: 'https://x', chave_pix: 'k', codigo_barras: '9', codigo_pix: 'p' });
    expect(lista.map((d) => d.tipo)).toEqual(['codigo_pix', 'codigo_barras', 'chave_pix', 'link_pagamento']);
  });
});
