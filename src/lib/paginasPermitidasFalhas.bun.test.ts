import { expect, test } from 'bun:test';
import { criarEscopoAcesso, decidirPaginas, paginaPermitida } from './paginasPermitidas';

test('falha de comunicação nunca comprova ausência de restrições', () => {
  const r = decidirPaginas({ ok: false, sessaoExpirada: false });
  expect(r.status).toBe('erro');
  expect(paginaPermitida('/crm', r.paginas)).toBe(false);
  expect(paginaPermitida('/admin/users', r.paginas)).toBe(false);
});
test('somente ausência de registro confirmada libera acesso normal pelo perfil', () => {
  expect(decidirPaginas({ ok: true, valor: null })).toEqual({ paginas: null, status: 'ok' });
  expect(decidirPaginas({ ok: true, valor: { paginas: null } }).status).toBe('erro');
});
test('leitura confirmada preserva páginas legítimas sem conceder outras', () => {
  const r = decidirPaginas({ ok: true, valor: { paginas: ['/crm', '/operacao'] } });
  expect(r.status).toBe('ok');
  expect(paginaPermitida('/crm', r.paginas)).toBe(true);
  expect(paginaPermitida('/contas-pagar', r.paginas)).toBe(false);
});
test('resposta anterior ao logout não recupera autoridade ao voltar à mesma conta', () => {
  const escopo = criarEscopoAcesso();
  escopo.trocar('conta-a');
  const antiga = escopo.capturar('conta-a');
  expect(antiga()).toBe(true);
  escopo.trocar(null);
  expect(antiga()).toBe(false);
  escopo.trocar('conta-a');
  expect(antiga()).toBe(false);
  expect(escopo.capturar('conta-a')()).toBe(true);
});
test('troca de usuário e nova tentativa descartam leituras anteriores', () => {
  const escopo = criarEscopoAcesso();
  escopo.trocar('conta-a');
  const a = escopo.capturar('conta-a');
  escopo.trocar('conta-b');
  expect(a()).toBe(false);
  const b = escopo.capturar('conta-b');
  escopo.invalidar();
  expect(b()).toBe(false);
});