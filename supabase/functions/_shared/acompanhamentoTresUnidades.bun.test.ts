import { expect, test } from 'bun:test';
import { escopoApiKey, pedidoApiKey } from './acompanhamentoApiKey.ts';

const pares = [
  ['Setúbal', '00000000-0000-0000-0000-000000000000', 'fab23884-583b-483a-a40c-fa5161d6f710'],
  ['Boa Viagem', 'f3d048da-31d7-48df-b1f1-7e2a809c9a9a', '26a78d7b-74c5-4685-a472-573ff4d1b235'],
  ['Madalena', 'b4df0ba8-7fa8-4f28-8924-d5ce6a9b50c6', 'c2011c2f-5f1a-4231-b649-02eaa8d55805'],
] as const;

for (const [nome, crm, os] of pares) {
  test(`${nome}: cinco seletores usam o par oficial autorizado e cabeçalho JSON`, async () => {
    for (const aba of ['renovacoes', 'frequencia', 'treinos', 'aniversariantes', 'operacao']) {
      const p = await pedidoApiKey('public-test-fixture', 'fixture-user', 'fixture-session', [crm, crm], crm, aba, null, 100);
      expect(p.escopo).toEqual({ unidadeOS: os, unidadesOS: [os] });
      expect(p.pedido.unit_id).toBe(os);
      expect(p.pedido.aba).toBe(aba);
      expect(new Headers(p.init.headers).get('x-crm-unit-ids')).toBe(JSON.stringify([os]));
    }
  });
  test(`${nome}: autorização OS não substitui a permissão CRM`, () => {
    expect(() => escopoApiKey(pares.filter(p => p[1] !== crm).map(p => p[1]), crm)).toThrow('sem_cobertura');
  });
}

test('escopo multiunidade exclui unidades sem mapeamento e reflete revogação', () => {
  const unidades = pares.map(p => p[1]);
  const idsOS = pares.map(p => p[2]).sort();
  expect(escopoApiKey([...unidades, unidades[0], '11111111-1111-4111-8111-111111111111'], unidades[0]).unidadesOS).toEqual(idsOS);
  expect(escopoApiKey([unidades[1]], unidades[1]).unidadesOS).toEqual([pares[1][2]]);
  expect(() => escopoApiKey(unidades, '11111111-1111-4111-8111-111111111111')).toThrow('sem_cobertura');
});