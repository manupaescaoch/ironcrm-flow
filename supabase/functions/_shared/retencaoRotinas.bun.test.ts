import { describe, expect, test } from 'bun:test';
import { planejarRenovacoes, planejarAusentes, planejarTreinos, planejarAniversariantes, tecladoAniversarioRetencao } from './retencaoRotinas.ts';
const SET = '00000000-0000-0000-0000-000000000000';
const seg = new Date('2026-11-23T12:00:00Z'); // Monday 09:00 Recife
const ter = new Date('2026-11-24T12:00:00Z');
const ren = (dias: number, data: string, extra = {}) => ({ estado: 'ok', unit_id: 'x', referencia: '2026-11-23', parcial: false, itens: [{ registro_uid: `r${dias}`, student_uid: `s${dias}`, nome: 'ANA', data, dias, status: 'Vigente' }], ...extra });

describe('renovações', () => {
  test('D-30 goes to coordenadores on its day', () => {
    const p = planejarRenovacoes(SET, ren(30, '2026-12-23'), seg, null);
    expect(p.avisos.map(a => [a.etapa, a.grupo])).toEqual([['D-30', 'coordenadores']]);
  });
  test('D-7 to comercial, D-3 to gerencia', () => {
    expect(planejarRenovacoes(SET, ren(7, '2026-11-30'), seg, null).avisos.map(a => [a.etapa, a.grupo])).toEqual([['D-7', 'comercial']]);
    expect(planejarRenovacoes(SET, ren(3, '2026-11-26'), seg, null).avisos.map(a => [a.etapa, a.grupo])).toEqual([['D-3', 'gerencia']]);
  });
  test('never catches up a stage before activation', () => {
    expect(planejarRenovacoes(SET, ren(30, '2026-12-23'), seg, '2026-11-24').avisos).toHaveLength(0);
  });
  test('D+1 never generated from a vigente-only source', () => {
    expect(planejarRenovacoes(SET, ren(-1, '2026-11-22'), seg, null).avisos).toHaveLength(0);
  });
  test('partial coverage blocks', () => {
    expect(planejarRenovacoes(SET, ren(7, '2026-11-30', { parcial: true }), seg, null).estado).toBe('bloqueado');
  });
  test('unknown unit is blocked', () => {
    expect(planejarRenovacoes('aflitos', ren(7, '2026-11-30'), seg, null).estado).toBe('bloqueado');
  });
});

describe('ausentes', () => {
  const resp = { estado: 'ok', referencia: '2026-11-23', acompanhamento: { itens: [{ student_uid: 'a', nome: 'ANA', dias: 8 }, { student_uid: 'b', nome: 'BIA', dias: 7 }] } };
  test('only Monday, only more than 7 days, to comercial', () => {
    const p = planejarAusentes(SET, resp, seg);
    expect(p.avisos[0].grupo).toBe('comercial');
    expect(p.avisos[0].texto).toContain('ANA');
    expect(p.avisos[0].texto).not.toContain('BIA');
    expect(planejarAusentes(SET, resp, ter).estado).toBe('fora_do_dia');
  });
});

describe('treinos', () => {
  const resp = { estado: 'ok', referencia: '2026-11-23', parcial: true, sem_treino: { status: 'indisponivel' },
    vencidos: { itens: [{ registro_uid: 'v', nome: 'ANA', data: '2026-11-01', dias: -22 }] },
    a_vencer: { itens: [{ registro_uid: 'x', nome: 'BIA', data: '2026-11-30', dias: 7 }, { registro_uid: 'y', nome: 'CAU', data: '2026-12-10', dias: 17 }] } };
  test('expired + 7 days to coordenadores, partial stated, no zero for missing prescription', () => {
    const p = planejarTreinos(SET, resp, seg);
    const t = p.avisos[0].texto;
    expect(p.avisos[0].grupo).toBe('coordenadores');
    expect(t).toContain('ANA'); expect(t).toContain('BIA'); expect(t).not.toContain('CAU');
    expect(t).toContain('Cobertura parcial');
    expect(t).toContain('informação indisponível');
  });
});

describe('aniversariantes', () => {
  const resp = { estado: 'ok', itens: [{ student_uid: 'a', nome: 'ANA LIMA', nascimento: '1990-11-23' }, { student_uid: 'b', nome: 'BIA', nascimento: '1990-11-24' }] };
  test('one notice per birthday today with Enviado only when no trusted phone', () => {
    const p = planejarAniversariantes(SET, resp, seg);
    expect(p.avisos).toHaveLength(1);
    expect(p.avisos[0].link).toBeNull();
    expect(tecladoAniversarioRetencao('id', p.avisos[0].link).inline_keyboard[0].map(b => b.text)).toEqual(['✅ Enviado']);
  });
  test('Abrir appears with a trusted phone', () => {
    const p = planejarAniversariantes(SET, resp, seg, () => '5581999999999');
    expect(tecladoAniversarioRetencao('id', p.avisos[0].link).inline_keyboard[0]).toHaveLength(2);
  });
  test('stable key per student and day prevents duplicates', () => {
    expect(planejarAniversariantes(SET, resp, seg).avisos[0].chave).toBe(planejarAniversariantes(SET, resp, seg).avisos[0].chave);
  });
});
