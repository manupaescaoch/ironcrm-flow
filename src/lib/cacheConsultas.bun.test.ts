import { test, expect } from 'bun:test';
import { CacheRetratos, chaveEscopo, criarLimitador, leituraAgregadaLigada, modulosLigados, IDADE_MAXIMA_MS, INTERVALO_ATUALIZACAO_MANUAL_MS } from './cacheConsultas';

const U1 = 'user-1', U2 = 'user-2', SET = 'unit-setubal', MAD = 'unit-madalena';

test('retrato de um usuário nunca aparece para outro usuário', () => {
  const c = new CacheRetratos();
  c.salvar(chaveEscopo(U1, 'dashboard', SET, ['2026-11-01', '2026-11-30']), { total: 10 });
  expect(c.ler(chaveEscopo(U2, 'dashboard', SET, ['2026-11-01', '2026-11-30']))).toBeNull();
});

test('retrato de uma unidade nunca aparece em outra', () => {
  const c = new CacheRetratos();
  c.salvar(chaveEscopo(U1, 'dashboard', SET, ['2026-11-01', '2026-11-30']), { total: 10 });
  expect(c.ler(chaveEscopo(U1, 'dashboard', MAD, ['2026-11-01', '2026-11-30']))).toBeNull();
});

test('trocar o período usa outro retrato', () => {
  const c = new CacheRetratos();
  c.salvar(chaveEscopo(U1, 'dashboard', SET, ['2026-11-01', '2026-11-30']), { total: 10 });
  expect(c.ler(chaveEscopo(U1, 'dashboard', SET, ['2026-10-01', '2026-10-31']))).toBeNull();
  expect(c.ler<{ total: number }>(chaveEscopo(U1, 'dashboard', SET, ['2026-11-01', '2026-11-30']))?.dados.total).toBe(10);
});

test('escopo sem usuário ou sem unidade é recusado', () => {
  expect(() => chaveEscopo('', 'dashboard', SET, [])).toThrow();
  expect(() => chaveEscopo(U1, 'dashboard', '', [])).toThrow();
});

test('retrato com mais de 30 minutos não é mostrado', () => {
  let agora = 1_000_000;
  const c = new CacheRetratos(() => agora);
  const k = chaveEscopo(U1, 'dashboard', SET, ['a']);
  c.salvar(k, 1);
  agora += IDADE_MAXIMA_MS;
  expect(c.ler(k)).not.toBeNull();
  agora += 1;
  expect(c.ler(k)).toBeNull();
});

test('gravação na unidade apaga só os retratos daquela unidade', () => {
  const c = new CacheRetratos();
  const kSet = chaveEscopo(U1, 'dashboard', SET, ['a']);
  const kSet2 = chaveEscopo(U2, 'dashboard', SET, ['b']);
  const kMad = chaveEscopo(U1, 'dashboard', MAD, ['a']);
  c.salvar(kSet, 1); c.salvar(kSet2, 2); c.salvar(kMad, 3);
  c.invalidar('dashboard', SET);
  expect(c.ler(kSet)).toBeNull();
  expect(c.ler(kSet2)).toBeNull();
  expect(c.ler(kMad)).not.toBeNull();
});

test('limpar apaga tudo (saída ou troca de conta)', () => {
  const c = new CacheRetratos();
  c.salvar(chaveEscopo(U1, 'dashboard', SET, ['a']), 1);
  c.limpar();
  expect(c.tamanho).toBe(0);
});

test('guarda no máximo o limite de retratos, descartando os mais antigos', () => {
  const c = new CacheRetratos(Date.now, IDADE_MAXIMA_MS, 3);
  for (let i = 0; i < 5; i++) c.salvar(chaveEscopo(U1, 'dashboard', SET, [i]), i);
  expect(c.tamanho).toBe(3);
  expect(c.ler(chaveEscopo(U1, 'dashboard', SET, [0]))).toBeNull();
  expect(c.ler(chaveEscopo(U1, 'dashboard', SET, [4]))).not.toBeNull();
});

test('"Atualizar agora" aceita um clique a cada 15 segundos', () => {
  let agora = 0;
  const l = criarLimitador(INTERVALO_ATUALIZACAO_MANUAL_MS, () => agora);
  expect(l.tentar().ok).toBe(true);
  agora = 14_999;
  const r = l.tentar();
  expect(r.ok).toBe(false);
  if (!r.ok) expect(r.esperaMs).toBe(1);
  agora = 15_000;
  expect(l.tentar().ok).toBe(true);
});

test('chave do servidor: só true explícito liga; qualquer outra coisa deixa desligado', () => {
  expect(modulosLigados({ dashboard: true }).has('dashboard')).toBe(true);
  expect(modulosLigados({ dashboard: 'true' }).has('dashboard')).toBe(false);
  expect(modulosLigados({ dashboard: false }).has('dashboard')).toBe(false);
  expect(modulosLigados(null).size).toBe(0);
  expect(modulosLigados(['dashboard']).size).toBe(0);
});

test('chave do servidor liga Gestão Operacional separadamente do Dashboard', () => {
  expect([...modulosLigados({ dashboard: true })]).toEqual(['dashboard']);
  expect(modulosLigados({ gestao_operacional: true }).has('gestao_operacional')).toBe(true);
  expect(modulosLigados({ gestao_operacional: 'sim' }).has('gestao_operacional')).toBe(false);
});

test('invalidar o Dashboard não apaga o retrato da Gestão Operacional', () => {
  const c = new CacheRetratos();
  const kG = chaveEscopo(U1, 'gestao_operacional', 'todas', ['2026-11']);
  c.salvar(kG, [{ unidade: 'x' }]);
  c.salvar(chaveEscopo(U1, 'dashboard', SET, ['a']), { total: 1 });
  c.invalidar('dashboard');
  expect(c.ler(kG)).not.toBeNull();
  c.invalidar('gestao_operacional');
  expect(c.ler(kG)).toBeNull();
});

test('leitura somada da Gestão Operacional: ligada por padrão, desligada só com false explícito', () => {
  expect(leituraAgregadaLigada(null, 'gestao_operacional_agregado')).toBe(true);
  expect(leituraAgregadaLigada({ dashboard: true }, 'gestao_operacional_agregado')).toBe(true);
  expect(leituraAgregadaLigada({ gestao_operacional_agregado: false }, 'gestao_operacional_agregado')).toBe(false);
  expect(leituraAgregadaLigada({ gestao_operacional_agregado: 'false' }, 'gestao_operacional_agregado')).toBe(true);
});
