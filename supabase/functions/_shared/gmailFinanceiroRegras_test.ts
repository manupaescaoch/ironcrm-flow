import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { classificar, lerXmlNfe, listarAnexos } from './gmailFinanceiroRegras.ts';

const SET = 'set', MAD = 'mad';
const unidades = [{ id: SET, nome: 'EVO SETÚBAL', cnpj: '67802937000151' }, { id: MAD, nome: 'EVO MADALENA', cnpj: '62952303000161' }];
const base = { fornecedor: 'NEOENERGIA', cpf_cnpj: '10835932000108', valor: 100, data_vencimento: '2026-12-20', linha_digitavel: '1234 5678', comprovante_pagamento: false };
const conta = { id: 'c1', valor: 100, data_vencimento: '2026-12-20', linha_digitavel: '12345678', codigo_barras: null, chave_nfe: null, numero_fatura: null, fornecedor_documento: '10835932000108', status: 'pendente' };

Deno.test('boleto válido de Setúbal é simulado', () => assertEquals(classificar({ ...base, pagador_cnpj: '67.802.937/0001-51' }, unidades, SET, []).status, 'simulado'));
Deno.test('documento de outra unidade é ignorado', () => assertEquals(classificar({ ...base, pagador_cnpj: '62952303000161' }, unidades, SET, []).status, 'outra_unidade'));
Deno.test('sem CNPJ do pagador nunca vira Setúbal', () => assertEquals(classificar({ ...base, pagador_cnpj: null, pagador_nome: 'EVO SETUBAL' }, unidades, SET, []).status, 'sem_unidade'));
Deno.test('CNPJ desconhecido vai para revisão', () => assertEquals(classificar({ ...base, pagador_cnpj: '11222333000181' }, unidades, SET, []).status, 'sem_unidade'));
Deno.test('boleto já lançado pelo Telegram é duplicado', () => assertEquals(classificar({ ...base, pagador_cnpj: '67802937000151' }, unidades, SET, [conta]).status, 'duplicado'));
Deno.test('comprovante não cria conta', () => assertEquals(classificar({ ...base, comprovante_pagamento: true }, unidades, SET, []).status, 'comprovante'));
Deno.test('contracheque nunca entra no Contas a Pagar', () => assertEquals(classificar({ ...base, pagador_cnpj: '67802937000151', categoria: 'Folha de pagamento', descricao: 'Contracheque e décimo terceiro' }, unidades, SET, []).status, 'fora_escopo'));
Deno.test('documento ilegível', () => assertEquals(classificar({ valor: null, fornecedor: null }, unidades, SET, []).status, 'ilegivel'));
Deno.test('XML de NF-e lido sem IA', () => {
  const x = '<infNFe Id="NFe' + '1'.repeat(44) + '"><ide><nNF>55</nNF><dhEmi>2026-12-01T10:00:00</dhEmi></ide><emit><CNPJ>10835932000108</CNPJ><xNome>FORN</xNome></emit><dest><CNPJ>67802937000151</CNPJ><xNome>EVO</xNome></dest><total><vNF>250.50</vNF></total></infNFe>';
  const d = lerXmlNfe(x)!;
  assertEquals([d.valor, d.pagador_cnpj, d.numero_documento], [250.5, '67802937000151', '55']);
});
Deno.test('múltiplos anexos: só formatos aceitos', () => {
  const a = listarAnexos({ parts: [{ filename: 'a.pdf', mimeType: 'application/pdf', body: { attachmentId: '1' } }, { filename: 'b.xml', mimeType: 'application/octet-stream', body: { attachmentId: '2' } }, { filename: 'c.exe', mimeType: 'application/x-msdownload', body: { attachmentId: '3' } }] });
  assertEquals(a.map((x) => x.attachmentId), ['1', '2']);
});
