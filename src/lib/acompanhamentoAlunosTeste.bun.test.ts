import { describe, expect, test } from 'bun:test';
import { manterPaginaAcompanhamento } from './acompanhamentoAlunosTeste';

describe('isolamento da navegação de acompanhamento', () => {
  test('trocar unidade mantém somente a rota isolada em desenvolvimento', () => {
    expect(manterPaginaAcompanhamento('/design-system-teste/acompanhamento-alunos', true)).toBe(true);
    expect(manterPaginaAcompanhamento('/design-system-teste/acompanhamento-alunos', false)).toBe(false);
  });
  test('não muda a navegação das páginas originais ou caminhos semelhantes', () => {
    for (const path of ['/dashboard', '/operacao', '/tarefas', '/indicacoes', '/design-system-teste/acompanhamento-alunos/qualquer', '/acompanhamento-alunos/qualquer']) {
      expect(manterPaginaAcompanhamento(path, true)).toBe(false);
    }
  });
});