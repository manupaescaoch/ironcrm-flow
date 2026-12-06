import { assertEquals, assert } from 'jsr:@std/assert@1';
import { consultarCatalogo, montarUrl, podeRevalidarLancamento, statusAposFalha, versaoCatalogo } from './regras.ts';

const cat = (tipo: string, over: Record<string, unknown> = {}) => ({
  id: crypto.randomUUID(), nome: 'SISTEMAS E SOFTWARES', tipo, grupo_dre: 'Fixo', subgrupo_dre: null, natureza: null,
  escopo_unidade: 'all', palavras_chave: ['software'], ativa: null, aliases: null, atualizado_em: null, ...over,
});
const resp = (status: number, body?: unknown, etag = 'W/"v1"') =>
  new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { ETag: etag } });
const lista = (tipo: string, itens = [cat(tipo)]) => ({ versao_cadastro: `h-${tipo}`, somente_leitura: true, unidades: ['setubal'], categorias: itens });
const base = { base: 'https://api.exemplo.com', chave: 'evo_cat_teste', unidade: 'setubal' };

Deno.test('URL usa caminho oficial, unidade e tipo; recusa http e evo-os.app', () => {
  const u = montarUrl('https://api.exemplo.com/', 'setubal', 'expense');
  assertEquals(u.pathname, '/functions/v1/marketing-api/api/v1/financeiro/categorias');
  assertEquals(u.searchParams.get('unidade'), 'setubal');
  assertEquals(montarUrl('https://api.exemplo.com/functions/v1/marketing-api', 'setubal', 'income').pathname, u.pathname);
  let erro = 0;
  try { montarUrl('http://api.exemplo.com', 'setubal', 'expense'); } catch { erro++; }
  try { montarUrl('https://evo-os.app', 'setubal', 'expense'); } catch { erro++; }
  assertEquals(erro, 2);
});

Deno.test('envia x-api-key, aceita 200 e guarda ETag por tipo', async () => {
  const headers: Headers[] = [];
  const r = await consultarCatalogo({ ...base, cursor: {}, fetchFn: async (u, i) => { headers.push(new Headers(i.headers)); return resp(200, lista(u.searchParams.get('tipo')!)); } });
  assertEquals(r.tipo, 'ok');
  assertEquals(headers[0].get('x-api-key'), 'evo_cat_teste');
  assertEquals(headers[0].get('If-None-Match'), null);
  if (r.tipo === 'ok') { assertEquals(r.cursor.expense?.etag, 'W/"v1"'); assertEquals(versaoCatalogo(r.cursor), 'expense:h-expense|income:h-income'); }
});

Deno.test('304 mantém cache e reenvia If-None-Match', async () => {
  let inm = '';
  const r = await consultarCatalogo({ ...base, cursor: { expense: { etag: 'W/"a"', versao: 'x' }, income: { etag: 'W/"b"', versao: 'y' } },
    fetchFn: async (_u, i) => { inm = new Headers(i.headers).get('If-None-Match')!; return resp(304); } });
  assertEquals(inm, 'W/"b"');
  assert(r.tipo === 'ok' && !r.alterado);
});

Deno.test('401/403 bloqueiam; 503, 429 e rede ficam desatualizados com cache', async () => {
  for (const s of [401, 403]) {
    const r = await consultarCatalogo({ ...base, cursor: {}, fetchFn: async () => resp(s, { erro: 'x' }) });
    assertEquals(r.tipo, 'revogado');
    if (r.tipo !== 'ok') assertEquals(statusAposFalha(r, true), 'bloqueado');
  }
  for (const f of [async () => resp(503, { erro: 'x' }), async () => resp(429, { erro: 'x' }), async () => { throw new Error('rede'); }]) {
    const r = await consultarCatalogo({ ...base, cursor: {}, fetchFn: f });
    assertEquals(r.tipo, 'indisponivel');
    if (r.tipo !== 'ok') { assertEquals(statusAposFalha(r, true), 'desatualizado'); assertEquals(statusAposFalha(r, false), 'erro'); }
  }
});

Deno.test('recusa catálogo de outra unidade, tipo trocado ou formato inválido', async () => {
  const casos = [
    (t: string) => lista(t, [cat(t, { escopo_unidade: 'madalena' })]),
    (t: string) => lista(t, [cat(t === 'expense' ? 'income' : 'expense')]),
    (t: string) => ({ ...lista(t), unidades: ['boa_viagem'] }),
    (_t: string) => ({ categorias: 'x' }),
  ];
  for (const c of casos) {
    const r = await consultarCatalogo({ ...base, cursor: {}, fetchFn: async (u) => resp(200, c(u.searchParams.get('tipo')!)) });
    assert(r.tipo === 'invalido' || r.tipo === 'revogado');
  }
});

Deno.test('revalidação de lançamento exige gerência e unidade; admin não precisa de vínculo', () => {
  assertEquals(podeRevalidarLancamento({ gerencia: true, admin: false, vinculado: true, ativo: true }), true);
  assertEquals(podeRevalidarLancamento({ gerencia: true, admin: true, vinculado: false, ativo: true }), true);
  assertEquals(podeRevalidarLancamento({ gerencia: true, admin: false, vinculado: false, ativo: true }), false);
  assertEquals(podeRevalidarLancamento({ gerencia: false, admin: false, vinculado: true, ativo: true }), false);
  assertEquals(podeRevalidarLancamento({ gerencia: true, admin: true, vinculado: true, ativo: false }), false);
});

Deno.test('mesmo nome com tipos diferentes permanece como duas categorias', async () => {
  const r = await consultarCatalogo({ ...base, cursor: {}, fetchFn: async (u) => resp(200, lista(u.searchParams.get('tipo')!)) });
  assert(r.tipo === 'ok');
  if (r.tipo === 'ok') assertEquals(r.itens.expense![0].id === r.itens.income![0].id, false);
});
