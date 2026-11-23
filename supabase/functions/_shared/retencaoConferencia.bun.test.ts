import { describe, expect, test } from 'bun:test';
import { compararConsulta, lerTodasPaginas, preservarMetadadosAusentes } from './retencaoConferencia.ts';
const it = (id: string, extra = {}) => ({ student_uid: `u:${id}`, registro_uid: `u:r${id}`, data: '2026-12-01', dias: 8, status: 'ATIVO', plano: 'ANUAL', ...extra });
const ren = (itens: any[], extra = {}) => ({ estado: 'ok', unit_id: 'u', dias: 30, referencia: '2026-11-23', parcial: false, itens, total: itens.length, proximoCursor: null, ...extra });
const aus = (service = false, meta = {}, items = [it('1')]) => ({ estado: 'ok', unit_id: 'u', parcial: false,
  ...(service ? { autenticacao: 'servico', dias: 30, referencia: '2026-11-23', ...meta } : {
    dias: 30, periodo_inicio: '2026-10-24', periodo_fim: '2026-11-22', cobertura_inicio: '2026-10-01' }),
  acompanhamento: { status: 'ok', itens: items, total: items.length,
    ...(!service ? { dias: 30, referencia: '2026-11-23', ...meta } : {}) } });

describe('conferência abas x rotinas', () => {
  test('Ausentes compara referência individual e janela de 30 dias, não datas do mapa', () => {
    const a = preservarMetadadosAusentes({ ...aus(), acompanhamento: { status: 'ok', itens: [it('1')], total: 1 } }, aus());
    const r = compararConsulta('frequencia', a, aus(true));
    expect(r.resultado).toBe('aprovado'); expect(r.correspondentes).toBe(1); expect(r.diferencas).toEqual([]);
  });
  test('Ausentes não aprova referência individual ausente mesmo em ambas as leituras', () => {
    expect(compararConsulta('frequencia', aus(false, { referencia: null }), aus(true, { referencia: null })).resultado).toBe('inconclusivo');
  });
  test('Ausentes não infere referência individual do fim do mapa', () => {
    const a = preservarMetadadosAusentes(aus(), { periodo_fim: '2026-11-23' });
    expect(compararConsulta('frequencia', a, aus(true)).resultado).toBe('inconclusivo');
  });
  test('Ausentes preserva diferença real de referência', () => {
    expect(compararConsulta('frequencia', aus(), aus(true, { referencia: '2026-11-22' })).resultado).toBe('divergente');
  });
  test('Ausentes preserva diferença real da janela', () => {
    expect(compararConsulta('frequencia', aus(), aus(true, { dias: 7 })).resultado).toBe('divergente');
  });
  test('Ausentes não aprova janela ausente', () => {
    expect(compararConsulta('frequencia', aus(false, { dias: null }), aus(true)).resultado).toBe('inconclusivo');
  });
  test('Ausentes compara cobertura individual, sem herdar cobertura parcial geográfica', () => {
    expect(compararConsulta('frequencia', { ...aus(), parcial: true }, aus(true)).resultado).toBe('aprovado');
    const s = aus(true); s.acompanhamento.status = 'parcial';
    expect(compararConsulta('frequencia', aus(), s).resultado).toBe('divergente');
  });
  test('Ausentes não aprova cobertura individual ausente', () => {
    const a = aus(); a.acompanhamento.status = '';
    expect(compararConsulta('frequencia', a, aus(true)).resultado).toBe('inconclusivo');
  });
  test('Ausentes preserva identificadores diferentes apesar de contagens iguais', () => {
    const r = compararConsulta('frequencia', aus(), aus(true, {}, [it('2')]));
    expect(r.resultado).toBe('divergente'); expect(r.somenteAbas).toBe(1); expect(r.somenteRotinas).toBe(1);
  });
  test('Ausentes preserva diferenças de campos de presença', () => {
    const r = compararConsulta('frequencia', aus(), aus(true, {}, [it('1', { data: '2026-11-01' })]));
    expect(r.resultado).toBe('divergente'); expect(r.camposDivergentes).toBe(1);
  });
  test('Treinos permanece inconclusivo com cobertura parcial mesmo havendo outras diferenças', () => {
    const t = (id: string) => ({ estado: 'ok', unit_id: 'u', parcial: true, vencidos: { status: 'parcial', itens: [it(id)], total: 1 }, a_vencer: { status: 'ok', itens: [], total: 0 } });
    const r = compararConsulta('treinos', t('1'), t('2'));
    expect(r.resultado).toBe('inconclusivo'); expect(r.somenteAbas).toBe(1);
  });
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
