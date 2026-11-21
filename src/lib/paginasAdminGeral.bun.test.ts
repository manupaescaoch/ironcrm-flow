import { describe, expect, test } from 'bun:test';
import { exigeAdminGeral } from './paginasAdminGeral';

describe('páginas só do administrador geral', () => {
  test('Gestão da Rede, Integrações, Usuários, Automações, Segurança e PI e Backup exigem administrador geral', () => {
    for (const p of ['/gestao-operacional', '/configuracoes/integracoes/telegram', '/admin-users', '/admin/cronograma-automacoes', '/admin/automacoes', '/admin/seguranca-propriedade', '/backups']) {
      expect(exigeAdminGeral(p)).toBe(true);
    }
  });
  test('páginas comerciais e operacionais continuam liberadas pelo perfil', () => {
    for (const p of ['/dashboard', '/crm', '/operacao', '/operacional', '/contas-pagar', '/admin/whatsapp-comercial', '/backups-antigos']) {
      expect(exigeAdminGeral(p)).toBe(false);
    }
  });
});
