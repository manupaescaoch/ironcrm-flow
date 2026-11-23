import { describe, expect, test } from 'bun:test';
import { compararConsulta, lerTodasPaginas } from './retencaoConferencia.ts';
const it = (id: string, extra = {}) => ({ student_uid: `u:${id}`, registro_uid: `u:r${id}`, data: '2026-12-01', dias: 8, status: 'ATIVO', plano: 'ANUAL', ...extra });
const ren = (itens: any[], extra = {}) => ({ estado: 'ok', unit_id: 'u', dias: 30, referencia: '2026-11-23', parcial: false, itens, total: itens.length, proximoCursor: null, ...extra });

describe('conferência abas x rotinas', () => {
  test('mesmos registros e campos: aprovado', () => {
    expect(compararConsulta('renovacoes', ren([it('1'), it('2')]), ren([it('1'), it('2')])).resultado).toBe('aprovado');
  });
  test('contagem igual com registros diferentes não aprova', () => {
    const r = compararConsulta('renovacoes', ren([it('1'), it('2')]), ren([it('1'), it('3')]));
    expect(r.resultado).toBe('divergente'); expect(r.somenteAbas).toBe(1); expect(r.somenteRotinas).toBe(1);
  });
  test('data de vencimento diferente é divergência', () => {
    const r = compararConsulta('renovacoes', ren([it('1')]), ren([it('1', { data: '2026-12-02' })]));
    expect(r.resultado).toBe('divergente'); expect(r.camposDivergentes).toBe(1);
  });
  test('filtro de período diferente é divergência', () => {
    expect(compararConsulta('renovacoes', ren([it('1')], { dias: 7 }), ren([it('1')])).resultado).toBe('divergente');
  });
  test('cobertura parcial nas duas leituras fica inconclusiva', () => {
    const t = (p: boolean) => ({ estado: 'ok', unit_id: 'u', dias: 30, parcial: p, vencidos: { status: 'parcial', itens: [it('1')], total: 1 }, a_vencer: { status: 'ok', itens: [], total: 0 } });
    expect(compararConsulta('treinos', t(true), t(true)).resultado).toBe('inconclusivo');
  });
  test('falha de leitura fica inconclusiva', () => {
    expect(compararConsulta('aniversariantes', { estado: 'sem_acesso' }, ren([it('1')])).resultado).toBe('inconclusivo');
  });
  test('saída não contém nomes', () => {
    const r = compararConsulta('renovacoes', ren([it('1', { nome: 'MARIA' })]), ren([it('2', { nome: 'JOAO' })]));
    expect(JSON.stringify(r)).not.toContain('MARIA'); expect(JSON.stringify(r)).not.toContain('u:r');
  });
  test('junta todas as páginas', async () => {
    const pags: Record<string, any> = { x: ren([it('1')], { proximoCursor: '1' }), '1': ren([it('2')]) };
    const r = await lerTodasPaginas(async q => structuredClone(pags[q.cursor ?? 'x']), 'renovacoes');
    expect(r.itens.length).toBe(2);
  });
});
