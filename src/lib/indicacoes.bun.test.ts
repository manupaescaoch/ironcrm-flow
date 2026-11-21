import { describe, it, expect } from 'bun:test';
import { statusIndicacao, podeEditarIndicacao, candidatoIndicadorValido, correspondeConciliacao, podeConfirmarVinculo, vinculoPersistido, evidenciaValida, progressoConciliacao } from './indicacoes';

describe('indicações', () => {
  it('progresso conta vínculos e pendências sem confundir matrícula com conciliação', () => {
    expect(progressoConciliacao([{indicador_lead_id:null},{indicador_lead_id:'b'},{indicador_lead_id:null}])).toEqual({total:3,vinculadas:1,pendentes:2});
    expect(progressoConciliacao([])).toEqual({total:0,vinculadas:0,pendentes:0});
  });
  it('evidência exige critério conhecido e texto de 10 a 500 caracteres', () => {
    expect(evidenciaValida('cadastro_aluno','CADASTRO CONFERIDO')).toBe(true);
    expect(evidenciaValida('nome_igual','CADASTRO CONFERIDO')).toBe(false);
    expect(evidenciaValida('cadastro_aluno','CURTA')).toBe(false);
    expect(evidenciaValida('cadastro_aluno','A'.repeat(501))).toBe(false);
  });
  it('filtro pendentes não inclui vínculos consolidados', () => {
    expect(correspondeConciliacao({ lead_id: 'a', quem_indicou: 'ANA', indicador_lead_id: null }, 'pendente_conciliacao')).toBe(true);
    expect(correspondeConciliacao({ lead_id: 'a', quem_indicou: 'ANA', indicador_lead_id: 'b' }, 'pendente_conciliacao')).toBe(false);
  });
  it('exige confirmação humana além da seleção', () => {
    expect(podeConfirmarVinculo('b', false)).toBe(false);
    expect(podeConfirmarVinculo(undefined, true)).toBe(false);
    expect(podeConfirmarVinculo('b', true)).toBe(true);
  });
  it('não anuncia sucesso quando nenhuma linha foi vinculada', () => {
    expect(vinculoPersistido(null, 'b')).toBe(false);
    expect(vinculoPersistido({ indicador_lead_id: 'c' }, 'b')).toBe(false);
    expect(vinculoPersistido({ indicador_lead_id: 'b' }, 'b')).toBe(true);
  });
  it('sucesso exige evidência persistida com usuário, data e conteúdo confirmado', () => {
    const confirmacao = { usuarioId: 'u', criterio: 'cadastro_aluno', observacao: 'CADASTRO CONFERIDO' };
    const indicacao_evidencia = { confirmacao_expressa: true, usuario_id: 'u', confirmada_em: '2026-11-21T15:26:00Z', criterio: 'cadastro_aluno', observacao: 'CADASTRO CONFERIDO' };
    expect(vinculoPersistido({indicador_lead_id:'b'}, 'b', confirmacao)).toBe(false);
    expect(vinculoPersistido({indicador_lead_id:'b',indicacao_evidencia}, 'b', confirmacao)).toBe(true);
    expect(vinculoPersistido({indicador_lead_id:'b',indicacao_evidencia:{...indicacao_evidencia,usuario_id:'outro'}}, 'b', confirmacao)).toBe(false);
    expect(vinculoPersistido({indicador_lead_id:'b',indicacao_evidencia:{...indicacao_evidencia,confirmada_em:'INVALIDA'}}, 'b', confirmacao)).toBe(false);
  });
  it('caso antigo só com nome fica pendente de conciliação', () => {
    expect(statusIndicacao({ lead_id: 'a', quem_indicou: 'JOÃO', indicador_lead_id: null })).toBe('pendente_conciliacao');
  });
  it('vínculo por identidade fica vinculada', () => {
    expect(statusIndicacao({ lead_id: 'a', quem_indicou: 'JOÃO', indicador_lead_id: 'b' })).toBe('vinculada');
  });
  it('consolidada não pode ser editada/removida', () => {
    expect(podeEditarIndicacao({ lead_id: 'a', quem_indicou: 'X', indicador_lead_id: 'b' })).toBe(false);
    expect(podeEditarIndicacao({ lead_id: 'a', quem_indicou: 'X', indicador_lead_id: null })).toBe(true);
  });
  it('aluno não indica a si mesmo nem de outra unidade', () => {
    expect(candidatoIndicadorValido({ lead_id: 'a', unidade_id: 'u1' }, { id: 'a', unidade_id: 'u1' })).toBe(false);
    expect(candidatoIndicadorValido({ lead_id: 'a', unidade_id: 'u1' }, { id: 'b', unidade_id: 'u2' })).toBe(false);
    expect(candidatoIndicadorValido({ lead_id: 'a', unidade_id: 'u1' }, { id: 'b', unidade_id: 'u1' })).toBe(true);
  });
});
