import { test, expect } from 'bun:test';
import { CALLBACK, cadastroAutomatico, cifrar, decifrar, iniciar, receber, type Deps, type Pendente } from './protocolo';
import { registrarCliente } from './cadastro';
import { criarHandler } from './handler';

// Synthetic values only; these tests never register a real client or obtain OS tokens.
async function fixture() {
  const chave = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  let pending: Pendente | null = null, consumed = false, saved: unknown = null, exchanges = 0;
  const d: Deps = {
    config: { habilitado: true, cliente: 'cliente-teste', issuer: 'https://os.test/auth', authorize: 'https://os.test/authorize', token: 'https://os.test/token', registration: 'https://os.test/register', revocation: null, scopes: ['test:students.read'], scopesHomologados: true },
    chave, agora: () => 1000,
    sessao: async () => ({ usuario: 'crm-a', sessao: 'sessao-a', unidades: ['unidade-a'], permitido: true }),
    inserir: async p => { pending = p; },
    consumir: async (h, u, s, agora) => {
      if (!pending || consumed || pending.hash !== h || pending.usuario !== u || pending.sessao !== s || pending.expira <= agora) return null;
      consumed = true; return pending;
    },
    trocar: async () => { exchanges++; return { access_token: 'synthetic-only', token_type: 'Bearer', expires_in: 300, scope: 'test:students.read' }; },
    direitos: async () => ({ usuario: 'os-a', unidade: 'os-unidade-a', ativo: true, permitido: true, instinct: false }),
    salvar: async v => { saved = v; },
  };
  const start = await iniciar('unidade-a', d);
  const query = new URL(start.authorize_url).searchParams;
  const body = { state: query.get('state'), code: 'synthetic-code' };
  return { d, query, body, pending: () => pending, saved: () => saved, exchanges: () => exchanges };
}
test('retorno exato e PKCE S256; verifier nunca sai do servidor', async () => {
  const f = await fixture();
  expect(f.query.get('redirect_uri')).toBe('https://ironclub-app.com/oauth/evo-os/callback');
  expect(f.query.get('code_challenge_method')).toBe('S256');
  expect(f.query.has('code_verifier')).toBe(false);
  expect(f.pending()?.hash).not.toBe(f.body.state);
});
test('concessão cifra no servidor e não ativa leitores', async () => {
  const f = await fixture();
  expect(await receber(f.body, f.d)).toEqual({ estado: 'autorizado', leitoresAtivos: false });
  expect(JSON.stringify(f.saved())).not.toContain('synthetic-only');
});
test('state só pode ser usado uma vez', async () => {
  const f = await fixture(); await receber(f.body, f.d);
  await expect(receber(f.body, f.d)).rejects.toThrow('state_invalido');
  expect(f.exchanges()).toBe(1);
});
test('state expirado não troca código', async () => {
  const f = await fixture(); f.d.agora = () => 601001;
  await expect(receber(f.body, f.d)).rejects.toThrow('state_invalido'); expect(f.exchanges()).toBe(0);
});
test('outra sessão do mesmo usuário não consome state', async () => {
  const f = await fixture(); f.d.sessao = async () => ({ usuario: 'crm-a', sessao: 'sessao-b', unidades: ['unidade-a'], permitido: true });
  await expect(receber(f.body, f.d)).rejects.toThrow('state_invalido'); expect(f.exchanges()).toBe(0);
});
test('outro usuário não consome state', async () => {
  const f = await fixture(); f.d.sessao = async () => ({ usuario: 'crm-b', sessao: 'sessao-a', unidades: ['unidade-a'], permitido: true });
  await expect(receber(f.body, f.d)).rejects.toThrow('state_invalido'); expect(f.exchanges()).toBe(0);
});
test('perda de unidade impede autorização', async () => {
  const f = await fixture(); f.d.sessao = async () => ({ usuario: 'crm-a', sessao: 'sessao-a', unidades: [], permitido: true });
  await expect(receber(f.body, f.d)).rejects.toThrow('state_invalido'); expect(f.saved()).toBe(null);
});
test('negativa do usuário consome state sem trocar código', async () => {
  const f = await fixture();
  expect(await receber({ state: f.body.state, error: 'access_denied' }, f.d)).toEqual({ estado: 'recusado', leitoresAtivos: false });
  expect(f.exchanges()).toBe(0);
});
test('escopo financeiro configurado é recusado antes de rede', async () => {
  const f = await fixture(); f.d.config.scopes = ['finance.read'];
  await expect(receber(f.body, f.d)).rejects.toThrow('configuracao_pendente'); expect(f.exchanges()).toBe(0);
});
test('escopo extra concedido não é armazenado', async () => {
  const f = await fixture(); f.d.trocar = async () => ({ access_token: 'synthetic-only', token_type: 'Bearer', expires_in: 300, scope: 'test:students.read finance.read' });
  await expect(receber(f.body, f.d)).rejects.toThrow('concessao_invalida'); expect(f.saved()).toBe(null);
});
test('sem vínculo oficial OS não armazena autorização', async () => {
  const f = await fixture(); f.d.direitos = async () => null;
  await expect(receber(f.body, f.d)).rejects.toThrow('vinculo_pendente'); expect(f.saved()).toBe(null);
});
test('configuração desligada não faz troca', async () => {
  const f = await fixture(); f.d.config.habilitado = false;
  await expect(receber(f.body, f.d)).rejects.toThrow('configuracao_pendente'); expect(f.exchanges()).toBe(0);
});
test('ciphertext não pode ser movido para outra unidade', async () => {
  const f = await fixture(); const v = await cifrar({ access_token: 'synthetic-only' }, f.d.chave, 'crm-a:unidade-a');
  await expect(decifrar(v, f.d.chave, 'crm-a:unidade-b')).rejects.toThrow();
});
test('cadastro automático pede somente callback exato e código', async () => {
  const f = await fixture(); const p = cadastroAutomatico(f.d.config);
  expect(p.redirect_uris).toEqual([CALLBACK]); expect(p.grant_types).toEqual(['authorization_code']); expect(p.scope).toBe('test:students.read');
});
test('cadastro não registra antes de comprovar callback hospedado', async () => {
  const f = await fixture(); let calls = 0;
  await expect(registrarCliente(f.d.config, { callbackComprovado: false, chave: f.d.chave, existente: async () => null, reservar: async () => true,
    registrar: async () => { calls++; return {}; }, salvar: async () => {} })).rejects.toThrow('callback_nao_hospedado');
  expect(calls).toBe(0);
});
test('HTTP sem sessão não acessa dependências', async () => {
  let calls = 0;
  const handle = criarHandler(async () => { calls++; throw new Error('not-called'); });
  const r = await handle(new Request('https://crm.test/retorno', { method: 'POST', headers: { Origin: 'https://ironclub-app.com', 'Content-Type': 'application/json' }, body: '{}' }));
  expect(r.status).toBe(401); expect(calls).toBe(0);
});