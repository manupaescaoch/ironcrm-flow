import { describe, it, expect } from 'bun:test';
import { relatorioDiario } from './gmailFinanceiroRelatorio';

describe('relatório diário Gmail Financeiro', () => {
  it('conta boleto e nota vinculados como uma única obrigação', () => {
    const docs = [
      { id: 'b', status: 'possivel_vinculo', created_at: '2026-12-07T12:00:00Z', documento_correspondente: 'n', dados: { tipo_documento: 'boleto', valor: 75.47 } },
      { id: 'n', status: 'possivel_vinculo', created_at: '2026-12-07T12:00:00Z', documento_correspondente: 'b', dados: { tipo_documento: 'nota_fiscal', valor: 75.47 } },
      { id: 'd', status: 'duplicado', created_at: '2026-12-07T12:00:00Z', dados: { tipo_documento: 'boleto', valor: 10 } },
    ];
    const [l] = relatorioDiario(docs, [{ iniciado_em: '2026-12-07T09:00:00Z', emails_encontrados: 5, chamadas_ia: 2 }]);
    expect(l).toMatchObject({ dia: '2026-12-07', emails: 5, documentos: 3, boletos: 2, notas: 1, obrigacoes: 1, valorUnico: 75.47, duplicidades: 1, pendencias: 2, ia: 2 });
  });
  it('agrupa pelo dia de Recife', () => {
    const [l] = relatorioDiario([], [{ iniciado_em: '2026-12-08T02:00:00Z', emails_encontrados: 1 }]);
    expect(l.dia).toBe('2026-12-07');
  });
});
