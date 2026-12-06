// Relatório diário da operação assistida do Gmail Financeiro (somente leitura, dia de Recife).
export type DocRel = { id: string; status: string; recebido_em?: string | null; created_at?: string | null; documento_correspondente?: string | null; dados?: any };
export type ExecRel = { iniciado_em: string; emails_encontrados?: number | null; emails?: number | null; chamadas_ia?: number | null; erro?: string | null; status?: string };
export type LinhaDia = { dia: string; emails: number; documentos: number; boletos: number; notas: number; obrigacoes: number; valorUnico: number; duplicidades: number; pendencias: number; erros: number; ia: number };

const PENDENTES = new Set(['conferencia_manual', 'sem_unidade', 'possivel_vinculo', 'ilegivel', 'erro']);
const FINANCEIROS = new Set(['boleto', 'nota_fiscal']);
const SIMULAVEIS = new Set(['simulado', 'possivel_vinculo', 'conferencia_manual']);

export function diaRecife(iso: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
}

export function relatorioDiario(docs: DocRel[], execs: ExecRel[]): LinhaDia[] {
  const dias = new Map<string, LinhaDia>();
  const linha = (d: string) => dias.get(d) ?? dias.set(d, { dia: d, emails: 0, documentos: 0, boletos: 0, notas: 0, obrigacoes: 0, valorUnico: 0, duplicidades: 0, pendencias: 0, erros: 0, ia: 0 }).get(d)!;
  for (const e of execs) {
    const l = linha(diaRecife(e.iniciado_em));
    l.emails += e.emails_encontrados ?? e.emails ?? 0;
    l.ia += e.chamadas_ia ?? 0;
    if (e.erro || e.status === 'erro') l.erros += 1;
  }
  const porId = new Map(docs.map((d) => [d.id, d]));
  for (const d of docs) {
    const quando = d.created_at ?? d.recebido_em; if (!quando) continue;
    const l = linha(diaRecife(quando));
    const tipo = d.dados?.tipo_documento;
    if (FINANCEIROS.has(tipo)) l.documentos += 1;
    if (tipo === 'boleto') l.boletos += 1;
    if (tipo === 'nota_fiscal') l.notas += 1;
    if (d.status === 'duplicado') l.duplicidades += 1;
    if (PENDENTES.has(d.status)) l.pendencias += 1;
    if (!FINANCEIROS.has(tipo) || !SIMULAVEIS.has(d.status)) continue;
    // Par boleto + nota é uma única obrigação: a nota vinculada a um boleto não soma de novo.
    const par = d.documento_correspondente ? porId.get(d.documento_correspondente) : undefined;
    if (tipo === 'nota_fiscal' && par?.dados?.tipo_documento === 'boleto') continue;
    l.obrigacoes += 1;
    const v = Number(d.dados?.valor); if (Number.isFinite(v)) l.valorUnico += v;
  }
  return [...dias.values()].sort((a, b) => b.dia.localeCompare(a.dia));
}
