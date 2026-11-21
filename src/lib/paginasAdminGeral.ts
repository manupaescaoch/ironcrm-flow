// Páginas restritas ao administrador geral (lista de IDs no servidor: app_config.seguranca_admin_geral_ids).
// A regra real está no servidor; aqui só decidimos menu e rota.
export const PAGINAS_ADMIN_GERAL = [
  '/gestao-operacional',
  '/configuracoes/integracoes',
  '/admin-users',
  '/admin/cronograma-automacoes',
  '/admin/automacoes',
  '/admin/seguranca-propriedade',
  '/backups',
] as const;

export function exigeAdminGeral(path: string): boolean {
  return PAGINAS_ADMIN_GERAL.some((p) => path === p || path.startsWith(p + '/'));
}
