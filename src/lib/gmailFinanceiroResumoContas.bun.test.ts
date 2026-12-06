import { describe, expect, it } from 'bun:test';
import { documentosDaConta, execucoesDaConta, resumoGmailConta } from './gmailFinanceiroResumoContas';

const docs = [
  { id: 'b1', conta_origem: 'pessoal', status: 'simulado', created_at: '2026-12-06T12:00:00Z', dados: { tipo_documento: 'boleto', valor: 213.35 } },
  { id: 'n1', conta_origem: 'pessoal', status: 'possivel_vinculo', documento_correspondente: 'b1', created_at: '2026-12-06T12:01:00Z', dados: { tipo_documento: 'nota_fiscal', valor: 213.35 } },
  { id: 'd1', conta_origem: 'pessoal', status: 'duplicado', created_at: '2026-12-06T12:02:00Z', dados: { tipo_documento: 'boleto', valor: 75.47 } },
  { id: 'f1', conta_origem: 'financeiro', status: 'simulado', created_at: '2026-12-06T12:03:00Z', dados: { tipo_documento: 'boleto', valor: 75.47 } },
];
const execs = [
  { conta_origem: 'pessoal', iniciado_em: '2026-12-06T15:00:00Z', emails_encontrados: 7, emails: 4, chamadas_ia: 2, status: 'ok_com_erros', erro: '1 falha' },
  { conta_origem: 'financeiro', iniciado_em: '2026-12-06T15:00:00Z', emails_encontrados: 9, emails: 9, chamadas_ia: 3, status: 'ok' },
];

describe('indicadores por conta Gmail', () => {
  it('separa origens e usa e-mails processados, não apenas encontrados', () => {
    const pessoalDocs = documentosDaConta(docs, 'pessoal');
    const pessoalExecs = execucoesDaConta(execs, 'pessoal');
    expect(pessoalDocs.map((d) => d.id)).toEqual(['b1', 'n1', 'd1']);
    const r = resumoGmailConta(pessoalDocs, pessoalExecs);
    expect(r).toEqual({ emails: 4, documentos: 3, obrigacoes: 1, valorUnico: 213.35, duplicidades: 1, pendencias: 1, falhas: 1, ia: 2 });
  });

  it('consolida obrigações únicas sem perder duplicidades, falhas e IA', () => {
    const r = resumoGmailConta(docs, execs);
    expect(r).toEqual({ emails: 13, documentos: 4, obrigacoes: 2, valorUnico: 288.82, duplicidades: 1, pendencias: 1, falhas: 1, ia: 5 });
  });
});
