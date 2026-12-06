// Catálogo oficial de categorias do EVO OS: busca e prévia de correspondência com categorias legadas.
export interface CategoriaOficial {
  categoria_id: string;
  nome: string;
  tipo: 'income' | 'expense';
  grupo_dre: string | null;
  natureza: string | null;
  palavras_chave: string[];
  aliases: string[] | null;
}

export const TIPO_LABEL: Record<string, string> = { expense: 'Despesa', income: 'Receita' };

/** Um novo lançamento oficial exige resposta bem-sucedida da revalidação ao vivo. */
export function revalidacaoOficialPermiteLancamento(resultado?: string): boolean {
  return resultado === 'atualizado' || resultado === 'sem_alteracao';
}

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();

export function filtrarCategorias(lista: CategoriaOficial[], termo: string): CategoriaOficial[] {
  const t = norm(termo);
  if (!t) return lista;
  return lista.filter((c) => [c.nome, ...(c.palavras_chave ?? []), ...(c.aliases ?? [])].some((x) => norm(x).includes(t)));
}

export type Correspondencia =
  | { legado: string; situacao: 'sugerida'; categoria: CategoriaOficial; contas: number }
  | { legado: string; situacao: 'ambigua'; opcoes: CategoriaOficial[]; contas: number }
  | { legado: string; situacao: 'sem_correspondencia'; contas: number };

/** Só sugere quando nome ou alias coincide exatamente com uma única categoria do mesmo tipo; nunca grava nada. */
export function previaCorrespondencia(legados: Record<string, number>, catalogo: CategoriaOficial[], tipo: 'income' | 'expense'): Correspondencia[] {
  const doTipo = catalogo.filter((c) => c.tipo === tipo);
  return Object.entries(legados).map(([legado, contas]) => {
    const alvo = norm(legado);
    const opcoes = doTipo.filter((c) => [c.nome, ...(c.aliases ?? [])].some((x) => norm(x) === alvo));
    if (opcoes.length === 1) return { legado, situacao: 'sugerida', categoria: opcoes[0], contas };
    if (opcoes.length > 1) return { legado, situacao: 'ambigua', opcoes, contas };
    return { legado, situacao: 'sem_correspondencia', contas };
  });
}
