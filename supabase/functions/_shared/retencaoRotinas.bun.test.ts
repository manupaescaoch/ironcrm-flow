import { describe, expect, test } from 'bun:test';
import { autorizarHorarioRetencao, HORARIOS_RETENCAO, planejarRenovacoes, planejarAusentes, planejarTreinos, planejarAniversariantes, tecladoAniversarioRetencao } from './retencaoRotinas.ts';
const SET = '00000000-0000-0000-0000-000000000000';
const seg = new Date('2026-11-23T12:00:00Z'); // Monday 09:00 Recife
const ter = new Date('2026-11-24T12:00:00Z');
const ren = (dias: number, data: string, extra = {}) => ({ estado: 'ok', unit_id: 'x', referencia: '2026-11-23', parcial: false, itens: [{ registro_uid: `r${dias}`, student_uid: `s${dias}`, nome: 'ANA', data, dias, status: 'Vigente', renovado: false as boolean | undefined }], ...extra });

describe('renovações', () => {
  test('não avisa contrato já renovado', () => {
    const r = ren(7, '2026-11-30'); r.itens[0].renovado = true;
    expect(planejarRenovacoes(SET, r, seg, null).avisos).toHaveLength(0);
  });
  test('não avisa contrato sem comprovação de ausência de renovação', () => {
    const r = ren(7, '2026-11-30'); r.itens[0].renovado = undefined;
    expect(planejarRenovacoes(SET, r, seg, null).avisos).toHaveLength(0);
  });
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

describe('horários e ativação operacional', () => {
  test('ausentes somente segunda às 9h Recife', () => {
    expect(HORARIOS_RETENCAO.ausentes.hora).toBe('09:00');
    expect(autorizarHorarioRetencao('ausentes', '2026-11-23', seg).permitido).toBe(true);
    expect(autorizarHorarioRetencao('ausentes', '2026-11-23', ter).permitido).toBe(false);
    expect(autorizarHorarioRetencao('ausentes', '2026-11-23', new Date('2026-11-23T11:59:59Z')).permitido).toBe(false);
  });
  test('aniversariantes às 14h30 Recife', () => {
    expect(autorizarHorarioRetencao('aniversariantes', '2026-11-23', new Date('2026-11-23T17:30:00Z')).permitido).toBe(true);
    expect(autorizarHorarioRetencao('aniversariantes', '2026-11-23', new Date('2026-11-23T17:29:59Z')).permitido).toBe(false);
  });
  test('não executa pendência atrasada', () => {
    expect(autorizarHorarioRetencao('ausentes', '2026-11-23', new Date('2026-11-23T12:01:00Z')).permitido).toBe(false);
  });
  test('ativação futura não autoriza envio', () => {
    expect(autorizarHorarioRetencao('ausentes', '2026-11-24', seg).permitido).toBe(false);
  });
  test('sem ativação não autoriza envio', () => {
    expect(autorizarHorarioRetencao('ausentes', null, seg).permitido).toBe(false);
  });
  test('Treinos permanece bloqueado inclusive com data configurada', () => {
    expect(autorizarHorarioRetencao('treinos', '2026-11-23', new Date('2026-11-23T11:21:00Z')).permitido).toBe(false);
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
  test('uma lista consolidada por unidade com chave semanal estável', () => {
    for (const unidade of [SET, 'f3d048da-31d7-48df-b1f1-7e2a809c9a9a', 'b4df0ba8-7fa8-4f28-8924-d5ce6a9b50c6']) {
      const a = planejarAusentes(unidade, resp, seg);
      expect(a.avisos).toHaveLength(1);
      expect(a.avisos[0].unidadeId).toBe(unidade);
      expect(a.avisos[0].chave).toBe(planejarAusentes(unidade, resp, seg).avisos[0].chave);
    }
  });
  test('não usa lista de ausentes com referência retroativa', () => {
    expect(planejarAusentes(SET, { ...resp, referencia: '2026-11-16' }, seg).avisos).toHaveLength(0);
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
