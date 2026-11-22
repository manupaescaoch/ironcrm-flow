import { test, expect } from 'bun:test';
import { prepararCadastroES256 } from './cadastro-es256';
import { importarChavePrivada, assinarDeclaracao } from '../../supabase/functions/_shared/acompanhamentoDireto';

test('cadastro sintético retorna apenas pública; privada importada pelo assinante existente', async () => {
  let privada: CryptoKey | undefined;
  const publico = await prepararCadastroES256(async valor => { privada = await importarChavePrivada(valor); });
  // Do not assert/print private material, even on failure.
  expect(Object.keys(publico).sort()).toEqual(['kid', 'public_jwk', 'thumbprint_sha256']);
  expect(Object.keys(publico.public_jwk).sort()).toEqual(['alg', 'crv', 'kid', 'kty', 'use', 'x', 'y']);
  expect(publico.public_jwk.crv).toBe('P-256');
  const canonical = JSON.stringify({ crv: publico.public_jwk.crv, kty: publico.public_jwk.kty, x: publico.public_jwk.x, y: publico.public_jwk.y });
  expect(publico.thumbprint_sha256).toBe(Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical))).toString('base64url'));
  if (!privada) throw new Error('importacao_sintetica_falhou');
  const { token, claims } = await assinarDeclaracao(privada, { kid: publico.kid, emissor: 'urn:evo-crm:homologacao', audiencia: 'urn:evo-os:crm-acompanhamento:homologacao', crmUserRef: 'synthetic-ref', sessao: 'synthetic-session', unidadeOS: '22222222-2222-4222-8222-222222222222', unidadesOS: ['22222222-2222-4222-8222-222222222222'], aba: 'frequencia', corpo: '{"dias":30}' });
  const [h, p, s] = token.split('.');
  const chave = await crypto.subtle.importKey('jwk', publico.public_jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  expect(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, chave, Buffer.from(s, 'base64url'), new TextEncoder().encode(`${h}.${p}`))).toBe(true);
  expect(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, chave, Buffer.from(s, 'base64url'), new TextEncoder().encode(`${h}.${p}x`))).toBe(false);
  expect(claims.iss).toBe('urn:evo-crm:homologacao');
  expect(claims.aud).toBe('urn:evo-os:crm-acompanhamento:homologacao');
});

test('falha no destino privado impede retorno público', async () => {
  let retornou = false;
  try { await prepararCadastroES256(async () => { throw new Error('destino_sintetico_recusado'); }); retornou = true; } catch { /* intentionally sanitized */ }
  expect(retornou).toBe(false);
});