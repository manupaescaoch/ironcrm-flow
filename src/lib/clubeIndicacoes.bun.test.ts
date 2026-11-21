import { describe, it, expect } from 'bun:test';
import { estadoConferencia, resultadoDaUnidade, percentualOficial, leituraBeneficiosBloqueada, podeConsultarUnidade, publicacaoDesatualizada, type ConferenciaIndicacoes } from './clubeIndicacoes';
// Somente modelo interno de apresentação: não é exemplo nem mock do payload EVO OS.
const agora = Date.parse('2026-11-21T14:00:00Z');
const atual: ConferenciaIndicacoes = {
  unidade_id: 'bv', conferido_em: '2026-11-19T14:00:00Z', abc_confirmado: true, stale: false,
  resultados: [{ indicador_lead_id: 'ana', percentual_vigente: 10, percentual_futuro: 15, percentual_carencia: 5, indicados: [
    { interacao_id: 'i', lead_indicado_id: 'bia', status: 'carencia', percentual: 5 },
  ] }],
};
describe('apresentação oficial, fechada até confirmar contrato', () => {
  it('contrato OS: stale após 48h, ABC não verificado e alerta da origem', () => {
    const p = {ultima_conferencia:'2026-11-19T14:00:00Z',desatualizado:false,estado:'ok' as const,indicadores:[]};
    expect(publicacaoDesatualizada(p,agora)).toBe(false);
    expect(publicacaoDesatualizada(p,agora+1)).toBe(true);
    expect(publicacaoDesatualizada({...p,estado:'abc_nao_verificado'},agora)).toBe(true);
    expect(publicacaoDesatualizada({...p,desatualizado:true},agora)).toBe(true);
  });
  it('não chama OS ou banco candidato sem contrato/chave e não fornece dados', () => {
    expect(leituraBeneficiosBloqueada()).toEqual({ estado: 'sem_chave', conferencia: null });
  });
  it('não calcula vigente/futuro/carência a partir dos indicados', () => {
    const r = resultadoDaUnidade(atual, 'bv', 'ana');
    expect(r?.percentual_vigente).toBe(10); expect(r?.percentual_futuro).toBe(15); expect(r?.percentual_carencia).toBe(5);
    expect(r?.indicados[0].percentual).toBe(5);
  });
  it('não retorna benefício de outra unidade ou aluno', () => {
    expect(resultadoDaUnidade(atual, 'mad', 'ana')).toBeUndefined();
    expect(resultadoDaUnidade(atual, 'bv', 'outro')).toBeUndefined();
  });
  it('não inventa 0% sem valor oficial, preservando zero explicitamente publicado', () => {
    expect(percentualOficial(undefined)).toBe('Não disponível'); expect(percentualOficial(null)).toBe('Não disponível');
    expect(percentualOficial(NaN)).toBe('Não disponível'); expect(percentualOficial(-5)).toBe('Não disponível');
    expect(percentualOficial(0)).toBe('0%'); expect(percentualOficial(5)).toBe('5%');
  });
  it('sem conferência não é percentual zero', () => { expect(estadoConferencia(null, agora)).toBe('sem_conferencia'); expect(estadoConferencia({ ...atual, conferido_em: null }, agora)).toBe('sem_conferencia'); });
  it('stale somente quando supera 48h', () => {
    expect(estadoConferencia(atual, agora)).toBe('atualizado');
    expect(estadoConferencia(atual, agora + 1)).toBe('desatualizado');
  });
  it('ABC não confirmado ou confirmação desconhecida torna dado stale mesmo com data recente', () => {
    expect(estadoConferencia({ ...atual, conferido_em: '2026-11-21T13:00:00Z', abc_confirmado: false }, agora)).toBe('desatualizado');
    expect(estadoConferencia({ ...atual, conferido_em: '2026-11-21T13:00:00Z', abc_confirmado: null }, agora)).toBe('desatualizado');
  });
  it('respeita stale oficial sem substituir percentuais', () => {
    expect(estadoConferencia({ ...atual, stale: true }, agora)).toBe('desatualizado');
    expect(resultadoDaUnidade({ ...atual, stale: true }, 'bv', 'ana')?.percentual_vigente).toBe(10);
  });
  it('data inválida/futura é erro, não confirmação vigente', () => {
    expect(estadoConferencia({ ...atual, conferido_em: 'invalida' }, agora)).toBe('erro');
    expect(estadoConferencia({ ...atual, conferido_em: '2026-11-22T14:00:00Z' }, agora)).toBe('erro');
  });
  it('filtro exige identidade, papel confirmado e unidade permitida', () => {
    const unidades = [{ id: 'bv' }];
    expect(podeConsultarUnidade('usuario', true, 'bv', unidades)).toBe(true);
    expect(podeConsultarUnidade('usuario', true, 'mad', unidades)).toBe(false);
    expect(podeConsultarUnidade(undefined, true, 'bv', unidades)).toBe(false);
    expect(podeConsultarUnidade('usuario', false, 'bv', unidades)).toBe(false);
    expect(podeConsultarUnidade('usuario', true, 'bv', [])).toBe(false);
  });
});
