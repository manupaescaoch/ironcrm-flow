import { expect, test } from 'bun:test';
import { separarPorOcorrencia } from './operacionalOcorrencia';
test('só execução vinculada entra na ocorrência; sem vínculo fica contexto geral', () => {
  const rows = [{ id: 'a', execucao_id: 'exec-21' }, { id: 'b', execucao_id: 'exec-22' }, { id: 'c', execucao_id: null }];
  expect(separarPorOcorrencia(rows, ['exec-21'])).toEqual({ ocorrencia: [rows[0]], geral: [rows[2]] });
});
test('sem execução comprovada não atribui registros pelo nome ou data', () => {
  expect(separarPorOcorrencia([{ execucao_id: 'outro' }, { execucao_id: null }], [])).toEqual({ ocorrencia: [], geral: [{ execucao_id: null }] });
});