import { classificarIndicacao, type IndicacaoHistorica, type PessoaCadastro } from './clubeIndicacoesRegularizacao';
import { processarCompetencia, type SituacaoContrato } from './clubeIndicacoesMotor';

export const SETUBAL_INDICACOES = '00000000-0000-0000-0000-000000000000';
export const competenciaRecife = (agora = new Date()) => {
  const partes = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife', year: 'numeric', month: '2-digit' }).formatToParts(agora);
  return `${partes.find(p => p.type === 'year')!.value}-${partes.find(p => p.type === 'month')!.value}`;
};
export interface CadastroIndicacoes extends PessoaCadastro { status: string | null; sincronizado_em?: string | null }
export interface RegistroCentral { id: string; interacao_id: string | null; indicado_abc_id: number; indicador_abc_id: number | null; indicado_nome: string; indicador_nome: string | null; status: string; registrado_em: string }
/** Modelo interno de evidência. Não é um contrato inventado de API: nenhum endpoint é ligado a ele sem homologação. */
export interface FinanceiroVerificado {
  unidadeId: string; abcId: string; contratoId: string; competencia: string; sincronizadoEm: string;
  situacao: SituacaoContrato; mensalidade: number | null; historicoCompleto: boolean;
  pagamentos: { id: string; competenciaMensalidade: string | null; valor: number; confirmado: boolean; estornado: boolean; natureza: 'mensalidade_integral' | 'parcela' | 'antecipacao' | 'liquidacao_bancaria' }[];
}
export function mensalidadesPagas(f: FinanceiroVerificado): number | null {
  if (!f.historicoCompleto) return null;
  const ids = new Map<string, string>(), meses = new Set<string>();
  for (const p of f.pagamentos) {
    if (!p.id || !Number.isFinite(p.valor)) return null;
    const evidencia = JSON.stringify(p);
    if (ids.has(p.id)) { if (ids.get(p.id) !== evidencia) return null; continue; }
    ids.set(p.id, evidencia);
    if (p.natureza === 'mensalidade_integral' && p.confirmado && !p.estornado && p.valor > 0) {
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(p.competenciaMensalidade ?? '')) return null;
      meses.add(p.competenciaMensalidade!);
    }
  }
  return meses.size;
}
export interface LinhaCentral { id: string; indicado: string; indicador: string; indicadorCodigo: string | null; confirmado: boolean; motivos: string[]; elegivel: boolean }
export interface GrupoCentral { chave: string; nome: string; codigo: string | null; confirmado: boolean; total: number; elegiveis: number; pendentes: number; mensalidade: number | null; percentual: number | null; desconto: number | null; mensalidadeFinal: number | null; linhas: LinhaCentral[] }
export function montarCentral(historicos: IndicacaoHistorica[], registros: RegistroCentral[], oficiais: CadastroIndicacoes[], competencia: string, financeiros: FinanceiroVerificado[] = [], agora = Date.now()) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(competencia)) throw new Error('Competência inválida');
  const financeiro = (abcId: string) => {
    const encontrados = financeiros.filter(f => f.unidadeId === SETUBAL_INDICACOES && f.abcId === abcId && f.competencia === competencia && f.contratoId && Number.isFinite(Date.parse(f.sincronizadoEm)) && Date.parse(f.sincronizadoEm) <= agora && agora - Date.parse(f.sincronizadoEm) <= 48 * 3600000);
    return encontrados.length === 1 ? encontrados[0] : null;
  };
  const grupos = new Map<string, GrupoCentral>();
  const cobertura = new Map<string, boolean>();
  const acrescentar = (id: string, indicado: string, nome: string, codigo: string | null, confirmado: boolean, motivos: string[], elegivel = false) => {
    // Textos históricos são agrupados como rótulos, jamais como identidades oficiais.
    const chave = confirmado ? `abc:${codigo}` : `texto:${nome}`;
    const g = grupos.get(chave) ?? { chave, nome, codigo, confirmado, total: 0, elegiveis: 0, pendentes: 0, mensalidade: null, percentual: null, desconto: null, mensalidadeFinal: null, linhas: [] };
    g.total++; g.elegiveis += Number(elegivel); g.pendentes += Number(!elegivel);
    g.linhas.push({ id, indicado, indicador: nome, indicadorCodigo: codigo, confirmado, motivos, elegivel }); grupos.set(chave, g);
  };
  for (const h of historicos) {
    if (registros.some(r => r.status === 'confirmada' && r.interacao_id === h.id)) continue;
    const c = classificarIndicacao({ ...h, indicador_lead_id: null }, oficiais, []);
    acrescentar(h.id, h.indicado_nome, h.quem_indicou, null, false, [c.motivo, 'Vínculo pelos dois códigos ABC ainda não confirmado pela recepção.', 'EVO OS: sem mensalidade contratual e histórico de mensalidades pagas verificáveis.']);
  }
  const confirmadas = registros.filter(r => r.status === 'confirmada');
  for (const r of confirmadas) {
    const f = financeiro(String(r.indicado_abc_id));
    const pagamentos = f ? mensalidadesPagas(f) : null;
    const m = processarCompetencia({ abcId: String(r.indicador_abc_id), mensalidadeContratual: null, indicados: [{ abcId: String(r.indicado_abc_id), situacao: f?.situacao ?? null, pagamentosConfirmados: pagamentos, indicadoEm: r.registrado_em.slice(0, 10) }] }, competencia);
    const l = m.linhas[0];
    cobertura.set(r.id, !['pendente_dados', 'pendente_regra', 'duplicado'].includes(l.status));
    acrescentar(r.id, r.indicado_nome, r.indicador_nome ?? 'Indicador sem nome', String(r.indicador_abc_id), true, [l.motivo], l.status === 'elegivel');
  }
  for (const g of grupos.values()) {
    if (!g.confirmado || !g.codigo) continue;
    const f = financeiro(g.codigo);
    g.mensalidade = f?.mensalidade != null && Number.isFinite(f.mensalidade) && f.mensalidade > 0 ? f.mensalidade : null;
    // Parcial não é total: valores só calculáveis com cobertura financeira de todo o grupo.
    const completo = g.linhas.every(l => cobertura.get(l.id) === true) && g.mensalidade !== null && f?.situacao === 'ativo';
    if (completo) {
      g.percentual = g.elegiveis * 5; g.desconto = Math.round(g.mensalidade! * g.percentual) / 100;
      g.mensalidadeFinal = Math.round((g.mensalidade! - g.desconto) * 100) / 100;
    }
  }
  const lista = [...grupos.values()].sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome, 'pt-BR'));
  return { grupos: lista, linhas: lista.flatMap(g => g.linhas), total: lista.reduce((s, g) => s + g.total, 0), elegiveis: lista.reduce((s, g) => s + g.elegiveis, 0), pendentes: lista.reduce((s, g) => s + g.pendentes, 0), concessaoRealBloqueada: true as const };
}