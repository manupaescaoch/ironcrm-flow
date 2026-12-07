// Fase 4: motor de benefícios em SIMULAÇÃO. Nunca aplica desconto nem grava.
// Regras pendentes da direção ficam null e bloqueiam a concessão quando o caso depende delas.

export interface ParametrosBeneficio {
  percentual: number;            // 5% por indicado elegível (aprovado)
  pagamentosMinimos: number;     // elegível após o 2º pagamento confirmado (aprovado)
  teto: number | null;           // % máximo — pendente
  inadimplencia: 'suspende' | 'mantem' | null;  // pendente
  trancamento: 'suspende' | 'mantem' | null;    // pendente
  cancelamento: 'encerra' | null;               // pendente
  reativacao: 'reinicia' | 'retoma' | null;     // pendente
  dataCorte: string | null;      // 'AAAA-MM-DD' — pendente
}
export const PARAMETROS_HOMOLOGACAO: ParametrosBeneficio = {
  percentual: 5, pagamentosMinimos: 2, teto: null, inadimplencia: null, trancamento: null, cancelamento: null, reativacao: null, dataCorte: null,
};

export type SituacaoContrato = 'ativo' | 'inadimplente' | 'trancado' | 'cancelado' | 'reativado' | null;
export interface IndicadoMotor { abcId: string; situacao: SituacaoContrato; pagamentosConfirmados: number | null; indicadoEm: string }
export interface IndicadorMotor { abcId: string; mensalidadeContratual: number | null; indicados: IndicadoMotor[] }
export type StatusLinha = 'elegivel' | 'carencia' | 'inelegivel' | 'pendente_dados' | 'pendente_regra' | 'duplicado';
export interface LinhaBeneficio { chave: string; indicadoAbcId: string; status: StatusLinha; motivo: string }
export interface ResultadoMotor {
  competencia: string; indicadorAbcId: string; linhas: LinhaBeneficio[];
  percentual: number; descontoSimulado: number | null; tetoPendente: boolean; bloqueio: string | null;
}

const r2 = (v: number) => Math.round(v * 100) / 100;
export const chaveBeneficio = (competencia: string, indicador: string, indicado: string) => `${competencia}:${indicador}:${indicado}`;

function avaliar(x: IndicadoMotor, p: ParametrosBeneficio): { status: StatusLinha; motivo: string } {
  if (p.dataCorte && x.indicadoEm < p.dataCorte) return { status: 'inelegivel', motivo: 'Anterior à data de corte' };
  if (!p.dataCorte) {/* data de corte pendente não bloqueia sozinha: só limita quando definida */}
  if (x.situacao == null) return { status: 'pendente_dados', motivo: 'Situação contratual não confirmada no ABC' };
  if (x.pagamentosConfirmados == null) return { status: 'pendente_dados', motivo: 'Pagamentos não confirmados' };
  const regra = { inadimplente: p.inadimplencia, trancado: p.trancamento, cancelado: p.cancelamento, reativado: p.reativacao } as const;
  if (x.situacao !== 'ativo') {
    const r = regra[x.situacao];
    if (r == null) return { status: 'pendente_regra', motivo: `Regra de ${x.situacao === 'reativado' ? 'reativação' : x.situacao} pendente da direção` };
    if (r === 'suspende' || r === 'encerra') return { status: 'inelegivel', motivo: `Aluno ${x.situacao}` };
    if (r === 'reinicia' && x.pagamentosConfirmados < p.pagamentosMinimos) return { status: 'carencia', motivo: 'Reativado: aguardando novos pagamentos' };
  }
  if (x.pagamentosConfirmados < p.pagamentosMinimos) return { status: 'carencia', motivo: `${x.pagamentosConfirmados} de ${p.pagamentosMinimos} pagamentos confirmados` };
  return { status: 'elegivel', motivo: 'Elegível' };
}

/** Revalida uma competência inteira a partir dos dados atuais (sem herdar o mês anterior). Idempotente. */
export function processarCompetencia(ind: IndicadorMotor, competencia: string, p: ParametrosBeneficio = PARAMETROS_HOMOLOGACAO): ResultadoMotor {
  const vistos = new Set<string>();
  const linhas: LinhaBeneficio[] = [];
  for (const x of ind.indicados) {
    const chave = chaveBeneficio(competencia, ind.abcId, x.abcId);
    if (x.abcId === ind.abcId) { linhas.push({ chave, indicadoAbcId: x.abcId, status: 'inelegivel', motivo: 'Autoindicação' }); continue; }
    if (vistos.has(chave)) { linhas.push({ chave, indicadoAbcId: x.abcId, status: 'duplicado', motivo: 'Indicado repetido' }); continue; }
    vistos.add(chave);
    linhas.push({ chave, indicadoAbcId: x.abcId, ...avaliar(x, p) });
  }
  const elegiveis = linhas.filter(l => l.status === 'elegivel').length;
  let percentual = elegiveis * p.percentual;
  if (p.teto != null) percentual = Math.min(percentual, p.teto);
  const m = ind.mensalidadeContratual;
  const valido = m != null && Number.isFinite(m) && m > 0;
  return {
    competencia, indicadorAbcId: ind.abcId, linhas, percentual,
    descontoSimulado: valido ? r2(m! * percentual / 100) : null,
    tetoPendente: p.teto == null,
    bloqueio: valido ? null : 'Mensalidade contratual oficial não disponível — nenhum benefício concedido',
  };
}

/** Consolida no histórico apenas chaves ainda não processadas; reprocessar não duplica. */
export function consolidarHistorico(historico: Map<string, LinhaBeneficio>, r: ResultadoMotor): { novas: number; alteradas: number } {
  let novas = 0, alteradas = 0;
  for (const l of r.linhas) {
    const atual = historico.get(l.chave);
    if (!atual) { novas++; historico.set(l.chave, l); }
    else if (atual.status !== l.status) { alteradas++; historico.set(l.chave, l); }
  }
  return { novas, alteradas };
}
