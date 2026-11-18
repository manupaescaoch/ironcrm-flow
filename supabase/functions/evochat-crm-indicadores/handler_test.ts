import { handle } from './index.ts';
import { _resetLimites } from './limites.ts';
const SECRET = 'segredo-de-teste-com-tamanho-suficiente';
const req = (body: unknown, token: string | null = SECRET, method = 'POST') => new Request('http://x', { method, headers: { 'content-type': 'application/json', ...(token ? { 'x-evo-token': token } : {}) }, body: method === 'POST' ? JSON.stringify(body) : undefined });
const semBanco = new Proxy({}, { get() { throw new Error('não deveria consultar o banco'); } });
const eq = (a: unknown, b: unknown) => { if (a !== b) throw new Error(`esperado ${b}, obtido ${a}`); };
const ok = { modo: 'indicadores', unidade: 'setubal', recorte: { tipo: 'dia' } };

Deno.test('acesso: sem chave configurada responde 503 sem consultar', async () => eq((await handle(req(ok), semBanco, new Date(), undefined)).status, 503));
Deno.test('acesso: sem token e token errado → 401', async () => {
  eq((await handle(req(ok, null), semBanco, new Date(), SECRET)).status, 401);
  eq((await handle(req(ok, 'errado'), semBanco, new Date(), SECRET)).status, 401);
});
Deno.test('acesso: GET → 405', async () => eq((await handle(req(null, SECRET, 'GET'), semBanco, new Date(), SECRET)).status, 405));
Deno.test('validação: corpo inválido → 400 sem consultar', async () => {
  _resetLimites();
  for (const b of [{}, { ...ok, unidade: 'aflitos' }, { ...ok, extra: 1 }, { ...ok, corte: '25:00' }, { modo: 'cruzamento', itens: [] }, { modo: 'cruzamento', itens: Array.from({ length: 201 }, () => ({ telefone: '81999990000' })) }, { modo: 'cruzamento', itens: [{ crm_lead_id: 'nao-uuid' }] }]) {
    eq((await handle(req(b), semBanco, new Date(), SECRET)).status, 400);
  }
});
Deno.test('limite: 31ª requisição no minuto → 429', async () => {
  _resetLimites();
  const bad = { modo: 'x' };
  for (let i = 0; i < 30; i++) await handle(req(bad), semBanco, new Date(1_000_000), SECRET);
  const r = await handle(req(bad), semBanco, new Date(1_000_000), SECRET);
  eq(r.status, 429); eq(!!r.headers.get('Retry-After'), true);
});
