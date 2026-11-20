import { describe, expect, test } from 'bun:test';
import { gerarCsvAceites } from './segurancaTermo';

describe('exportação CSV dos aceites', () => {
  const fmt = (iso: string) => `F:${iso}`;

  test('uma linha por aceite, com o conteúdo integral do termo entre aspas', () => {
    const csv = gerarCsvAceites([
      { user_id: 'u1', nome: 'ANA', email: 'ana@x.com', unidades_nomes: ['EVO MADALENA', 'EVO SETÚBAL'], aceito_em: '2026-11-20T15:00:00Z', ip: '200.1.2.3', user_agent: 'UA', versao: 1, titulo: 'AVISO', conteudo_hash: 'abc', conteudo: 'Linha 1\n\nLinha "2"; fim' },
    ], fmt);
    const linhas = csv.replace('\uFEFF', '').split('\r\n');
    expect(linhas.length).toBe(2);
    expect(linhas[1]).toContain('EVO MADALENA | EVO SETÚBAL');
    expect(linhas[1]).toContain('F:2026-11-20T15:00:00Z');
    expect(linhas[1]).toContain('"Linha 1\n\nLinha ""2""; fim"');
  });

  test('valores que começam com = ou + não viram fórmula no Excel', () => {
    const csv = gerarCsvAceites([{ nome: '=HYPERLINK("x")', email: '+55' }], fmt);
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
    expect(csv).toContain(`'+55`);
  });
});
