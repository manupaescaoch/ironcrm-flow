import { expect, test } from 'bun:test';
import { valoresUnidadesOperacionais } from './operacionalEscopoRelatorios';
test('relatórios Boa Viagem não incluem Madalena ou Setúbal', () => {
  expect(valoresUnidadesOperacionais(['f3d048da-31d7-48df-b1f1-7e2a809c9a9a'])).toEqual(['BOA VIAGEM', 'ZONA SUL']);
});
test('relatórios Setúbal mantêm o UUID zerado e o valor oficial', () => {
  expect(valoresUnidadesOperacionais(['00000000-0000-0000-0000-000000000000'])).toEqual(['SETUBAL']);
});
test('unidade desconhecida não concede valores de formulários', () => {
  expect(valoresUnidadesOperacionais(['desconhecida'])).toEqual([]);
});