import { test, expect } from 'bun:test';
import { pedidoDireto, assinarDeclaracao, sha256Hex, erroDireto, criarLimitador, importarChavePrivada, FINALIDADE_DIRETA } from './acompanhamentoDireto.ts';
import { LEITOR_OS } from './acompanhamentoOSContrato.ts';
const unit = '22222222-2222-4222-8222-222222222222';
const dec = (s: string) => JSON.parse(Buffer.from(s, 'base64url').toString());
const par = () => crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']) as Promise<CryptoKeyPair>;

test('dias só em frequência e apenas 7/14/21/30', () => {
  expect(pedidoDireto('frequencia', unit, 'crm_ref_synthetic', null, 50, 14)).toEqual({ aba: 'frequencia', unit_id: unit, crm_user_ref: 'crm_ref_synthetic', limite: 50, dias: 14 });
  expect(() => pedidoDireto('frequencia', unit, 'crm_ref_synthetic', null, 50, 10)).toThrow();
  expect(() => pedidoDireto('aniversariantes', unit, 'crm_ref_synthetic', null, 50, 7)).toThrow();
});
test('outras sete abas e E0 ficam fora', () => {
  for (const a of ['central', 'renovacoes', 'treinos', 'vencidos_professor', 'experiencia', 'comercial', 'operacao', 'E0'])
    expect(() => pedidoDireto(a, unit, 'crm_ref_synthetic', null, 10)).toThrow();
});
test('declaração ES256 vinculada ao corpo exato, válida por no máximo 60s', async () => {
  const k = await par(); const corpo = JSON.stringify(pedidoDireto('aniversariantes', unit, 'crm_ref_synthetic', null, 10));
  const { token, claims } = await assinarDeclaracao(k.privateKey, { kid: 'synthetic-1', crmUserRef: 'crm_ref_synthetic', sessao: 'sess-synthetic', unidadeOS: unit, aba: 'aniversariantes', corpo, agora: 1_800_000_000_000 });
  const [h, p, s] = token.split('.');
  expect(dec(h)).toEqual({ alg: 'ES256', typ: 'JWT', kid: 'synthetic-1' });
  expect(dec(p)).toEqual(claims);
  expect(claims.exp - claims.iat).toBe(60); expect(claims.aud).toBe(LEITOR_OS); expect(claims.purpose).toBe(FINALIDADE_DIRETA);
  expect(claims.body_sha256).toBe(await sha256Hex(corpo)); expect(claims.sid).not.toContain('sess-synthetic');
  const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k.publicKey, Buffer.from(s, 'base64url'), new TextEncoder().encode(`${h}.${p}`));
  expect(ok).toBe(true);
  expect(claims.body_sha256).not.toBe(await sha256Hex(corpo + ' '));
});
test('nonce único e validade acima de 60s recusada', async () => {
  const k = await par(); const d = { kid: 'k', crmUserRef: 'crm_ref_synthetic', sessao: 's', unidadeOS: unit, aba: 'frequencia' as const, corpo: '{}' };
  const a = await assinarDeclaracao(k.privateKey, d), b = await assinarDeclaracao(k.privateKey, d);
  expect(a.claims.jti).not.toBe(b.claims.jti);
  await expect(assinarDeclaracao(k.privateKey, { ...d, validade: 61 })).rejects.toThrow();
});
test('chave pública não é aceita como privada', async () => {
  const k = await par(); const pub = await crypto.subtle.exportKey('jwk', k.publicKey);
  await expect(importarChavePrivada(JSON.stringify(pub))).rejects.toThrow();
});
test('revogação, limite e indisponibilidade mapeados sem repassar corpo', () => {
  expect(erroDireto(401, null).corpo.estado).toBe('sem_acesso');
  expect(erroDireto(429, '30').corpo).toEqual({ estado: 'limite', tentarEmSegundos: 30 });
  expect(erroDireto(500, null).http).toBe(503);
});
test('limitador local por usuário', () => {
  let t = 0; const l = criarLimitador(2, 1000, () => t);
  expect([l('u'), l('u'), l('u'), l('v')]).toEqual([true, true, false, true]); t = 1001; expect(l('u')).toBe(true);
});
