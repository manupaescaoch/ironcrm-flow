// Regras puras da consulta ao catálogo oficial de categorias do EVO OS (somente leitura).
import { z } from 'npm:zod@3';

export const TIPOS = ['expense', 'income'] as const;
export type Tipo = (typeof TIPOS)[number];
const CAMINHO_API = '/functions/v1/marketing-api';

const Natureza = z.enum(['receita', 'despesa', 'ativo', 'passivo', 'transferencia', 'aporte', 'emprestimo']);
export const CategoriaItem = z.object({
  id: z.string().uuid(),
  nome: z.string().min(1),
  tipo: z.enum(TIPOS),
  grupo_dre: z.string().nullable(),
  subgrupo_dre: z.string().nullable(),
  natureza: Natureza.nullable(),
  escopo_unidade: z.string(),
  palavras_chave: z.array(z.string()),
  ativa: z.boolean().nullable(),
  aliases: z.array(z.string()).nullable(),
  atualizado_em: z.string().nullable(),
});
export type Categoria = z.infer<typeof CategoriaItem>;
const Lista = z.object({
  versao_cadastro: z.string().min(1),
  somente_leitura: z.boolean().optional(),
  unidades: z.array(z.string()).optional(),
  categorias: z.array(CategoriaItem),
});

export type Cursor = Partial<Record<Tipo, { etag: string; versao: string }>>;
export type Resultado =
  | { tipo: 'ok'; itens: Partial<Record<Tipo, Categoria[]>>; cursor: Cursor; alterado: boolean }
  | { tipo: 'revogado'; motivo: string }
  | { tipo: 'indisponivel'; motivo: string }
  | { tipo: 'invalido'; motivo: string };

export function montarUrl(base: string, unidade: string, tipo: Tipo): URL {
  const u = new URL(base.trim());
  if (u.protocol !== 'https:') throw new Error('A URL oficial precisa ser HTTPS');
  if (u.hostname === 'evo-os.app' || u.hostname.endsWith('.evo-os.app')) throw new Error('evo-os.app não é o host da API');
  const raiz = u.pathname.replace(/\/+$/, '');
  const prefixo = raiz.endsWith(CAMINHO_API) ? raiz : `${raiz}${CAMINHO_API}`;
  const url = new URL(`${u.origin}${prefixo}/api/v1/financeiro/categorias`);
  url.searchParams.set('unidade', unidade);
  url.searchParams.set('tipo', tipo);
  return url;
}

type FetchFn = (url: URL, init: RequestInit) => Promise<Response>;

export async function consultarCatalogo(o: {
  base: string; chave: string; unidade: string; cursor: Cursor; fetchFn?: FetchFn; timeoutMs?: number;
}): Promise<Resultado> {
  const fetchFn = o.fetchFn ?? ((u, i) => fetch(u, i));
  const itens: Partial<Record<Tipo, Categoria[]>> = {};
  const cursor: Cursor = { ...o.cursor };
  let alterado = false;
  for (const tipo of TIPOS) {
    let url: URL;
    try { url = montarUrl(o.base, o.unidade, tipo); } catch (e) { return { tipo: 'invalido', motivo: (e as Error).message }; }
    const headers: Record<string, string> = { 'x-api-key': o.chave, accept: 'application/json' };
    const anterior = o.cursor[tipo];
    if (anterior?.etag) headers['If-None-Match'] = anterior.etag;
    let res: Response;
    try {
      res = await fetchFn(url, { method: 'GET', headers, signal: AbortSignal.timeout(o.timeoutMs ?? 15000) });
    } catch {
      return { tipo: 'indisponivel', motivo: 'API do EVO OS sem resposta' };
    }
    if (res.status === 304) {
      await res.body?.cancel();
      if (!anterior) return { tipo: 'invalido', motivo: 'Resposta 304 sem cache anterior' };
      continue;
    }
    if (res.status === 401 || res.status === 403) {
      await res.body?.cancel();
      return { tipo: 'revogado', motivo: res.status === 401 ? 'Chave recusada ou revogada' : 'Sem autorização para esta unidade' };
    }
    if (res.status === 429 || res.status >= 500) {
      await res.body?.cancel();
      return { tipo: 'indisponivel', motivo: `EVO OS indisponível (${res.status})` };
    }
    if (res.status !== 200) {
      await res.body?.cancel();
      return { tipo: 'invalido', motivo: `Resposta inesperada (${res.status})` };
    }
    const p = Lista.safeParse(await res.json().catch(() => null));
    if (!p.success) return { tipo: 'invalido', motivo: 'Formato do catálogo fora da especificação' };
    if (p.data.somente_leitura === false) return { tipo: 'invalido', motivo: 'API não declarou somente leitura' };
    if (p.data.unidades && !p.data.unidades.includes(o.unidade)) return { tipo: 'revogado', motivo: 'Credencial sem escopo para esta unidade' };
    const fora = p.data.categorias.find((c) => c.tipo !== tipo || (c.escopo_unidade !== 'all' && c.escopo_unidade !== o.unidade));
    if (fora) return { tipo: 'invalido', motivo: 'Catálogo contém categoria fora do escopo pedido' };
    itens[tipo] = p.data.categorias;
    cursor[tipo] = { etag: res.headers.get('ETag') ?? '', versao: p.data.versao_cadastro };
    alterado = true;
  }
  return { tipo: 'ok', itens, cursor, alterado };
}

/** Status após falha: revogação bloqueia; indisponibilidade mantém o último cache válido como desatualizado. */
export function statusAposFalha(r: Exclude<Resultado, { tipo: 'ok' }>, temCache: boolean): 'bloqueado' | 'desatualizado' | 'erro' {
  if (r.tipo === 'revogado') return 'bloqueado';
  if (r.tipo === 'indisponivel' && temCache) return 'desatualizado';
  return 'erro';
}

export function versaoCatalogo(c: Cursor): string {
  return TIPOS.map((t) => `${t}:${c[t]?.versao ?? '-'}`).join('|');
}

/** Revalidação de lançamento segue a mesma gerência e o mesmo vínculo de unidade do Contas a Pagar. */
export function podeRevalidarLancamento(o: { gerencia: boolean; admin: boolean; vinculado: boolean; ativo: boolean }): boolean {
  return o.gerencia && o.ativo && (o.admin || o.vinculado);
}
