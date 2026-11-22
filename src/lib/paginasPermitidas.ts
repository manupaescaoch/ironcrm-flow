// Restrição opcional de páginas por usuário (tabela user_paginas_permitidas).
// null = sem restrição (acesso normal pelo perfil).
import type { ResultadoLeitura } from './papelUsuario';

export type PaginasStatus = 'carregando' | 'ok' | 'erro';

/** Somente uma consulta bem-sucedida sem registro comprova ausência de restrição. */
export function decidirPaginas(resultado: ResultadoLeitura<unknown>): { paginas: string[] | null; status: PaginasStatus } {
  if (!resultado.ok) return { paginas: [], status: 'erro' };
  if (resultado.valor === null) return { paginas: null, status: 'ok' };
  const row = resultado.valor as { paginas?: unknown };
  if (!Array.isArray(row?.paginas) || !row.paginas.every(p => typeof p === 'string' && p.startsWith('/') && !p.startsWith('//'))) {
    return { paginas: [], status: 'erro' };
  }
  return { paginas: row.paginas, status: 'ok' };
}

/** A autoridade pertence à sessão corrente, inclusive ao voltar para a mesma conta. */
export function criarEscopoAcesso() {
  let userId: string | null = null;
  let versao = 0;
  return {
    trocar(proximo: string | null) { if (proximo !== userId) { userId = proximo; versao++; } },
    invalidar() { versao++; },
    capturar(id: string) { const v = versao; return () => userId === id && v === versao; },
  };
}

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
