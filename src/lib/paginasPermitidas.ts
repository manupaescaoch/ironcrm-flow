// Restrição opcional de páginas por usuário (tabela user_paginas_permitidas).
// null = sem restrição (acesso normal pelo perfil).

const SEMPRE_LIBERADAS = ['/trocar-senha'];

// Páginas internas que fazem parte de uma página liberada.
const SUBPAGINAS: Record<string, string[]> = {
  '/crm': ['/lead'],
};

const casa = (path: string, base: string) => path === base || path.startsWith(base + '/');

export function paginaPermitida(path: string, paginas: string[] | null): boolean {
  if (paginas === null) return true;
  if (SEMPRE_LIBERADAS.some((p) => casa(path, p))) return true;
  return paginas.some((p) => casa(path, p) || (SUBPAGINAS[p] ?? []).some((s) => casa(path, s)));
}

export function paginaInicial(paginas: string[] | null): string {
  if (paginas === null || paginas.length === 0) return '/dashboard';
  return paginas[0];
}
