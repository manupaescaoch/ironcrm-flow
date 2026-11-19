import { handle } from './index.ts';
import { comRegistro, type RegistroChamada } from './registro.ts';
import { _resetLimites } from './limites.ts';
import { UNIDADES } from './unidades.ts';

const SECRET = 'segredo-de-teste-com-tamanho-suficiente';
const eq = (a: unknown, b: unknown, m = '') => { if (a !== b) throw new Error(`${m} esperado ${b}, obtido ${a}`); };

// Banco falso: toda consulta devolve vazio; unidades devolve as três oficiais.
function bancoFalso(inserts: unknown[] = []) {
  const consulta = (tabela: string) => {
    const resultado = tabela === 'unidades'
      ? { data: Object.values(UNIDADES).map((id) => ({ id, nome: id })), error: null, count: 3 }
      : { data: [], error: null, count: 0 };
    const q: any = new Proxy({}, {
      get(_t, k) {
        if (k === 'then') return (ok: any, err: any) => Promise.resolve(resultado).then(ok, err);
        if (k === 'insert') return (row: unknown) => { inserts.push(row); return Promise.resolve({ error: null }); };
        return () => q;
      },
    });
    return q;
  };
  return { from: consulta };
}

async function chamar(body: unknown, token: string | null, method = 'POST') {
  const registros: RegistroChamada[] = [];
  const tarefas: Promise<unknown>[] = [];
  const admin = bancoFalso();
  const req = new Request('http://x', { method, headers: { 'content-type': 'application/json', ...(token !== null ? { 'x-evo-token': token } : {}) }, body: method === 'POST' ? JSON.stringify(body) : undefined });
  const corpoAntes = { status: 0, texto: '' };
  const res = await comRegistro(req, admin, (r) => handle(r, admin, new Date('2026-11-19T15:00:00Z'), SECRET), {
    registrar: async (r) => { registros.push(r); },
    agendar: (p) => tarefas.push(p),
  });
  corpoAntes.status = res.status; corpoAntes.texto = await res.text();
  await Promise.all(tarefas);
  eq(registros.length, 1, 'um registro por chamada');
  const r = registros[0];
  eq(JSON.stringify(r).includes(SECRET), false, 'nunca grava a chave');
  if (token) eq(JSON.stringify(r).includes(token), false, 'nunca grava o token enviado');
  eq(r.integracao, 'evochat-crm-indicadores');
  eq(typeof r.requisicao_id === 'string' && r.requisicao_id.length === 36, true, 'id único');
  eq(r.duracao_ms >= 0, true);
  return { r, res: corpoAntes };
}

const IND = { modo: 'indicadores', unidade: 'setubal', recorte: { tipo: 'mes_atual' } };
const CRZ = { modo: 'cruzamento', itens: [{ telefone: '81999999999', unidade: 'setubal' }] };

Deno.test('registro: sem chave → 401 recusada/sem_chave, modo lido do pedido', async () => {
  _resetLimites();
  const { r, res } = await chamar(IND, null);
  eq(res.status, 401); eq(res.texto, '{"error":"unauthorized"}', 'resposta igual à de antes');
  eq(r.token_presente, false); eq(r.autenticacao, 'recusada'); eq(r.motivo, 'sem_chave'); eq(r.modo, 'indicadores'); eq(r.status_http, 401);
});
Deno.test('registro: cabeçalho vazio conta como sem chave', async () => {
  const { r } = await chamar(IND, '   ');
  eq(r.token_presente, false); eq(r.motivo, 'sem_chave');
});
Deno.test('registro: chave incorreta → 401 recusada/chave_incorreta', async () => {
  const { r, res } = await chamar(CRZ, 'chave-errada-qualquer');
  eq(res.status, 401); eq(r.token_presente, true); eq(r.autenticacao, 'recusada'); eq(r.motivo, 'chave_incorreta'); eq(r.modo, 'cruzamento');
});
Deno.test('registro: chave correta indicadores → 200 autorizada sem motivo', async () => {
  _resetLimites();
  const { r, res } = await chamar(IND, SECRET);
  eq(res.status, 200); eq(r.autenticacao, 'autorizada'); eq(r.motivo, null); eq(r.modo, 'indicadores'); eq(r.status_http, 200);
});
Deno.test('registro: chave correta cruzamento → 200 autorizada', async () => {
  const { r, res } = await chamar(CRZ, SECRET);
  eq(res.status, 200); eq(r.autenticacao, 'autorizada'); eq(r.modo, 'cruzamento');
});
Deno.test('registro: motivos categorizados de 400/405 e modo desconhecido', async () => {
  _resetLimites();
  eq((await chamar({ modo: 'outra_coisa' }, SECRET)).r.motivo, 'parametros_invalidos');
  eq((await chamar({ modo: 'outra_coisa' }, SECRET)).r.modo, 'outro');
  eq((await chamar({ ...IND, recorte: { tipo: 'personalizado', inicio: '2026-11-10', fim: '2026-11-01' } }, SECRET)).r.motivo, 'periodo_invalido');
  const get = await chamar(null, SECRET, 'GET');
  eq(get.r.status_http, 405); eq(get.r.motivo, 'metodo_nao_permitido'); eq(get.r.modo, null);
});
Deno.test('registro: falha ao gravar não muda a resposta', async () => {
  _resetLimites();
  const admin = bancoFalso();
  const tarefas: Promise<unknown>[] = [];
  const req = new Request('http://x', { method: 'POST', headers: { 'x-evo-token': SECRET }, body: JSON.stringify(IND) });
  const res = await comRegistro(req, admin, (r) => handle(r, admin, new Date('2026-11-19T15:00:00Z'), SECRET), {
    registrar: () => Promise.reject(new Error('banco fora')), agendar: (p) => tarefas.push(p),
  });
  await Promise.all(tarefas);
  eq(res.status, 200);
});
