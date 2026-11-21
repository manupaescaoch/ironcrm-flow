import { describe, expect, test } from 'bun:test';
import { paginaInicial, paginaPermitida } from './paginasPermitidas';

const soCrmOperacao = ['/crm', '/operacao'];

describe('paginas permitidas por usuário', () => {
  test('usuário restrito abre CRM, ficha do aluno e Operação', () => {
    expect(paginaPermitida('/crm', soCrmOperacao)).toBe(true);
    expect(paginaPermitida('/lead/123', soCrmOperacao)).toBe(true);
    expect(paginaPermitida('/operacao', soCrmOperacao)).toBe(true);
  });
  test('usuário restrito não abre as outras páginas', () => {
    for (const p of ['/dashboard', '/tarefas', '/contas-pagar', '/estoque', '/comissoes', '/indicacoes', '/crmx'])
      expect(paginaPermitida(p, soCrmOperacao)).toBe(false);
  });
  test('troca de senha sempre liberada', () => {
    expect(paginaPermitida('/trocar-senha', soCrmOperacao)).toBe(true);
  });
  test('sem restrição mantém acesso normal', () => {
    expect(paginaPermitida('/dashboard', null)).toBe(true);
    expect(paginaInicial(null)).toBe('/dashboard');
  });
  test('página inicial do usuário restrito é a primeira liberada', () => {
    expect(paginaInicial(soCrmOperacao)).toBe('/crm');
  });
});
