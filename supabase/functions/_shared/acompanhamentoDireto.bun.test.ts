import { test, expect } from 'bun:test';
import { pedidoDireto, assinarDeclaracao, sha256Hex, erroDireto, criarLimitador, importarChavePrivada, FINALIDADE_DIRETA, respostaDiretaV2, emissorCRM, escopoDireto } from './acompanhamentoDireto.ts';
import { LEITOR_OS } from './acompanhamentoOSContrato.ts';
const unit = '22222222-2222-4222-8222-222222222222';
const dec = (s: string) => JSON.parse(Buffer.from(s, 'base64url').toString());
const par = () => crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']) as Promise<CryptoKeyPair>;

test('dias só em frequência e apenas 7/14/21/30', () => {
  expect(pedidoDireto('frequencia', unit, 'crm_ref_synthetic', null, 50, 14)).toEqual({ aba: 'frequencia', unit_id: unit, crm_user_ref: 'crm_ref_synthetic', limite: 50, dias: 14 });
  expect(() => pedidoDireto('frequencia', unit, 'crm_ref_synthetic', null, 50, 10)).toThrow();
  expect(pedidoDireto('frequencia', unit, 'crm_ref_synthetic', null, 50).dias).toBe(30);
  expect(() => pedidoDireto('aniversariantes', unit, 'crm_ref_synthetic', null, 50, 7)).toThrow();
});
test('cinco abas existentes preservadas; abas sem cobertura e E0 ficam fora', () => {
  for (const a of ['renovacoes', 'frequencia', 'treinos', 'aniversariantes', 'operacao'])
    expect(pedidoDireto(a, unit, 'crm_ref_synthetic', null, 10).aba).toBe(a);
  for (const a of ['central', 'vencidos_professor', 'experiencia', 'comercial', 'E0'])
    expect(() => pedidoDireto(a, unit, 'crm_ref_synthetic', null, 10)).toThrow();
});
test('declaração ES256 vinculada ao corpo exato, válida por no máximo 60s', async () => {
  const k = await par(); const corpo = JSON.stringify(pedidoDireto('aniversariantes', unit, 'crm_ref_synthetic', null, 10));
  const { token, claims } = await assinarDeclaracao(k.privateKey, { kid: 'synthetic-1', emissor: 'crm-homologacao-sintetico', audiencia: 'os-homologacao-sintetico', crmUserRef: 'crm_ref_synthetic', sessao: 'sess-synthetic', unidadeOS: unit, unidadesOS: [unit], aba: 'aniversariantes', corpo, agora: 1_800_000_000_000 });
  const [h, p, s] = token.split('.');
  expect(dec(h)).toEqual({ alg: 'ES256', typ: 'evo-crm-request+jwt', kid: 'synthetic-1' });
  expect(dec(p)).toEqual(claims);
  expect(claims.unit_ids).toEqual([unit]);
  expect(claims.exp - claims.iat).toBe(60); expect(claims.method).toBe('POST'); expect(claims.path).toBe('/functions/v1/crm-acompanhamento'); expect(claims.iss).toBe('crm-homologacao-sintetico'); expect(claims.aud).toBe('os-homologacao-sintetico'); expect(claims.purpose).toBe(FINALIDADE_DIRETA);
  expect(claims.body_sha256).toBe(await sha256Hex(corpo)); expect(claims.sid).not.toContain('sess-synthetic');
  const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k.publicKey, Buffer.from(s, 'base64url'), new TextEncoder().encode(`${h}.${p}`));
  expect(ok).toBe(true);
  expect(claims.body_sha256).not.toBe(await sha256Hex(corpo + ' '));
});
test('nonce único e validade acima de 60s recusada', async () => {
  const k = await par(); const d = { kid: 'synthetic-k', emissor: 'crm-homologacao-sintetico', audiencia: 'os-homologacao-sintetico', crmUserRef: 'crm_ref_synthetic', sessao: 's', unidadeOS: unit, unidadesOS: [unit], aba: 'frequencia' as const, corpo: '{}' };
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

test('kid restrito a [A-Za-z0-9_-]{8,64} e emissor 8–200 sem literal evo-crm', async () => {
  const k = await par(); const d = { kid: 'synthetic-k', emissor: 'crm-homologacao-sintetico', audiencia: 'os-homologacao-sintetico', crmUserRef: 'r', sessao: 's', unidadeOS: unit, unidadesOS: [unit], aba: 'frequencia' as const, corpo: '{}' };
  for (const kid of ['short', 'tem.ponto1', 'x'.repeat(65)]) await expect(assinarDeclaracao(k.privateKey, { ...d, kid })).rejects.toThrow();
  for (const e of ['evo-crm', 'curto', 'x'.repeat(201), 'com espaco 123']) expect(() => emissorCRM(e)).toThrow();
  expect(emissorCRM('x'.repeat(200))).toHaveLength(200);
});
const base = (aba: string, extra: object) => ({ versao: '2.0', aba, unit_id: unit, respondido_em: '2026-11-22T10:00:00-03:00', status: 'ok', ...extra });
test('v2 aniversariantes: contatos[] com ano/confirmado_em, atualizado_em null aceito', () => {
  const r = respostaDiretaV2(base('aniversariantes', { itens: [{ student_uid: `${unit}:1`, nome: 'SINTETICO', contatos: [{ ano: 2025, confirmado_em: '2025-11-20T12:00:00Z' }], atualizado_em: null }], total: 1, proximo_cursor: null }), 'aniversariantes', unit, null) as any;
  expect(r.itens[0].contatos).toEqual([{ ano: 2025, confirmado_em: '2025-11-20T12:00:00Z' }]);
  expect(r.itens[0].atualizado_em).toBeNull();
  expect(() => respostaDiretaV2(base('aniversariantes', { itens: [{ student_uid: `${unit}:1`, contatos: [{ ano: '2025', confirmado_em: 'x' }] }] }), 'aniversariantes', unit, null)).toThrow();
  expect(() => respostaDiretaV2({ ...base('aniversariantes', { itens: [] }), versao: '1.0' }, 'aniversariantes', unit, null)).toThrow();
});
test('v2 frequência: campos E5 oficiais, nulls e grupos suprimidos preservados, sem objeto cobertura', () => {
  const r = respostaDiretaV2(base('frequencia', { dias: 30, periodo_inicio: '2026-10-23', periodo_fim: '2026-11-21', cobertura_inicio: '2026-09-01', atualizado_em: null,
    agregados: { ativos: 120, ausentes: 14, sem_bairro: 3, sem_cep: null, sem_distancia: 5, unidade_localizada: true,
      regioes: [{ regiao: 'CENTRO', ativos: 40, ausentes: null }], faixas: [{ faixa: '0-2KM', ativos: null, ausentes: null }] } }), 'frequencia', unit, null, 30) as any;
  expect([r.dias, r.periodo_inicio, r.periodo_fim, r.cobertura_inicio, r.atualizado_em, r.parcial]).toEqual([30, '2026-10-23', '2026-11-21', '2026-09-01', null, false]);
  expect(r.agregados).toEqual({ ativos: 120, ausentes: 14, sem_bairro: 3, sem_cep: null, sem_distancia: 5, unidade_localizada: true,
    regioes: [{ regiao: 'CENTRO', ativos: 40, ausentes: null }], faixas: [{ faixa: '0-2KM', ativos: null, ausentes: null }] });
  expect(r).not.toHaveProperty('cobertura'); expect(JSON.stringify(r)).not.toContain('taxa');
  expect(() => respostaDiretaV2(base('frequencia', { dias: 14 }), 'frequencia', unit, null, 30)).toThrow();
  expect(respostaDiretaV2({ ...base('frequencia', {}), status: 'indisponivel' }, 'frequencia', unit, null).estado).toBe('indisponivel');
});
test('aud exclusivo de ambiente é obrigatório', async () => {
  const k = await par();
  await expect(assinarDeclaracao(k.privateKey, { kid: 'synthetic-k', emissor: 'crm-homologacao-sintetico', audiencia: 'curto', crmUserRef: 'r', sessao: 's', unidadeOS: unit, unidadesOS: [unit], aba: 'frequencia', corpo: '{}' })).rejects.toThrow();
});

test('catálogo oficial só traduz unidades autorizadas no servidor; sem padrão global', () => {
  const setubal = '00000000-0000-0000-0000-000000000000', bv = 'f3d048da-31d7-48df-b1f1-7e2a809c9a9a', madalena = 'b4df0ba8-7fa8-4f28-8924-d5ce6a9b50c6';
  expect(escopoDireto([setubal], setubal)).toEqual({ unidadeOS: 'fab23884-583b-483a-a40c-fa5161d6f710', unidadesOS: ['fab23884-583b-483a-a40c-fa5161d6f710'] });
  expect(escopoDireto([bv], bv).unidadesOS).toEqual(['26a78d7b-74c5-4685-a472-573ff4d1b235']);
  expect(escopoDireto([madalena], madalena).unidadesOS).toEqual(['c2011c2f-5f1a-4231-b649-02eaa8d55805']);
  expect(() => escopoDireto([], bv)).toThrow();
  expect(() => escopoDireto([bv], madalena)).toThrow();
  expect(() => escopoDireto(['unmapped'], 'unmapped')).toThrow();
  expect(escopoDireto([bv, bv, 'unmapped'], bv).unidadesOS).toEqual(['26a78d7b-74c5-4685-a472-573ff4d1b235']);
});
test('assinante recusa ausência, duplicação e unidade fora do escopo', async () => {
  const k = await par();
  const d = { kid: 'synthetic-k', emissor: 'crm-homologacao-sintetico', audiencia: 'os-homologacao-sintetico', crmUserRef: 'crm_ref_synthetic', sessao: 's', unidadeOS: unit, aba: 'frequencia' as const, corpo: '{}' };
  for (const unidadesOS of [[], [unit, unit], ['invalid'], ['33333333-3333-4333-8333-333333333333']]) await expect(assinarDeclaracao(k.privateKey, { ...d, unidadesOS })).rejects.toThrow();
});
