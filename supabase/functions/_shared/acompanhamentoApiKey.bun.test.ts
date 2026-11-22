import { test, expect } from 'bun:test';
import { apiKeyHabilitada, escopoApiKey, pedidoApiKey, usuarioAtivoCRM } from './acompanhamentoApiKey.ts';
import { httpOS, LEITOR_OS } from './acompanhamentoOSContrato.ts';
import { respostaDiretaV2 } from './acompanhamentoDireto.ts';

const setubal = '00000000-0000-0000-0000-000000000000';
const bv = 'f3d048da-31d7-48df-b1f1-7e2a809c9a9a';
const os = 'fab23884-583b-483a-a40c-fa5161d6f710';
// Deliberately public test fixture, never a configured credential.
const fixture = 'public-test-fixture-not-a-credential';

test('nova autenticação fica desligada mesmo com o controle anterior ativo', () => {
  expect(apiKeyHabilitada('true', '', fixture)).toBe(false);
  expect(apiKeyHabilitada('false', 'true', fixture)).toBe(false);
  expect(apiKeyHabilitada('true', 'true', '')).toBe(false);
  expect(apiKeyHabilitada('true', 'true', fixture)).toBe(true);
});
test('unidades aprovadas entram no escopo somente quando autorizadas no servidor', () => {
  expect(escopoApiKey([bv, setubal], setubal)).toEqual({ unidadeOS: os, unidadesOS: ['26a78d7b-74c5-4685-a472-573ff4d1b235', os] });
  expect(() => escopoApiKey([bv], setubal)).toThrow('sem_cobertura');
  expect(escopoApiKey([bv, setubal], bv).unidadeOS).toBe('26a78d7b-74c5-4685-a472-573ff4d1b235');
});
test('usuário ausente, excluído ou bloqueado não é ativo; bloqueio expirado é aceito', () => {
  const now = Date.parse('2026-11-22T18:44:00Z');
  expect(usuarioAtivoCRM(null, 'fixture-user', now)).toBe(false);
  expect(usuarioAtivoCRM({ id: 'other-user' }, 'fixture-user', now)).toBe(false);
  expect(usuarioAtivoCRM({ id: 'fixture-user', deleted_at: '2026-11-21' }, 'fixture-user', now)).toBe(false);
  expect(usuarioAtivoCRM({ id: 'fixture-user', banned_until: '2026-11-23T00:00:00Z' }, 'fixture-user', now)).toBe(false);
  expect(usuarioAtivoCRM({ id: 'fixture-user', banned_until: 'invalid' }, 'fixture-user', now)).toBe(false);
  expect(usuarioAtivoCRM({ id: 'fixture-user', banned_until: '2026-11-21T00:00:00Z' }, 'fixture-user', now)).toBe(true);
});
test('corpo e cabeçalhos usam mesma identidade autenticada, referência de sessão e UUID autorizado', async () => {
  const p = await pedidoApiKey(fixture, 'fixture-user', 'fixture-session', [bv, setubal], setubal, 'renovacoes', null, 100, 15);
  const h = new Headers(p.init.headers);
  expect(h.get('Authorization') === `Bearer ${fixture}`).toBe(true);
  expect(h.get('Content-Type')).toBe('application/json');
  expect(h.get('x-crm-user-ref')).toBe(p.pedido.crm_user_ref);
  expect(h.get('x-crm-session-ref')).toMatch(/^[a-f0-9]{64}$/);
  expect(h.get('x-crm-session-ref')).not.toBe('fixture-session');
  expect(h.get('x-crm-unit-ids')).toBe('["26a78d7b-74c5-4685-a472-573ff4d1b235","fab23884-583b-483a-a40c-fa5161d6f710"]');
  expect(JSON.parse(String(p.init.body))).toEqual(p.pedido);
  expect(String(p.init.body).includes(fixture)).toBe(false);
});
test('sessão ausente, credencial ausente e quebra de cabeçalho falham antes do transporte', async () => {
  await expect(pedidoApiKey(fixture, 'fixture-user', '', [setubal], setubal, 'renovacoes', null, 100)).rejects.toThrow('sessao_invalida');
  for (const key of ['', 'fixture\r\ninvalid']) {
    await expect(pedidoApiKey(key, 'fixture-user', 'fixture-session', [setubal], setubal, 'renovacoes', null, 100)).rejects.toThrow('configuracao_invalida');
  }
});
test('cinco seletores preservam contrato v2 e resposta sanitizada via transporte inteiramente fictício', async () => {
  let calls = 0;
  for (const aba of ['renovacoes', 'aniversariantes', 'frequencia', 'treinos', 'operacao'] as const) {
    const p = await pedidoApiKey(fixture, 'fixture-user', 'fixture-session', [setubal], setubal, aba, null, 100);
    const r = await httpOS(LEITOR_OS, p.init, async (url, init) => {
      calls++;
      expect(url).toBe(LEITOR_OS);
      expect(init?.redirect).toBe('error');
      expect(JSON.parse(String(init?.body)).aba).toBe(aba);
      return new Response(JSON.stringify({ versao: '2.0', aba, unit_id: os, status: 'indisponivel', respondido_em: '2026-11-22T18:44:00Z' }));
    });
    const result = respostaDiretaV2(r.body, aba, os, null);
    expect(result.estado).toBe('indisponivel');
    expect(JSON.stringify(result).includes(fixture)).toBe(false);
  }
  expect(calls).toBe(5);
  await expect(pedidoApiKey(fixture, 'fixture-user', 'fixture-session', [setubal], setubal, 'central', null, 100)).rejects.toThrow('sem_cobertura');
});