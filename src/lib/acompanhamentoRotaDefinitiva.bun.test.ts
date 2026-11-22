import { expect, test } from 'bun:test';
import { manterPaginaAcompanhamento } from './acompanhamentoAlunosTeste';

test('a rota definitiva mantém a unidade selecionada fora do modo de desenvolvimento', () => {
  expect(manterPaginaAcompanhamento('/acompanhamento-alunos', false)).toBe(true);
  expect(manterPaginaAcompanhamento('/crm', false)).toBe(false);
});