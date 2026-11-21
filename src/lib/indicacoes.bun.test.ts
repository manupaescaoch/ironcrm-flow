import { describe, it, expect } from 'bun:test';
import { statusIndicacao, podeEditarIndicacao, candidatoIndicadorValido } from './indicacoes';

describe('indicações', () => {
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
