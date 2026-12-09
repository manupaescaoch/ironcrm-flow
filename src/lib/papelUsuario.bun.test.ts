import { describe, expect, test } from 'bun:test';
import { criarSequencia, decidirPapel, erroDeSessao, lerComTentativas } from './papelUsuario';

const semEspera = { esperar: async () => {} };
const falhaRede = { message: 'TypeError: Failed to fetch' };
const jwtExpirado = { code: 'PGRST301', message: 'JWT expired' };

describe('leitura com tentativas controladas', () => {
  test('3 tentativas no total e depois desiste', async () => {
    let n = 0;
    const r = await lerComTentativas(async () => { n++; return { data: null, error: falhaRede }; }, semEspera);
    expect(n).toBe(3);
    expect(r).toEqual({ ok: false, sessaoExpirada: false });
  });

  test('conexão instável: sucesso na terceira tentativa', async () => {
    let n = 0;
    const r = await lerComTentativas(async () => (++n < 3 ? { data: null, error: falhaRede } : { data: { role: 'admin' }, error: null }), semEspera);
    expect(r).toEqual({ ok: true, valor: { role: 'admin' } });
  });

  test('exceção de rede conta como falha e é tentada de novo', async () => {
    let n = 0;
    const r = await lerComTentativas(async () => { if (++n === 1) throw new Error('offline'); return { data: 1, error: null }; }, semEspera);
    expect(r).toEqual({ ok: true, valor: 1 });
  });

  test('sessão expirada renova uma vez e lê de novo', async () => {
    let n = 0; let renovacoes = 0;
    const r = await lerComTentativas(async () => (++n === 1 ? { data: null, error: jwtExpirado } : { data: 'ok', error: null }),
      { ...semEspera, renovarSessao: async () => { renovacoes++; return true; } });
    expect(renovacoes).toBe(1);
    expect(r).toEqual({ ok: true, valor: 'ok' });
  });

  test('sessão expirada sem renovação possível pede novo login, sem insistir', async () => {
    let n = 0;
    const r = await lerComTentativas(async () => { n++; return { data: null, error: jwtExpirado }; },
      { ...semEspera, renovarSessao: async () => false });
    expect(n).toBe(1);
    expect(r).toEqual({ ok: false, sessaoExpirada: true });
  });

  test('reconhece erros de sessão', () => {
    expect(erroDeSessao({ status: 401 })).toBe(true);
    expect(erroDeSessao({ message: 'JWT expired' })).toBe(true);
    expect(erroDeSessao(falhaRede)).toBe(false);
  });
});

describe('decisão do papel', () => {
  test('falha de comunicação nunca rebaixa o administrador já confirmado', () => {
    expect(decidirPapel({ userId: 'a', role: 'admin' }, 'a', { ok: false, sessaoExpirada: false }))
      .toEqual({ role: 'admin', status: 'ok' });
  });

  test('falha sem papel confirmado mostra erro, nunca usuário comum', () => {
    expect(decidirPapel(null, 'a', { ok: false, sessaoExpirada: false })).toEqual({ role: null, status: 'erro' });
  });

  test('papel confirmado de outra conta não vale para a conta atual', () => {
    expect(decidirPapel({ userId: 'b', role: 'admin' }, 'a', { ok: false, sessaoExpirada: false })).toEqual({ role: null, status: 'erro' });
  });

  test('resposta do servidor sempre prevalece', () => {
    expect(decidirPapel({ userId: 'a', role: 'admin' }, 'a', { ok: true, valor: 'gerente' })).toEqual({ role: 'gerente', status: 'ok' });
  });

  test('sessão expirada pede novo login', () => {
    expect(decidirPapel({ userId: 'a', role: 'admin' }, 'a', { ok: false, sessaoExpirada: true }).status).toBe('sessao_expirada');
  });
});

test('respostas antigas ou fora de ordem são descartadas', () => {
  const seq = criarSequencia();
  const primeira = seq.nova();
  const segunda = seq.nova();
  expect(primeira()).toBe(false);
  expect(segunda()).toBe(true);
  seq.invalidar();
  expect(segunda()).toBe(false);
});

describe('unidade inicial de quem não é admin', () => {
  const setubal = { id: 'setubal' };
  const aflitos = { id: 'aflitos' };

  test('padrão desativada: entra na unidade ativa do próprio vínculo, não fica sem unidade', async () => {
    const { escolherUnidadeInicial } = await import('./papelUsuario');
    const vinculos = [
      { unidade_id: 'madalena', is_default: true },
      { unidade_id: 'setubal', is_default: false },
    ];
    expect(escolherUnidadeInicial([setubal], vinculos, null)).toBe(setubal);
    expect(escolherUnidadeInicial([setubal], vinculos, 'madalena')).toBe(setubal);
  });

  test('unidade salva e padrão ativas continuam valendo; sem unidade ativa, nenhuma', async () => {
    const { escolherUnidadeInicial } = await import('./papelUsuario');
    const vinculos = [{ unidade_id: 'setubal', is_default: true }, { unidade_id: 'aflitos', is_default: false }];
    expect(escolherUnidadeInicial([aflitos, setubal], vinculos, null)).toBe(setubal);
    expect(escolherUnidadeInicial([aflitos, setubal], vinculos, 'aflitos')).toBe(aflitos);
    expect(escolherUnidadeInicial([], [{ unidade_id: 'madalena', is_default: true }], 'madalena')).toBeNull();
  });
});
