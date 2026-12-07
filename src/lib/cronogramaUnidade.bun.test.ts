import { describe, expect, test } from 'bun:test';
import { unidadeCronogramaEditavel } from './cronogramaTipos';

describe('Automações de unidades desativadas preservam histórico', () => {
  test('unidade desativada não permite edição, exclusão ou seleção em lote', () => {
    expect(unidadeCronogramaEditavel({ unidades: { ativo: false } })).toBe(false);
  });
  test('unidade ativa mantém os controles', () => {
    expect(unidadeCronogramaEditavel({ unidades: { ativo: true } })).toBe(true);
  });
  test('ausência de unidade ou estado não autoriza alteração', () => {
    expect(unidadeCronogramaEditavel({ unidades: null })).toBe(false);
    expect(unidadeCronogramaEditavel({ unidades: {} })).toBe(false);
  });
});