import { describe, it, expect } from 'bun:test';
import { classificarIndicacao, simularBeneficio, somaMensal } from './clubeIndicacoesRegularizacao';

const oficiais = [
  { id: '1', nome: 'SILVIO GUSTAVO SOUZA' }, { id: '2', nome: 'SILVIO GUSTAVO SOUZA FILHO' },
  { id: '3', nome: 'MARJORY FARIAS LIMA' }, { id: '4', nome: 'ALICE MARIA BEZERRA' },
  { id: '5', nome: 'MARIA VITORIA MOURY FERNANDES' }, { id: '6', nome: 'ANA LUIZA FELDMAN' },
];
const ind = (quem: string, indicado: string, v: string | null = null) => ({ id: 'x', quem_indicou: quem, indicado_nome: indicado, indicador_lead_id: v });
const ok = { ativo: true, adimplente: true, segundoPagamento: true };

describe('classificação das indicações históricas', () => {
  it('indicador "0" é inválido', () => expect(classificarIndicacao(ind('0', 'ALICE MARIA BEZERRA'), oficiais, []).grupo).toBe('invalida'));
  it('homônimos (pai e filho) ficam ambíguos', () => expect(classificarIndicacao(ind('SILVIO GUSTAVO', 'ALICE MARIA BEZERRA'), oficiais, []).grupo).toBe('ambigua'));
  it('um único compatível é só sugestão', () => expect(classificarIndicacao(ind('MARJORY', 'ALICE MARIA BEZERRA'), oficiais, []).grupo).toBe('localizada'));
  it('indicado sem cadastro oficial fica pendente', () => expect(classificarIndicacao(ind('MARJORY', 'PEDRO BARR0S'), oficiais, []).grupo).toBe('indicado_nao_localizado'));
  it('indicador ausente vai para a recepção', () => expect(classificarIndicacao(ind('RAQUEL LIMA', 'ALICE MARIA BEZERRA'), oficiais, []).grupo).toBe('indicador_nao_localizado'));
  it('mesmo nome do indicado é possível autoindicação', () => expect(classificarIndicacao(ind('ANA LUIZA FELDMAN', 'ANA LUIZA FELDMAN'), oficiais, []).grupo).toBe('autoindicacao'));
  it('vínculo formal aguarda conferência financeira', () => expect(classificarIndicacao(ind('X', 'Y', 'lead'), oficiais, []).grupo).toBe('aguardando_financeiro'));
});

describe('simulação de benefícios', () => {
  const base = { indicadorId: 'A', competencia: '2026-12', percentual: 5, teto: null as number | null };
  it('indicação válida: 5% sobre a mensalidade real', () => {
    const r = simularBeneficio({ ...base, mensalidade: 599.9, indicados: [{ id: 'B', ...ok }] });
    expect(r.desconto).toBe(30); expect(r.final).toBe(569.9);
  });
  it('múltiplos indicados acumulam', () => expect(simularBeneficio({ ...base, mensalidade: 500, indicados: [{ id: 'B', ...ok }, { id: 'C', ...ok }, { id: 'D', ...ok }] }).desconto).toBe(75));
  it('duplicidade e reprocessamento não repetem desconto', () => {
    const r = simularBeneficio({ ...base, mensalidade: 500, indicados: [{ id: 'B', ...ok }, { id: 'B', ...ok }, { id: 'C', ...ok }], jaConcedidos: new Set(['2026-12:C']) });
    expect(r.elegiveis).toEqual(['B']); expect(r.duplicados).toEqual(['B', 'C']); expect(r.desconto).toBe(25);
  });
  it('sem segundo pagamento, inadimplente ou cancelado não conta', () => {
    const r = simularBeneficio({ ...base, mensalidade: 500, indicados: [{ id: 'B', ...ok, segundoPagamento: false }, { id: 'C', ...ok, adimplente: false }, { id: 'D', ...ok, cancelado: true }] });
    expect(r.desconto).toBe(0); expect(r.naoElegiveis.map(n => n.motivo)).toEqual(['Segundo pagamento não confirmado', 'Inadimplente', 'Cancelado']);
  });
  it('autoindicação não gera desconto', () => expect(simularBeneficio({ ...base, mensalidade: 500, indicados: [{ id: 'A', ...ok }] }).desconto).toBe(0));
  it('sem mensalidade oficial não presume R$ 539', () => {
    const r = simularBeneficio({ ...base, mensalidade: null, indicados: [{ id: 'B', ...ok }] });
    expect(r.desconto).toBeNull(); expect(r.motivoBloqueio).not.toBeNull();
  });
  it('alteração de mensalidade muda o cálculo e desconto comercial é abatido antes', () => {
    expect(simularBeneficio({ ...base, mensalidade: 600, descontoComercialExistente: 100, indicados: [{ id: 'B', ...ok }] }).desconto).toBe(25);
  });
  it('teto só limita quando aprovado; sem teto fica sinalizado', () => {
    const ids = ['B', 'C', 'D', 'E'].map(id => ({ id, ...ok }));
    expect(simularBeneficio({ ...base, teto: 15, mensalidade: 500, indicados: ids }).percentualTotal).toBe(15);
    expect(simularBeneficio({ ...base, mensalidade: 500, indicados: ids }).tetoPendente).toBe(true);
  });
  it('revalidação mensal: nova competência recalcula', () => {
    const conc = new Set(['2026-11:B']);
    expect(simularBeneficio({ ...base, competencia: '2026-12', mensalidade: 500, indicados: [{ id: 'B', ...ok }], jaConcedidos: conc }).desconto).toBe(25);
  });
  it('receita mensal soma valores mensais sem dividir por 12', () => expect(somaMensal([539, 539.9, null, 448])).toBe(1526.9));
});
