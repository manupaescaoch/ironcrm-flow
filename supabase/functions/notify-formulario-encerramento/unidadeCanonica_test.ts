import { assertEquals } from 'jsr:@std/assert@1';
import { escolherUnidadeCanonica } from './unidadeCanonica.ts';

const UNIDADES = [
  { id: 'aflitos', nome: 'EVO AFLITOS' },
  { id: 'bv', nome: 'EVO BOA VIAGEM' },
  { id: 'mad', nome: 'EVO MADALENA' },
  { id: 'scc', nome: 'EVO SANTA CRUZ DO CAPIBARIBE' },
  { id: 'set', nome: 'EVO SETÚBAL' },
];

Deno.test('SETUBAL (sem acento) encontra EVO SETÚBAL', () => {
  assertEquals(escolherUnidadeCanonica(UNIDADES, 'SETUBAL'), 'set');
});

Deno.test('MADALENA e BOA VIAGEM continuam resolvendo para a própria unidade', () => {
  assertEquals(escolherUnidadeCanonica(UNIDADES, 'MADALENA'), 'mad');
  assertEquals(escolherUnidadeCanonica(UNIDADES, 'BOA VIAGEM'), 'bv');
});

Deno.test('nenhuma ou mais de uma unidade correspondente é recusada', () => {
  assertEquals(escolherUnidadeCanonica(UNIDADES, 'RECIFE'), null);
  assertEquals(escolherUnidadeCanonica([...UNIDADES, { id: 'set2', nome: 'EVO SETUBAL 2' }], 'SETUBAL'), null);
  assertEquals(escolherUnidadeCanonica(UNIDADES, ''), null);
});
