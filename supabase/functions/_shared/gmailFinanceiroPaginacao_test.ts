import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { deveConcluirSincronizacao, selecionarMensagensPagina } from './gmailFinanceiroPaginacao.ts';

Deno.test('retentativa não elimina mensagem nova da página', () => {
  assertEquals(selecionarMensagensPagina(['antiga', 'nova-1', 'nova-2'], new Set(['antiga']), 2), ['nova-1', 'nova-2']);
});
Deno.test('limite restante preserva os IDs excedentes para o checkpoint seguinte', () => {
  assertEquals(selecionarMensagensPagina(['a', 'b', 'c'], new Set(), 2), ['a', 'b']);
});
Deno.test('IDs repetidos na resposta são processados uma única vez', () => {
  assertEquals(selecionarMensagensPagina(['a', 'a', 'b'], new Set(), 10), ['a', 'b']);
});
Deno.test('sem próxima página conclui somente se uma página foi realmente aberta', () => {
  assertEquals(deveConcluirSincronizacao(null, 1), true);
  assertEquals(deveConcluirSincronizacao(null, 0), false);
  assertEquals(deveConcluirSincronizacao('proxima', 1), false);
});
