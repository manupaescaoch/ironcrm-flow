// Núcleo do backup completo do CRM: paginação sem limite de 1.000 linhas,
// conferência origem × exportação por tabela e manifesto de integridade.
// Sem dependências de rede: o acesso a banco/armazenamento é injetado,
// o que permite testar com dados fictícios sem tocar em produção.

export interface TableSpec {
  name: string;
  pk: string[];
}

/** Chaves primárias diferentes de `id`. */
const PK_OVERRIDES: Record<string, string[]> = {
  unidade_whatsapp_config: ['unidade_id'],
  fu_transicao_config: ['unidade_id', 'familia'],
  fu_transicao_homologacoes: ['unidade_id', 'substituto'],
  user_paginas_permitidas: ['user_id'],
};

/** Tabelas do CRM, em ordem de restauração (pais antes dos filhos, pelas chaves estrangeiras). */
export const CRM_TABLES: TableSpec[] = [
  'agentes_atendimento', 'agentes_atendimento_versoes', 'anamneses_experimental', 'cancelamento_solicitacoes',
  'encerramento_coordenador_respostas', 'encerramento_horario_respostas', 'encerramento_tecnico_respostas',
  'encerramento_turno_respostas', 'formulario_envios_log', 'formulario_grupos_whatsapp', 'formulario_lembretes',
  'fu_transicao_config_historico', 'integracoes', 'investimentos_marketing', 'operacional_pendencias',
  'resumo_semanal_pendentes', 'reuniao_comentarios', 'reunioes', 'reunioes_encaminhamentos',
  'rotina_webhook_auditoria', 'telegram_detected_chats', 'telegram_message_logs', 'telegram_users',
  'unidade_whatsapp_config', 'unidades', 'user_profiles', 'user_roles', 'user_unidades', 'user_paginas_permitidas', 'whatsapp_envios_log',
  'whatsapp_idempotencia', 'agente_atendimentos', 'agente_mensagens', 'cancelamento_observacoes',
  'cronograma_funcionarios', 'encerramento_tecnico_historico', 'escala', 'forecast_cenarios', 'forecast_metas',
  'forecast_premissas', 'forecast_realizado', 'forecast_semanal', 'formularios', 'fornecedores',
  'fu_transicao_config', 'fu_transicao_homologacoes', 'gestao_lancamentos_semanais', 'gestao_metas', 'insumos',
  'leads', 'movimentacoes_estoque', 'nps_respostas', 'profile_admin_notes', 'relatorio_diario_comercial_respostas',
  'relatorio_gerencial_zn', 'reuniao_anexos', 'rotinas', 'telegram_convites_whatsapp', 'telegram_funcionarios',
  'telegram_groups', 'whatsapp_conversations', 'whatsapp_messages', 'contato_execucoes', 'cronograma_atividades',
  'cronograma_atividades_historico', 'estoque_interno', 'follow_ups', 'formulario_campos', 'formulario_respostas',
  'interacoes', 'nps_notificacoes_log', 'ops_execucoes', 'ops_notificacoes', 'pagamentos_mensais',
  'rotina_atividades', 'rotina_execucoes', 'rotina_notificacoes', 'tasks', 'cronograma_envios',
  'experimental_presenca_telegram', 'fu_transicao_eventos', 'ops_anexos', 'ops_comentarios', 'task_comments',
  'task_history', 'task_notifications', 'task_subtasks',
].map((name) => ({ name, pk: PK_OVERRIDES[name] ?? ['id'] }));

/** Tabelas fora do backup do CRM, com o motivo. */
export const EXCLUDED_TABLES: Record<string, string> = {
  app_config: 'credenciais internas de automação',
  btg_dda_conexoes: 'credenciais bancárias',
  btg_dda_oauth_estados: 'credenciais bancárias',
  telegram_connection_tokens: 'tokens de vínculo',
  ops_push_subscriptions: 'chaves de notificação dos aparelhos',
  transacoes_bancarias_evo_os: 'módulo financeiro independente',
};
/** Visões calculadas a partir das tabelas exportadas (não guardam dados próprios). */
const DERIVED_VIEWS = new Set(['v_operacional_atendimentos']);

export function exclusionReason(table: string): string | null {
  if (EXCLUDED_TABLES[table]) return EXCLUDED_TABLES[table];
  if (DERIVED_VIEWS.has(table)) return 'visão derivada';
  if (table.startsWith('folha_')) return 'folha de pagamento (acesso restrito, módulo independente)';
  if (table.startsWith('contas_pagar')) return 'contas a pagar (módulo financeiro independente)';
  return null;
}

export interface BackupIO {
  /** Contagem exata na origem. */
  countRows(table: string): Promise<number>;
  /** Uma página ordenada pela chave primária, intervalo inclusivo [from, to]. */
  fetchPage(table: string, orderBy: string[], from: number, to: number): Promise<Record<string, unknown>[]>;
  upload(path: string, body: string, contentType: string): Promise<void>;
  download(path: string): Promise<Uint8Array>;
  /** Tabelas existentes na origem; null quando a listagem não está disponível. */
  listTables(): Promise<string[] | null>;
}

export interface TableResult {
  tabela: string;
  arquivo: string;
  origem: number;
  exportados: number;
  bytes: number;
  sha256: string;
  tentativas: number;
  ok: boolean;
  erro?: string;
}

export interface BackupOutcome {
  status: 'concluido' | 'falhou';
  pasta: string;
  manifesto: string;
  tabelas: TableResult[];
  erros: string[];
  verificacaoTabelasNovas: 'ok' | 'indisponivel';
  totalRegistros: number;
  leads: Record<string, unknown>[];
  interacoes: Record<string, unknown>[];
}

export const PAGE_SIZE = 1000;
const MAX_ATTEMPTS = 2;
const MAX_PAGES = 10_000;

export async function sha256Hex(data: string | Uint8Array): Promise<string> {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data;
  const digest = await crypto.subtle.digest('SHA-256', bytes as BufferSource);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Lê todas as linhas, página a página, até uma página vazia (independe do limite do servidor). */
export async function fetchAllRows(io: BackupIO, spec: TableSpec, pageSize = PAGE_SIZE) {
  const rows: Record<string, unknown>[] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const from = rows.length;
    const batch = await io.fetchPage(spec.name, spec.pk, from, from + pageSize - 1);
    if (batch.length === 0) return rows;
    for (const r of batch) rows.push(r);
  }
  throw new Error('limite de páginas atingido');
}

function keyOf(row: Record<string, unknown>, pk: string[]): string {
  return JSON.stringify(pk.map((c) => row[c] ?? null));
}

async function exportTable(io: BackupIO, spec: TableSpec, folder: string, exportedAt: string) {
  const arquivo = `${folder}/tabelas/${spec.name}.json`;
  let last: TableResult = { tabela: spec.name, arquivo, origem: 0, exportados: 0, bytes: 0, sha256: '', tentativas: 0, ok: false };
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const before = await io.countRows(spec.name);
      const rows = await fetchAllRows(io, spec);
      const after = await io.countRows(spec.name);
      const unique = new Set(rows.map((r) => keyOf(r, spec.pk))).size;
      const base = { ...last, origem: after, exportados: rows.length, tentativas: attempt };
      if (unique !== rows.length) { last = { ...base, erro: 'chaves duplicadas na exportação' }; continue; }
      if (before !== after || rows.length !== after) {
        last = { ...base, erro: `origem ${after} × exportados ${rows.length}` };
        continue;
      }
      const body = JSON.stringify({ tabela: spec.name, chave_primaria: spec.pk, total: rows.length, exportado_em: exportedAt, registros: rows });
      const sha256 = await sha256Hex(body);
      await io.upload(arquivo, body, 'application/json');
      const stored = await io.download(arquivo);
      const storedSha = await sha256Hex(stored);
      if (storedSha !== sha256) { last = { ...base, erro: 'arquivo gravado difere do exportado' }; continue; }
      return { result: { ...base, bytes: stored.byteLength, sha256, ok: true } as TableResult, rows };
    } catch (e) {
      last = { ...last, tentativas: attempt, ok: false, erro: e instanceof Error ? e.message.slice(0, 200) : 'erro desconhecido' };
    }
  }
  return { result: { ...last, ok: false }, rows: null };
}

export async function runFullBackup(io: BackupIO, opts: { date: string; runStamp: string; tables?: TableSpec[] }): Promise<BackupOutcome> {
  const tables = opts.tables ?? CRM_TABLES;
  const pasta = `completo/${opts.date}/${opts.runStamp}`;
  const manifesto = `${pasta}/MANIFESTO.json`;
  const exportedAt = new Date().toISOString();
  const erros: string[] = [];
  const resultados: TableResult[] = [];
  let leads: Record<string, unknown>[] = [];
  let interacoes: Record<string, unknown>[] = [];

  // Tabelas novas não classificadas tornam o backup incompleto.
  let verificacaoTabelasNovas: 'ok' | 'indisponivel' = 'indisponivel';
  try {
    const existing = await io.listTables();
    if (existing) {
      verificacaoTabelasNovas = 'ok';
      const known = new Set(tables.map((t) => t.name));
      const missing = existing.filter((t) => !known.has(t) && !exclusionReason(t));
      if (missing.length) erros.push(`tabelas sem classificação: ${missing.sort().join(', ')}`);
    }
  } catch { /* listagem indisponível: registrada no manifesto */ }

  for (const spec of tables) {
    const started = Date.now();
    const { result, rows } = await exportTable(io, spec, pasta, exportedAt);
    resultados.push(result);
    console.log(JSON.stringify({ backup_tabela: spec.name, ok: result.ok, origem: result.origem, exportados: result.exportados, ms: Date.now() - started }));
    if (!result.ok) erros.push(`${spec.name}: ${result.erro ?? 'incompleta'}`);
    if (rows && spec.name === 'leads') leads = rows;
    if (rows && spec.name === 'interacoes') interacoes = rows;
  }

  const status: BackupOutcome['status'] = erros.length === 0 && resultados.every((r) => r.ok) ? 'concluido' : 'falhou';
  const totalRegistros = resultados.reduce((s, r) => s + (r.ok ? r.exportados : 0), 0);
  const manifest = {
    status,
    data: opts.date,
    exportado_em: exportedAt,
    formato: 'JSON por tabela, todas as colunas, IDs originais',
    ordem_restauracao: tables.map((t) => t.name),
    tabelas: resultados,
    total_registros: totalRegistros,
    erros,
    verificacao_tabelas_novas: verificacaoTabelasNovas,
    fora_do_backup: {
      ...EXCLUDED_TABLES,
      'folha_*': 'folha de pagamento (acesso restrito, módulo independente)',
      'contas_pagar*': 'contas a pagar (módulo financeiro independente)',
      'auth.users': 'contas de acesso não são exportadas por esta função',
      'arquivos de armazenamento': 'anexos e comprovantes não são copiados',
    },
  };
  try {
    await io.upload(manifesto, JSON.stringify(manifest, null, 2), 'application/json');
  } catch (e) {
    erros.push(`manifesto: ${e instanceof Error ? e.message.slice(0, 200) : 'falha ao gravar'}`);
    return { status: 'falhou', pasta, manifesto, tabelas: resultados, erros, verificacaoTabelasNovas, totalRegistros, leads, interacoes };
  }
  return { status, pasta, manifesto, tabelas: resultados, erros, verificacaoTabelasNovas, totalRegistros, leads, interacoes };
}
