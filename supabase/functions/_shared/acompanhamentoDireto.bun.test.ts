import { test, expect } from 'bun:test';
import { pedidoDireto, assinarDeclaracao, sha256Hex, erroDireto, criarLimitador, importarChavePrivada, FINALIDADE_DIRETA, respostaDiretaV2, emissorCRM } from './acompanhamentoDireto.ts';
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
test('outras sete abas e E0 ficam fora', () => {
  for (const a of ['central', 'renovacoes', 'treinos', 'vencidos_professor', 'experiencia', 'comercial', 'operacao', 'E0'])
    expect(() => pedidoDireto(a, unit, 'crm_ref_synthetic', null, 10)).toThrow();
});
test('declaração ES256 vinculada ao corpo exato, válida por no máximo 60s', async () => {
  const k = await par(); const corpo = JSON.stringify(pedidoDireto('aniversariantes', unit, 'crm_ref_synthetic', null, 10));
  const { token, claims } = await assinarDeclaracao(k.privateKey, { kid: 'synthetic-1', emissor: 'crm-homologacao-sintetico', crmUserRef: 'crm_ref_synthetic', sessao: 'sess-synthetic', unidadeOS: unit, aba: 'aniversariantes', corpo, agora: 1_800_000_000_000 });
  const [h, p, s] = token.split('.');
  expect(dec(h)).toEqual({ alg: 'ES256', typ: 'evo-crm-request+jwt', kid: 'synthetic-1' });
  expect(dec(p)).toEqual(claims);
  expect(claims.exp - claims.iat).toBe(60); expect(claims.method).toBe('POST'); expect(claims.path).toBe('/functions/v1/crm-acompanhamento'); expect(claims.iss).toBe('crm-homologacao-sintetico'); expect(claims.aud).toBe(LEITOR_OS); expect(claims.purpose).toBe(FINALIDADE_DIRETA);
  expect(claims.body_sha256).toBe(await sha256Hex(corpo)); expect(claims.sid).not.toContain('sess-synthetic');
  const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k.publicKey, Buffer.from(s, 'base64url'), new TextEncoder().encode(`${h}.${p}`));
  expect(ok).toBe(true);
  expect(claims.body_sha256).not.toBe(await sha256Hex(corpo + ' '));
});
test('nonce único e validade acima de 60s recusada', async () => {
  const k = await par(); const d = { kid: 'synthetic-k', emissor: 'crm-homologacao-sintetico', crmUserRef: 'crm_ref_synthetic', sessao: 's', unidadeOS: unit, aba: 'frequencia' as const, corpo: '{}' };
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
  const k = await par(); const d = { kid: 'synthetic-k', emissor: 'crm-homologacao-sintetico', crmUserRef: 'r', sessao: 's', unidadeOS: unit, aba: 'frequencia' as const, corpo: '{}' };
  for (const kid of ['short', 'tem.ponto1', 'x'.repeat(65)]) await expect(assinarDeclaracao(k.privateKey, { ...d, kid })).rejects.toThrow();
  for (const e of ['evo-crm', 'curto', 'x'.repeat(201), 'com espaco 123']) expect(() => emissorCRM(e)).toThrow();
  expect(emissorCRM('x'.repeat(200))).toHaveLength(200);
});
const base = (aba: string, extra: object) => ({ versao: '2.0', aba, unit_id: unit, respondido_em: '2026-11-22T10:00:00-03:00', status: 'ok', ...extra });
test('v2 aniversariantes preserva contatos, ano, confirmado_em, atualizado_em; v1 recusado', () => {
  const r = respostaDiretaV2(base('aniversariantes', { itens: [{ student_uid: `${unit}:1`, nome: 'SINTETICO', contatos: [{ tipo: 'whatsapp', valor: '5581900000000', confirmado_em: null }], ano: 2026, confirmado_em: null, atualizado_em: '2026-11-21T09:00:00Z' }], total: 1, proximo_cursor: null }), 'aniversariantes', unit, null) as any;
  expect(r.itens[0].contatos).toEqual([{ tipo: 'whatsapp', valor: '5581900000000', confirmado_em: null }]);
  expect([r.itens[0].ano, r.itens[0].confirmado_em, r.itens[0].atualizado_em]).toEqual([2026, null, '2026-11-21T09:00:00Z']);
  expect(r.respondidoEm).toBe('2026-11-22T10:00:00-03:00');
  expect(() => respostaDiretaV2({ ...base('aniversariantes', { itens: [] }), versao: '1.0' }, 'aniversariantes', unit, null)).toThrow();
  expect(() => respostaDiretaV2({ ...base('aniversariantes', { itens: [] }), respondido_em: undefined, gerado_em: '2026-11-22T10:00:00Z' }, 'aniversariantes', unit, null)).toThrow();
});
test('v2 frequência mantém campos E5 e nulls sem inventar taxas', () => {
  const r = respostaDiretaV2(base('frequencia', { dias: 30, periodo: { inicio: '2026-10-23', fim: '2026-11-21' }, cobertura: { estado: 'parcial', motivo: 'sem_geo' },
    regioes: [{ regiao: 'CENTRO', ausentes: 3, taxa: null }], faixas: [{ faixa: '7-14', ausentes: null }], agregados: { ausentes: 5, taxa_retencao: null } }), 'frequencia', unit, null, 30) as any;
  expect(r.dias).toBe(30); expect(r.parcial).toBe(true); expect(r.cobertura).toEqual({ estado: 'parcial', motivo: 'sem_geo' });
  expect(r.regioes).toEqual([{ regiao: 'CENTRO', ausentes: 3, taxa: null }]); expect(r.faixas).toEqual([{ faixa: '7-14', ausentes: null }]);
  expect(r.agregados).toEqual({ ausentes: 5, taxa_retencao: null });
  const vazio = respostaDiretaV2(base('frequencia', { dias: 30, periodo: null, cobertura: null }), 'frequencia', unit, null) as any;
  expect([vazio.regioes, vazio.faixas, vazio.agregados, vazio.cobertura.estado]).toEqual([null, null, null, 'indisponivel']);
  expect(() => respostaDiretaV2(base('frequencia', { dias: 14 }), 'frequencia', unit, null, 30)).toThrow();
  expect(respostaDiretaV2({ ...base('frequencia', {}), status: 'indisponivel' }, 'frequencia', unit, null).estado).toBe('indisponivel');
});
