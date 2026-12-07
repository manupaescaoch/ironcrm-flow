import { SETUBAL_INDICACOES } from './clubeIndicacoesCentral';

export const ESTADOS_FINANCEIROS = {
  confirmacao_pendente: 'Confirmação pendente',
  segundo_pagamento_pendente: 'Segundo pagamento pendente',
  conferencia_financeira_pendente: 'Conferência financeira pendente',
  evidencia_manual_validada: 'Evidência manual validada',
  evidencia_automatica_validada: 'Evidência automática validada (futuro)',
  beneficio_simulado: 'Benefício simulado',
} as const;
export type EstadoFinanceiro = keyof typeof ESTADOS_FINANCEIROS;
export interface CompetenciaManual {
  competencia: string; devidoCentavos: number | null; pagoCentavos: number | null;
  referencia: string; integralOficial: boolean;
}
export interface ConferenciaManual {
  abcId: number; contratoAbcId: string; referenciaContrato: string;
  coberturaCompleta: boolean; competencias: CompetenciaManual[];
}
export const podeConferirFinanceiro = (unidade: string, papel: string | null, confirmado: boolean) =>
  unidade === SETUBAL_INDICACOES && confirmado && (papel === 'admin' || papel === 'gerente');
/** Avalia somente evidência: nunca determina elegibilidade comercial ou calcula benefício. */
export function avaliarConferenciaManual(d: ConferenciaManual, abcEsperado: number, confirmado: boolean, hoje = new Date()) {
  const base = { elegibilidadeFinal: false as const, beneficioSimulado: null, origem: 'manual' as const };
  if (!confirmado) return { ...base, estado: 'confirmacao_pendente' as EstadoFinanceiro, motivos: ['Confirme primeiro a identidade da indicação.'], pagas: null };
  const motivos: string[] = [];
  if (!Number.isSafeInteger(d.abcId) || d.abcId <= 0 || d.abcId !== abcEsperado) motivos.push('Código ABC não corresponde ao indicado.');
  if (!/^\d+$/.test(d.contratoAbcId) || BigInt(d.contratoAbcId || '0') <= 0n || !d.referenciaContrato.trim()) motivos.push('Contrato ABC e referência oficial obrigatórios.');
  if (!d.coberturaCompleta || d.competencias.length === 0) motivos.push('Cobertura de mensalidades não comprovada.');
  const meses = new Set<string>();
  const atual = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife', year: 'numeric', month: '2-digit' }).formatToParts(hoje);
  const limite = `${atual.find(p => p.type === 'year')!.value}-${atual.find(p => p.type === 'month')!.value}`;
  for (const p of d.competencias) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(p.competencia) || p.competencia > limite || meses.has(p.competencia)) motivos.push('Competências inválidas, futuras ou repetidas.');
    meses.add(p.competencia);
    if (!p.integralOficial || !p.referencia.trim() || !Number.isSafeInteger(p.devidoCentavos) || p.devidoCentavos! <= 0 || !Number.isSafeInteger(p.pagoCentavos) || p.pagoCentavos !== p.devidoCentavos) motivos.push('Pagamento positivo isolado, parcial ou sem prova oficial não comprova mensalidade integral.');
  }
  const pagas = motivos.length ? null : meses.size;
  return { ...base, pagas, estado: (motivos.length ? 'conferencia_financeira_pendente' : pagas! < 2 ? 'segundo_pagamento_pendente' : 'evidencia_manual_validada') as EstadoFinanceiro,
    motivos: [...new Set([...motivos, 'Elegibilidade final bloqueada pelas regras comerciais pendentes.'])] };
}
/** Caminho informado pela direção; ainda sem contrato de resposta homologado ou consumidor conectado. */
export const FINANCEIRO_FUTURO = Object.freeze({ caminho: '/gateway/referral-finance', consumidorConectado: false, credenciaisConfiguradas: false });
