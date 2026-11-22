import { expect, test } from 'bun:test';
import { escopoRespostasValido, intervaloRespostas } from './formularioRespostasConsulta';

const escopo = { userId: 'usuario-teste', unidadeId: 'boa-viagem', formularioId: 'formulario-teste', unidadesPermitidas: ['boa-viagem'], permitido: true };

test('respostas somente dentro da unidade autorizada', () => {
  expect(escopoRespostasValido(escopo)).toBe(true);
  expect(escopoRespostasValido({ ...escopo, unidadeId: 'madalena' })).toBe(false);
});
test('respostas exigem sessão e permissão da página de origem', () => {
  expect(escopoRespostasValido({ ...escopo, userId: null })).toBe(false);
  expect(escopoRespostasValido({ ...escopo, permitido: false })).toBe(false);
});
test('páginas de respostas não sobrepõem intervalos', () => {
  expect(intervaloRespostas(0)).toEqual({ inicio: 0, fim: 49 });
  expect(intervaloRespostas(1)).toEqual({ inicio: 50, fim: 99 });
  expect(intervaloRespostas(-1)).toEqual({ inicio: 0, fim: 49 });
});