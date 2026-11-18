import { recifeDay, validDay } from '../_shared/comercialRegras.ts';

export type Recorte =
  | { tipo: 'dia'; data?: string }
  | { tipo: 'ultimos_7_dias' }
  | { tipo: 'ultimos_30_dias' }
  | { tipo: 'mes_atual' }
  | { tipo: 'personalizado'; inicio: string; fim: string };

export interface Periodo {
  tipo: Recorte['tipo'];
  inicio: string;            // primeiro dia (inclusivo), America/Recife
  fim: string;               // último dia (inclusivo)
  fim_exclusivo: string;     // dia seguinte ao último
  inicio_ts: string;         // início em horário de Recife
  fim_ts: string;            // fim exclusivo; com corte, o horário de corte do último dia
  dias: number;
  corte: string | null;
  referencia_ts: string;     // momento usado para classificar pendências (agora ou o corte)
}

export const MAX_DIAS = 366;
const DAY = 86400000;
export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10);
export const diffDays = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / DAY);
export const recifeTs = (day: string, hhmm = '00:00') => `${day}T${hhmm}:00-03:00`;

export class PeriodoInvalido extends Error {}

export function resolverPeriodo(recorte: Recorte, corte: string | null, now = new Date()): Periodo {
  const hoje = recifeDay(now.toISOString());
  let inicio: string; let fim: string;
  switch (recorte.tipo) {
    case 'dia': inicio = fim = recorte.data ?? hoje; break;
    case 'ultimos_7_dias': fim = hoje; inicio = addDays(hoje, -6); break;
    case 'ultimos_30_dias': fim = hoje; inicio = addDays(hoje, -29); break;
    case 'mes_atual': fim = hoje; inicio = `${hoje.slice(0, 7)}-01`; break;
    case 'personalizado': inicio = recorte.inicio; fim = recorte.fim; break;
  }
  if (!validDay(inicio) || !validDay(fim)) throw new PeriodoInvalido('data inválida');
  if (fim < inicio) throw new PeriodoInvalido('fim anterior ao início');
  const dias = diffDays(inicio, fim) + 1;
  if (dias > MAX_DIAS) throw new PeriodoInvalido(`período acima de ${MAX_DIAS} dias`);
  const fim_exclusivo = addDays(fim, 1);
  const fim_ts = corte ? recifeTs(fim, corte) : recifeTs(fim_exclusivo);
  const referencia = Math.min(now.getTime(), Date.parse(fim_ts));
  return {
    tipo: recorte.tipo, inicio, fim, fim_exclusivo, inicio_ts: recifeTs(inicio), fim_ts, dias, corte,
    referencia_ts: new Date(referencia).toISOString(),
  };
}

export const dentro = (ts: string | null | undefined, p: Pick<Periodo, 'inicio_ts' | 'fim_ts'>) =>
  !!ts && Date.parse(ts) >= Date.parse(p.inicio_ts) && Date.parse(ts) < Date.parse(p.fim_ts);
