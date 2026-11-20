import { describe, expect, test } from 'bun:test';
import {
  detalhesSeguros, eventoNavegadorValido, exportacaoAnormal, ipDoCliente, lerPedidoControle,
} from './segurancaTermoRegras.ts';

describe('aviso de propriedade intelectual — regras do servidor', () => {
  test('abrir DevTools/F12/inspecionar não é aceito como evento', () => {
    expect(eventoNavegadorValido('devtools_aberto')).toBe(false);
    expect(eventoNavegadorValido('f12')).toBe(false);
    expect(eventoNavegadorValido('inspecionar_elemento')).toBe(false);
    expect(eventoNavegadorValido('exportacao_dados')).toBe(true);
  });

  test('5 exportações em uma hora viram alerta; 4 não', () => {
    expect(exportacaoAnormal(4)).toBe(false);
    expect(exportacaoAnormal(5)).toBe(true);
  });

  test('IP vem do proxy e rejeita valores inválidos', () => {
    expect(ipDoCliente(new Headers({ 'x-forwarded-for': '200.1.2.3, 10.0.0.1' }))).toBe('200.1.2.3');
    expect(ipDoCliente(new Headers({ 'x-forwarded-for': '<script>' }))).toBeNull();
    expect(ipDoCliente(new Headers())).toBeNull();
  });

  test('controle exige escopo, ação e alvo válidos', () => {
    const alvo = 'f3d048da-31d7-48df-b1f1-7e2a809c9a9a';
    expect(lerPedidoControle({ escopo: 'unidade', acao_controle: 'revogar', alvo })?.acao).toBe('revogar');
    expect(lerPedidoControle({ escopo: 'grupo', acao_controle: 'revogar', alvo })).toBeNull();
    expect(lerPedidoControle({ escopo: 'usuario', acao_controle: 'apagar', alvo })).toBeNull();
    expect(lerPedidoControle({ escopo: 'usuario', acao_controle: 'liberar', alvo: 'x' })).toBeNull();
  });

  test('detalhes do navegador descartam objetos e chaves estranhas', () => {
    expect(detalhesSeguros({ rota: '/admin-users', 'x-y': 1, aninhado: { a: 1 }, total: 3 })).toEqual({ rota: '/admin-users', total: 3 });
  });
});
