import { describe, expect, test } from 'bun:test';
import {
  diasDoRegistro, mapaDoMes, planejarLote, conflitosDaEquipe, HORARIOS_PADRAO_ATUAIS as H, equipeVazia,
  sugerirRodizio, contagemPlantoes, substituirNome, indicadoresDoMes, separarNomes, diasDaSemana, RegistroEscala,
} from './escalaCalendario';

const reg = (p: Partial<RegistroEscala>): RegistroEscala => ({
  id: 'r', unidade_id: 'u', mes: 12, ano: 2026, final_de_semana: '05', treinador: null, recepcao: null,
  servicos_gerais: null, seguranca: null, feriado: false, observacoes: null, ...p,
});

describe('Escala calendário', () => {
  test('registro legado agrupado "05 e 06" cobre os dois dias', () => {
    expect(diasDoRegistro('05 e 06', 2026, 12)).toEqual([5, 6]);
    const m = mapaDoMes([reg({ final_de_semana: '05 e 06' })], 2026, 12);
    expect(m.get('2026-12-06')?.[0].agrupado).toBe(true);
  });
  test('nomes livres legados são preservados', () => {
    expect(separarNomes('JOÃO / MARIA')).toEqual(['JOÃO', 'MARIA']);
    expect(separarNomes('JOÃO E MARIA')).toEqual(['JOÃO E MARIA']);
  });
  test('lote: novo, sobrescrever exige registro, agrupado é bloqueado', () => {
    const m = mapaDoMes([reg({ id: 'a', final_de_semana: '05' }), reg({ id: 'b', final_de_semana: '12 e 13' })], 2026, 12);
    const e = { ...equipeVazia(), treinador: ['ANA'] };
    const p = planejarLote(['2026-12-19', '2026-12-05', '2026-12-12'], e, H, m);
    expect(p.map(x => x.status)).toEqual(['sobrescrever', 'bloqueado', 'novo']);
    expect(p[0].registroId).toBe('a');
  });
  test('choque: mesma pessoa em treinador (08-14) e recepção (08-12)', () => {
    const c = conflitosDaEquipe('d', { ...equipeVazia(), treinador: ['Ana'], recepcao: ['ANA'] }, H);
    expect(c).toHaveLength(1);
  });
  test('sem choque quando horários não se sobrepõem', () => {
    const h = { ...H, recepcao: { inicio: '14:00', fim: '18:00' } };
    expect(conflitosDaEquipe('d', { ...equipeVazia(), treinador: ['ANA'], recepcao: ['ANA'] }, h)).toHaveLength(0);
  });
  test('duplicado na mesma função é conflito', () => {
    expect(conflitosDaEquipe('d', { ...equipeVazia(), treinador: ['ANA', 'ana'] }, H)).toHaveLength(1);
  });
  test('rodízio sugere quem tem menos plantões reais e exclui já escalados', () => {
    const c = contagemPlantoes([reg({ treinador: 'ANA', final_de_semana: '05 e 06' }), reg({ treinador: 'BIA' })]);
    expect(c.get('ANA')).toBe(2);
    expect(sugerirRodizio(['ANA', 'BIA', 'CAU'], c, 2)).toEqual(['CAU', 'BIA']);
    expect(sugerirRodizio(['ANA', 'BIA', 'CAU'], c, 2, ['CAU'])).toEqual(['BIA', 'ANA']);
  });
  test('substituição troca só a pessoa indicada', () => {
    expect(substituirNome(['ANA', 'BIA'], 'ana', 'CAU')).toEqual(['CAU', 'BIA']);
  });
  test('indicadores do mês contam fins de semana e feriados reais', () => {
    expect(diasDaSemana(2026, 12, 6)).toHaveLength(4);
    const i = indicadoresDoMes([reg({ treinador: 'ANA', recepcao: 'ANA' })], 2026, 12, ['2026-12-25'], H);
    expect(i).toEqual({ alvo: 9, preenchidas: 1, pendentes: 8, colaboradores: 1, conflitos: 1 });
  });
});
