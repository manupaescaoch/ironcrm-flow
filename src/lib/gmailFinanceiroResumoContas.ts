import { relatorioDiario, type DocRel, type ExecRel } from './gmailFinanceiroRelatorio';

export type ResumoConta = {
  emails: number;
  documentos: number;
  obrigacoes: number;
  valorUnico: number;
  duplicidades: number;
  pendencias: number;
  falhas: number;
  ia: number;
};

export function resumoGmailConta(docs: DocRel[], execs: ExecRel[]): ResumoConta {
  const dias = relatorioDiario(docs, execs);
  return {
    emails: execs.reduce((total, e) => total + (e.emails ?? 0), 0),
    documentos: dias.reduce((total, d) => total + d.documentos, 0),
    obrigacoes: dias.reduce((total, d) => total + d.obrigacoes, 0),
    valorUnico: dias.reduce((total, d) => total + d.valorUnico, 0),
    duplicidades: dias.reduce((total, d) => total + d.duplicidades, 0),
    pendencias: dias.reduce((total, d) => total + d.pendencias, 0),
    falhas: execs.filter((e) => Boolean(e.erro) || ['erro', 'ok_com_erros', 'parcial_com_erros'].includes(e.status ?? '')).length,
    ia: execs.reduce((total, e) => total + (e.chamadas_ia ?? 0), 0),
  };
}

export function documentosDaConta<T extends DocRel & { conta_origem?: string | null }>(docs: T[], conta: string): T[] {
  return docs.filter((d) => (d.conta_origem ?? 'financeiro') === conta);
}

export function execucoesDaConta<T extends ExecRel & { conta_origem?: string | null }>(execs: T[], conta: string): T[] {
  return execs.filter((e) => (e.conta_origem ?? 'financeiro') === conta);
}
