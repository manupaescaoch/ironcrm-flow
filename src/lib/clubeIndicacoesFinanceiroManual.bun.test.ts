import { describe, it, expect } from 'bun:test';
import { avaliarConferenciaManual, podeConferirFinanceiro, FINANCEIRO_FUTURO, type ConferenciaManual } from './clubeIndicacoesFinanceiroManual';
import { SETUBAL_INDICACOES } from './clubeIndicacoesCentral';
const hoje = new Date('2026-12-07T12:00:00Z');
const mes = (competencia = '2026-10') => ({ competencia, devidoCentavos: 10000, pagoCentavos: 10000, referencia: 'DOC OFICIAL', integralOficial: true });
const dados = (): ConferenciaManual => ({ abcId: 3, contratoAbcId: '42', referenciaContrato: 'CONTRATO OFICIAL', coberturaCompleta: true, competencias: [mes(), mes('2026-11')] });
const avaliar = (d = dados(), abc = 3, confirmado = true) => avaliarConferenciaManual(d, abc, confirmado, hoje);
describe('Fase 7 — evidência manual sem concessão', () => {
 it('somente gerência/admin com papel confirmado em Setúbal', () => {
  for (const p of ['recepcao','comercial','coordenador',null]) expect(podeConferirFinanceiro(SETUBAL_INDICACOES,p,true)).toBe(false);
  expect(podeConferirFinanceiro(SETUBAL_INDICACOES,'gerente',true)).toBe(true);
  expect(podeConferirFinanceiro('outra','admin',true)).toBe(false);
  expect(podeConferirFinanceiro(SETUBAL_INDICACOES,'admin',false)).toBe(false);
 });
 it('duas competências oficiais não concedem elegibilidade final', () => { const r=avaliar(); expect(r.estado).toBe('evidencia_manual_validada'); expect(r.pagas).toBe(2); expect(r.elegibilidadeFinal).toBe(false); expect(r.beneficioSimulado).toBeNull(); });
 it('uma competência aguarda segundo pagamento', () => { const d=dados(); d.competencias.pop(); expect(avaliar(d).estado).toBe('segundo_pagamento_pendente'); });
 it('não aceita pagamento positivo isolado, parcial ou sem cobertura', () => {
  for (const patch of [{integralOficial:false},{pagoCentavos:1},{referencia:''},{devidoCentavos:null}]) { const d=dados(); Object.assign(d.competencias[0],patch); expect(avaliar(d).pagas).toBeNull(); }
  expect(avaliar({...dados(),coberturaCompleta:false}).pagas).toBeNull();
 });
 it('meses repetidos, futuros e inválidos são inconclusivos', () => { for (const m of ['2026-10','2027-01','2026-13']) { const d=dados(); d.competencias[1].competencia=m; expect(avaliar(d).estado).toBe('conferencia_financeira_pendente'); } });
 it('identidade e contrato obrigatórios', () => { expect(avaliar(dados(),4).pagas).toBeNull(); expect(avaliar({...dados(),contratoAbcId:''}).pagas).toBeNull(); expect(avaliar({...dados(),contratoAbcId:'ABC'}).pagas).toBeNull(); expect(avaliar({...dados(),referenciaContrato:''}).pagas).toBeNull(); });
 it('indicação não confirmada permanece pendente', () => expect(avaliar(dados(),3,false).estado).toBe('confirmacao_pendente'));
 it('integração futura não conecta nem configura credenciais', () => { expect(FINANCEIRO_FUTURO.caminho).toBe('/gateway/referral-finance'); expect(FINANCEIRO_FUTURO.consumidorConectado).toBe(false); expect(FINANCEIRO_FUTURO.credenciaisConfiguradas).toBe(false); });
});
