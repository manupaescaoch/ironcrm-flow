import { describe, expect, it } from 'bun:test';
import { revalidacaoOficialPermiteLancamento } from './evoCategorias';

describe('revalidação oficial antes de novo lançamento', () => {
  it('aceita somente catálogo atualizado ou confirmado sem alteração', () => {
    expect(revalidacaoOficialPermiteLancamento('atualizado')).toBe(true);
    expect(revalidacaoOficialPermiteLancamento('sem_alteracao')).toBe(true);
  });
  it('bloqueia cache desatualizado, revogação, erro e resposta ausente', () => {
    for (const r of ['desatualizado', 'bloqueado', 'erro', 'nao_configurado', undefined]) {
      expect(revalidacaoOficialPermiteLancamento(r)).toBe(false);
    }
  });
});
