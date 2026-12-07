// Fase 3 (prévia): classificação das indicações históricas e simulação de benefícios.
// Somente leitura: nada aqui grava, confirma vínculo ou aplica desconto.

export type GrupoRegularizacao =
  | 'localizada' | 'ambigua' | 'indicador_nao_localizado' | 'indicado_nao_localizado'
  | 'autoindicacao' | 'invalida' | 'aguardando_financeiro';

export const NOMES_GRUPOS: Record<GrupoRegularizacao, string> = {
  localizada: 'Identidade localizada (sugestão)',
  ambigua: 'Identidade ambígua',
  indicador_nao_localizado: 'Indicador não localizado',
  indicado_nao_localizado: 'Indicado não localizado',
  autoindicacao: 'Possível autoindicação',
  invalida: 'Indicação inválida',
  aguardando_financeiro: 'Aguardando conferência financeira',
};

export const ORDEM_GRUPOS: GrupoRegularizacao[] = ['aguardando_financeiro', 'localizada', 'ambigua', 'indicador_nao_localizado', 'indicado_nao_localizado', 'autoindicacao', 'invalida'];

export function normalizarNome(n: string | null | undefined): string {
  return (n ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
    .replace(/\(.*?\)/g, ' ').replace(/[^A-Z ]/g, ' ').replace(/\s+/g, ' ').trim();
}

const CONECTIVOS = new Set(['DA', 'DE', 'DO', 'DAS', 'DOS', 'E']);
function tokens(n: string) { return normalizarNome(n).split(' ').filter(t => t && !CONECTIVOS.has(t)); }

// Candidato quando todos os termos digitados aparecem no nome completo (nunca o contrário).
export function nomeCompativel(digitado: string, cadastro: string): boolean {
  const d = tokens(digitado); const c = new Set(tokens(cadastro));
  return d.length > 0 && d.every(t => c.has(t));
}

export interface PessoaCadastro { id: string; nome: string }
export interface IndicacaoHistorica {
  id: string; quem_indicou: string; indicado_nome: string; indicador_lead_id: string | null;
}
export interface Classificacao {
  grupo: GrupoRegularizacao; motivo: string;
  candidatosOficiais: PessoaCadastro[]; candidatosCrm: PessoaCadastro[]; indicadoOficial: PessoaCadastro[];
}

export function classificarIndicacao(i: IndicacaoHistorica, oficiais: PessoaCadastro[], crm: PessoaCadastro[]): Classificacao {
  const digitado = normalizarNome(i.quem_indicou);
  const indicadoOficial = oficiais.filter(o => nomeCompativel(i.indicado_nome, o.nome));
  const base = { candidatosOficiais: [] as PessoaCadastro[], candidatosCrm: [] as PessoaCadastro[], indicadoOficial };
  if (i.indicador_lead_id) return { ...base, grupo: 'aguardando_financeiro', motivo: 'Vínculo formal registrado; falta conferência de pagamento.' };
  if (tokens(digitado).length === 0) return { ...base, grupo: 'invalida', motivo: `Campo preenchido com "${i.quem_indicou.trim()}", sem nome de pessoa.` };
  const candidatosOficiais = oficiais.filter(o => nomeCompativel(digitado, o.nome));
  const candidatosCrm = crm.filter(c => nomeCompativel(digitado, c.nome));
  const r = { ...base, candidatosOficiais, candidatosCrm };
  const mesmoNome = normalizarNome(i.indicado_nome) === digitado || nomeCompativel(digitado, i.indicado_nome) && tokens(digitado).length >= 2;
  const mesmoCadastro = candidatosOficiais.length > 0 && candidatosOficiais.every(c => indicadoOficial.some(x => x.id === c.id));
  if (mesmoNome || mesmoCadastro) return { ...r, grupo: 'autoindicacao', motivo: 'O nome do indicador coincide com o do próprio indicado; conferir os cadastros.' };
  if (indicadoOficial.length === 0) return { ...r, grupo: 'indicado_nao_localizado', motivo: 'Indicado sem correspondência no cadastro oficial; mantido pendente.' };
  if (candidatosOficiais.length > 1) return { ...r, grupo: 'ambigua', motivo: `${candidatosOficiais.length} alunos compatíveis no cadastro oficial; confirmar qual é o correto.` };
  if (candidatosOficiais.length === 0) return { ...r, grupo: 'indicador_nao_localizado', motivo: candidatosCrm.length ? 'Existe no CRM, mas não no cadastro oficial ativo.' : 'Nenhum aluno compatível; conferir com a recepção.' };
  return { ...r, grupo: 'localizada', motivo: tokens(digitado).length < 2 ? 'Um único compatível, mas o nome digitado está incompleto; conferência obrigatória.' : 'Um único aluno compatível. Sugestão: exige confirmação humana.' };
}

// ---------- Motor de simulação (regras da Fase 2, pendências mantidas em aberto) ----------
export interface IndicadoSimulado {
  id: string; ativo: boolean | null; adimplente: boolean | null; segundoPagamento: boolean | null; cancelado?: boolean;
}
export interface EntradaSimulacao {
  indicadorId: string; competencia: string; // 'AAAA-MM'
  mensalidade: number | null; // valor contratual real; nunca presumido
  descontoComercialExistente?: number; percentual: number; teto: number | null; // teto pendente => null
  indicados: IndicadoSimulado[];
  jaConcedidos?: Set<string>; // chaves `${competencia}:${indicadoId}`
}
export interface ResultadoSimulacao {
  bruto: number | null; elegiveis: string[]; naoElegiveis: { id: string; motivo: string }[]; duplicados: string[];
  percentualTotal: number; desconto: number | null; final: number | null; tetoPendente: boolean; motivoBloqueio: string | null;
}
const r2 = (v: number) => Math.round(v * 100) / 100;

export function motivoInelegivel(x: IndicadoSimulado): string | null {
  if (x.cancelado) return 'Cancelado';
  if (x.ativo !== true) return x.ativo === false ? 'Inativo' : 'Situação não confirmada';
  if (x.adimplente !== true) return x.adimplente === false ? 'Inadimplente' : 'Adimplência não confirmada';
  if (x.segundoPagamento !== true) return 'Segundo pagamento não confirmado';
  return null;
}

export function simularBeneficio(e: EntradaSimulacao): ResultadoSimulacao {
  const vistos = new Set<string>(); const elegiveis: string[] = []; const naoElegiveis: { id: string; motivo: string }[] = []; const duplicados: string[] = [];
  for (const x of e.indicados) {
    const chave = `${e.competencia}:${x.id}`;
    if (x.id === e.indicadorId) { naoElegiveis.push({ id: x.id, motivo: 'Autoindicação' }); continue; }
    if (vistos.has(x.id) || e.jaConcedidos?.has(chave)) { duplicados.push(x.id); continue; }
    vistos.add(x.id);
    const m = motivoInelegivel(x);
    if (m) naoElegiveis.push({ id: x.id, motivo: m }); else elegiveis.push(x.id);
  }
  let percentualTotal = elegiveis.length * e.percentual;
  if (e.teto != null) percentualTotal = Math.min(percentualTotal, e.teto);
  const base = e.mensalidade == null ? null : e.mensalidade - (e.descontoComercialExistente ?? 0);
  const valido = base != null && Number.isFinite(base) && base > 0;
  const desconto = valido ? r2(base! * percentualTotal / 100) : null;
  return {
    bruto: valido ? r2(base!) : null, elegiveis, naoElegiveis, duplicados, percentualTotal,
    desconto, final: valido ? r2(base! - desconto!) : null, tetoPendente: e.teto == null,
    motivoBloqueio: valido ? null : 'Mensalidade contratual oficial não disponível',
  };
}

export function somaMensal(valores: (number | null)[]) {
  return r2(valores.reduce<number>((s, v) => s + (typeof v === 'number' && Number.isFinite(v) ? v : 0), 0));
}
