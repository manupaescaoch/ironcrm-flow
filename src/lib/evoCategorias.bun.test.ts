import { describe, expect, it } from 'bun:test';
import { filtrarCategorias, previaCorrespondencia, type CategoriaOficial } from './evoCategorias';

const c = (id: string, nome: string, tipo: 'income' | 'expense', extra: Partial<CategoriaOficial> = {}): CategoriaOficial =>
  ({ categoria_id: id, nome, tipo, grupo_dre: null, natureza: null, palavras_chave: [], aliases: null, ...extra });

describe('catálogo oficial', () => {
  const cat = [c('1', 'Sistemas e softwares', 'expense', { palavras_chave: ['licença'] }), c('2', 'Sistemas e softwares', 'income'), c('3', 'Energia', 'expense', { aliases: ['LUZ'] })];

  it('pesquisa por nome e palavra-chave, sem acento', () => {
    expect(filtrarCategorias(cat, 'licenca').map((x) => x.categoria_id)).toEqual(['1']);
    expect(filtrarCategorias(cat, 'energ').map((x) => x.categoria_id)).toEqual(['3']);
  });

  it('mesmo nome em tipo diferente não é equivalente', () => {
    const [r] = previaCorrespondencia({ 'SISTEMAS E SOFTWARES': 4 }, cat, 'expense');
    expect(r.situacao).toBe('sugerida');
    if (r.situacao === 'sugerida') expect(r.categoria.categoria_id).toBe('1');
  });

  it('alias coincide; sem par fica sem correspondência; duplicado fica ambíguo', () => {
    const dup = [...cat, c('4', 'Energia', 'expense')];
    const r = previaCorrespondencia({ luz: 1, Outros: 2, ENERGIA: 3 }, dup, 'expense');
    expect(r.map((x) => x.situacao)).toEqual(['sugerida', 'sem_correspondencia', 'ambigua']);
    expect(previaCorrespondencia({ luz: 1 }, cat, 'expense')[0].situacao).toBe('sugerida');
  });
});
