import { supabase } from '@/integrations/supabase/client';

/** Situação da conta em relação ao aviso de propriedade intelectual (calculada no banco). */
export interface StatusTermo {
  admin_geral: boolean;
  modo: string;
  exige_aceite: boolean;
  revogado: boolean;
  termo_versao_id: string | null;
  versao: number | null;
  titulo?: string;
  conteudo?: string;
  aceito_em: string | null;
  unidades_pendentes: string[];
  unidades_revogadas: string[];
  /** Sessão anterior ao encerramento coletivo: a tela manda de volta ao login. */
  sessao_encerrada?: boolean;
}

/**
 * Sai da conta neste aparelho mesmo quando o servidor já encerrou a sessão: nesse caso o
 * signOut devolve "sessão inexistente" e não limpa a sessão guardada, então ela é removida aqui.
 */
export async function sairDesteAparelho(scope: 'global' | 'local' = 'local'): Promise<void> {
  const { error } = await supabase.auth.signOut({ scope }).catch((e: unknown) => ({ error: e }));
  if (!error) return;
  const auth = supabase.auth as unknown as { _removeSession?: () => Promise<void> };
  await auth._removeSession?.().catch(() => undefined);
}

export class ErroSegurancaTermo extends Error {
  constructor(public status: number, public codigo: string) {
    super(codigo);
  }
}

/** Chama a função de segurança do servidor; quem decide permissões é sempre o servidor. */
export async function chamarSegurancaTermo<T = Record<string, unknown>>(acao: string, corpo: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase.functions.invoke('seguranca-termo', { body: { acao, ...corpo } });
  if (error) {
    const resp = (error as { context?: Response }).context;
    let codigo = 'falha';
    let status = 0;
    if (resp && typeof resp.status === 'number') {
      status = resp.status;
      try { codigo = ((await resp.clone().json()) as { error?: string }).error || codigo; } catch { /* sem corpo */ }
    }
    throw new ErroSegurancaTermo(status, codigo);
  }
  return data as T;
}

/** Informa um evento ao servidor sem travar a tela; falhas são ignoradas. */
export function registrarEventoSeguranca(tipo: 'rota_nao_autorizada' | 'exportacao_dados' | 'acesso_suspenso' | 'tentativa_contornar_aviso', detalhes: Record<string, string | number | boolean> = {}) {
  void chamarSegurancaTermo('evento', { tipo, detalhes }).catch(() => undefined);
}

function celulaCsv(valor: unknown): string {
  if (valor === null || valor === undefined) return '';
  const texto = Array.isArray(valor) ? valor.join(' | ') : String(valor);
  const seguro = /^[=+\-@\t\r]/.test(texto) ? `'${texto}` : texto;
  return /[";\n\r]/.test(seguro) ? `"${seguro.replace(/"/g, '""')}"` : seguro;
}

/** CSV (separador ;, com BOM para o Excel) dos registros de aceite, um por linha. */
export function gerarCsvAceites(registros: Array<Record<string, unknown>>, formatarData: (iso: string) => string): string {
  const colunas: Array<[string, (r: Record<string, unknown>) => unknown]> = [
    ['ID do usuário', (r) => r.user_id],
    ['Nome', (r) => r.nome],
    ['E-mail', (r) => r.email],
    ['Unidades', (r) => r.unidades_nomes],
    ['Data e horário do aceite (Recife)', (r) => (typeof r.aceito_em === 'string' ? formatarData(r.aceito_em) : '')],
    ['Endereço IP', (r) => r.ip],
    ['Navegador', (r) => r.user_agent],
    ['Versão do termo', (r) => r.versao],
    ['Título do termo', (r) => r.titulo],
    ['Código de integridade (SHA-256)', (r) => r.conteudo_hash],
    ['Conteúdo integral do termo', (r) => r.conteudo],
  ];
  const linhas = [colunas.map(([t]) => celulaCsv(t)).join(';')];
  for (const r of registros) linhas.push(colunas.map(([, f]) => celulaCsv(f(r))).join(';'));
  return '\uFEFF' + linhas.join('\r\n');
}
