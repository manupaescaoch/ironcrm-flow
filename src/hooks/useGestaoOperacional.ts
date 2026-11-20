import { useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { cacheRetratos, chaveEscopo } from '@/lib/cacheConsultas';
import { startOfWeek, endOfWeek, subWeeks, startOfMonth, endOfMonth, subMonths, format } from 'date-fns';


export interface MetaUnidade {
  id: string;
  unidade_id: string;
  capacidade_alunos: number;
  meta_ocupacao_pct: number;
  meta_matriculas_semana: number;
  meta_receita_mes: number;
  meta_taxa_comparecimento_pct: number;
  meta_taxa_conversao_pct: number;
  alunos_ativos_manual: number;
  ticket_medio_real: number;
  meta_alunos_mes: number;
  supermeta_alunos_mes: number;
  evasao_pct_manual: number;
  cac_manual: number;
}

export interface UnidadeKPIs {
  unidade_id: string;
  unidade_nome: string;
  meta: MetaUnidade | null;
  alunos_ativos: number;
  matriculas_semana: number;
  matriculas_semana_anterior: number;
  cancelamentos_semana: number;
  cancelamentos_semana_anterior: number;
  comparecimentos_semana: number;
  experimentais_semana: number;
  taxa_comparecimento: number;
  taxa_comparecimento_anterior: number;
  taxa_conversao: number;
  taxa_conversao_anterior: number;
  follow_ups_pendentes: number;
  follow_ups_atrasados_24h: number;
  receita_mes: number;
  receita_mes_anterior: number;
  ocupacao_pct: number;
  ticket_medio_real: number;
  receita_recorrente_projetada: number;
  meta_alunos_mes: number;
  supermeta_alunos_mes: number;
  cancelamentos_mes: number;
  matriculas_mes: number;
  investimento_mes: number;
  evasao_pct_mes: number;
  cac: number | null;
  cac_calculado: number | null;
  cac_manual: number | null;
  alertas: string[];
}


export interface SeriesPoint {
  semana: string;
  matriculas: number;
  cancelamentos: number;
  ocupacao: number;
}

const monday = (d: Date) => startOfWeek(d, { weekStartsOn: 1 });
const sunday = (d: Date) => endOfWeek(d, { weekStartsOn: 1 });

async function fetchUnidadeKPIs(unidade_id: string, unidade_nome: string, meta: MetaUnidade | null, refDate: Date): Promise<UnidadeKPIs> {
  const now = new Date();
  const wkStart = monday(now);
  const wkEnd = sunday(now);
  const prevStart = monday(subWeeks(now, 1));
  const prevEnd = sunday(subWeeks(now, 1));
  const monthStart = startOfMonth(refDate);
  const monthEnd = endOfMonth(refDate);
  const prevMonthStart = startOfMonth(subMonths(refDate, 1));
  const prevMonthEnd = endOfMonth(subMonths(refDate, 1));


  const iso = (d: Date) => d.toISOString();
  const dateOnly = (d: Date) => format(d, 'yyyy-MM-dd');

  // Alunos ativos = valor manual definido em gestao_metas
  const alunosAtivos = meta?.alunos_ativos_manual ?? 0;

  // Matrículas (semana atual e anterior) — usar data_fechamento
  const { data: matrSem } = await supabase
    .from('interacoes')
    .select('id, valor_plano, data_fechamento')
    .eq('unidade_id', unidade_id)
    .eq('fechou_matricula', true)
    .gte('data_fechamento', dateOnly(wkStart))
    .lte('data_fechamento', dateOnly(wkEnd));
  const { data: matrAnt } = await supabase
    .from('interacoes')
    .select('id')
    .eq('unidade_id', unidade_id)
    .eq('fechou_matricula', true)
    .gte('data_fechamento', dateOnly(prevStart))
    .lte('data_fechamento', dateOnly(prevEnd));

  // Cancelamentos: leads matriculados que foram inativados na semana
  const { count: cancSem } = await supabase
    .from('leads')
    .select('id', { count: 'exact', head: true })
    .eq('unidade_id', unidade_id)
    .eq('is_matriculado', true)
    .eq('ativo', false)
    .gte('updated_at', iso(wkStart))
    .lte('updated_at', iso(wkEnd));
  const { count: cancAnt } = await supabase
    .from('leads')
    .select('id', { count: 'exact', head: true })
    .eq('unidade_id', unidade_id)
    .eq('is_matriculado', true)
    .eq('ativo', false)
    .gte('updated_at', iso(prevStart))
    .lte('updated_at', iso(prevEnd));

  // Experimentais agendadas e comparecimentos da semana
  const { data: expSem } = await supabase
    .from('interacoes')
    .select('id, compareceu, data_experimental')
    .eq('unidade_id', unidade_id)
    .eq('agendou_experimental', true)
    .gte('data_experimental', dateOnly(wkStart))
    .lte('data_experimental', dateOnly(wkEnd));
  const { data: expAnt } = await supabase
    .from('interacoes')
    .select('id, compareceu')
    .eq('unidade_id', unidade_id)
    .eq('agendou_experimental', true)
    .gte('data_experimental', dateOnly(prevStart))
    .lte('data_experimental', dateOnly(prevEnd));

  const experimentais = (expSem ?? []).length;
  const comparecimentos = (expSem ?? []).filter(e => e.compareceu === true).length;
  const taxaComp = experimentais > 0 ? Math.round((comparecimentos / experimentais) * 100) : 0;
  const expAntTotal = (expAnt ?? []).length;
  const compAnt = (expAnt ?? []).filter(e => e.compareceu === true).length;
  const taxaCompAnt = expAntTotal > 0 ? Math.round((compAnt / expAntTotal) * 100) : 0;

  const matriculas = (matrSem ?? []).length;
  const matriculasAnt = (matrAnt ?? []).length;
  const taxaConv = comparecimentos > 0 ? Math.round((matriculas / comparecimentos) * 100) : 0;
  const taxaConvAnt = compAnt > 0 ? Math.round((matriculasAnt / compAnt) * 100) : 0;

  // Follow-ups pendentes (total e atrasados 24h)
  const { count: fuPend } = await supabase
    .from('follow_ups')
    .select('id', { count: 'exact', head: true })
    .eq('unidade_id', unidade_id)
    .eq('status', 'pendente');
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const { count: fuAtrasados } = await supabase
    .from('follow_ups')
    .select('id', { count: 'exact', head: true })
    .eq('unidade_id', unidade_id)
    .eq('status', 'pendente')
    .lte('data_prevista', dateOnly(yesterday));

  // Receita do mês (sum valor_plano de matrículas fechadas no mês)
  const { data: receitaRows } = await supabase
    .from('interacoes')
    .select('valor_plano, data_fechamento')
    .eq('unidade_id', unidade_id)
    .eq('fechou_matricula', true)
    .gte('data_fechamento', dateOnly(monthStart))
    .lte('data_fechamento', dateOnly(monthEnd));
  const receita = (receitaRows ?? []).reduce((s, r: any) => s + Number(r.valor_plano || 0), 0);

  const { data: receitaAntRows } = await supabase
    .from('interacoes')
    .select('valor_plano')
    .eq('unidade_id', unidade_id)
    .eq('fechou_matricula', true)
    .gte('data_fechamento', dateOnly(prevMonthStart))
    .lte('data_fechamento', dateOnly(prevMonthEnd));
  const receitaAnt = (receitaAntRows ?? []).reduce((s, r: any) => s + Number(r.valor_plano || 0), 0);

  // Matrículas do mês
  const { count: matrMesCount } = await supabase
    .from('interacoes')
    .select('id', { count: 'exact', head: true })
    .eq('unidade_id', unidade_id)
    .eq('fechou_matricula', true)
    .gte('data_fechamento', dateOnly(monthStart))
    .lte('data_fechamento', dateOnly(monthEnd));
  const matriculasMes = matrMesCount ?? 0;

  // Cancelamentos do mês (alunos matriculados inativados no mês)
  const { count: cancMesCount } = await supabase
    .from('leads')
    .select('id', { count: 'exact', head: true })
    .eq('unidade_id', unidade_id)
    .eq('is_matriculado', true)
    .eq('ativo', false)
    .gte('updated_at', iso(monthStart))
    .lte('updated_at', iso(monthEnd));
  const cancelamentosMes = cancMesCount ?? 0;

  // Investimento de marketing do mês (períodos que se sobrepõem)
  const { data: invRows } = await supabase
    .from('investimentos_marketing')
    .select('valor, data_inicio, data_fim')
    .eq('unidade_id', unidade_id)
    .lte('data_inicio', dateOnly(monthEnd))
    .gte('data_fim', dateOnly(monthStart));
  const investimentoMes = (invRows ?? []).reduce((s, r: any) => s + Number(r.valor || 0), 0);

  // Evasão % manual e CAC (calculado a partir do investimento e das matrículas do mês)
  const evasaoPctMes = Number(meta?.evasao_pct_manual ?? 0);
  const cacManual = meta?.cac_manual ? Number(meta.cac_manual) : null;
  const cacCalculado = investimentoMes > 0 && matriculasMes > 0
    ? Math.round((investimentoMes / matriculasMes) * 100) / 100
    : null;
  const cac = cacCalculado ?? cacManual;


  const capacidade = meta?.capacidade_alunos ?? 0;
  const ocupacaoPct = capacidade > 0 ? Math.round(((alunosAtivos ?? 0) / capacidade) * 100) : 0;

  // Alertas
  const alertas: string[] = [];
  const metaOcup = meta?.meta_ocupacao_pct ?? 80;
  if (taxaComp < 75 && experimentais > 0) alertas.push(`Taxa de comparecimento (${taxaComp}%) abaixo de 75%`);
  if ((fuAtrasados ?? 0) > 0) alertas.push(`${fuAtrasados} follow-up(s) pendente(s) há mais de 24h`);
  if ((cancSem ?? 0) > matriculas) alertas.push(`Cancelamentos da semana (${cancSem}) superam as matrículas (${matriculas})`);
  if (capacidade > 0 && ocupacaoPct < metaOcup * 0.8) alertas.push(`Ocupação (${ocupacaoPct}%) abaixo de 80% da meta (${metaOcup}%)`);
  if (evasaoPctMes > 5) alertas.push(`Evasão do mês (${evasaoPctMes}%) acima de 5%`);


  return {
    unidade_id,
    unidade_nome,
    meta,
    alunos_ativos: alunosAtivos ?? 0,
    matriculas_semana: matriculas,
    matriculas_semana_anterior: matriculasAnt,
    cancelamentos_semana: cancSem ?? 0,
    cancelamentos_semana_anterior: cancAnt ?? 0,
    comparecimentos_semana: comparecimentos,
    experimentais_semana: experimentais,
    taxa_comparecimento: taxaComp,
    taxa_comparecimento_anterior: taxaCompAnt,
    taxa_conversao: taxaConv,
    taxa_conversao_anterior: taxaConvAnt,
    follow_ups_pendentes: fuPend ?? 0,
    follow_ups_atrasados_24h: fuAtrasados ?? 0,
    receita_mes: receita,
    receita_mes_anterior: receitaAnt,
    ocupacao_pct: ocupacaoPct,
    ticket_medio_real: meta?.ticket_medio_real ?? 0,
    receita_recorrente_projetada: (alunosAtivos ?? 0) * Number(meta?.ticket_medio_real ?? 0),
    meta_alunos_mes: meta?.meta_alunos_mes ?? 0,
    supermeta_alunos_mes: meta?.supermeta_alunos_mes ?? 0,
    cancelamentos_mes: cancelamentosMes,
    matriculas_mes: matriculasMes,
    investimento_mes: investimentoMes,
    evasao_pct_mes: evasaoPctMes,
    cac,
    cac_calculado: cacCalculado,
    cac_manual: cacManual,
    alertas,
  };
}

/**
 * Com o cache local ligado (app_config.cache_local_modulos.gestao_operacional), o último retrato do
 * mesmo usuário e mês aparece na hora e os números são relidos do banco em segundo plano.
 * Desligado = comportamento antigo. Gravações chamam refetch, que sempre lê do banco.
 */
export function useGestaoOperacional(refDate: Date = new Date(), opcoes: { cacheLigado?: boolean } = {}) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [kpis, setKpis] = useState<UnidadeKPIs[]>([]);
  const [dadosDe, setDadosDe] = useState<number | null>(null);
  const [falhou, setFalhou] = useState(false);
  const leituraRef = useRef(0);

  const refKey = format(refDate, 'yyyy-MM');
  const cacheLigado = !!opcoes.cacheLigado && !!user?.id;
  const chave = cacheLigado ? chaveEscopo(user!.id, 'gestao_operacional', 'todas', [refKey]) : null;

  const fetch = useCallback(async () => {
    const leitura = ++leituraRef.current;
    const retrato = chave ? cacheRetratos.ler<UnidadeKPIs[]>(chave) : null;
    if (retrato) {
      setKpis(retrato.dados);
      setDadosDe(retrato.salvoEm);
      setLoading(false);
      setAtualizando(true);
    } else {
      setLoading(true);
    }
    try {
      const { data: unidades, error: errUn } = await supabase.from('unidades').select('id, nome').eq('ativo', true).order('nome');
      const { data: metas, error: errMetas } = await supabase.from('gestao_metas').select('*');
      if (chave && (errUn || errMetas)) throw errUn ?? errMetas;
      const metaMap = new Map((metas ?? []).map((m: any) => [m.unidade_id, m as MetaUnidade]));

      const results = await Promise.all(
        (unidades ?? []).map(u => fetchUnidadeKPIs(u.id, u.nome, metaMap.get(u.id) ?? null, refDate))
      );
      if (leitura !== leituraRef.current) return; // mês trocou: descarta a leitura antiga
      setKpis(results);
      setFalhou(false);
      setDadosDe(chave ? cacheRetratos.salvar(chave, results).salvoEm : Date.now());
    } catch {
      // Falha: mantém o último retrato válido na tela (nunca troca por zeros).
      if (leitura === leituraRef.current) setFalhou(true);
    } finally {
      if (leitura === leituraRef.current) {
        setLoading(false);
        setAtualizando(false);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refKey, chave]);


  useEffect(() => { fetch(); }, [fetch]);

  return { loading, atualizando, kpis, refetch: fetch, dadosDe, falhou };
}

export async function fetchUnidadeHistorico(unidade_id: string, capacidade: number, weeks = 8): Promise<SeriesPoint[]> {
  const points: SeriesPoint[] = [];
  const now = new Date();
  for (let i = weeks - 1; i >= 0; i--) {
    const ref = subWeeks(now, i);
    const start = monday(ref);
    const end = sunday(ref);
    const startStr = format(start, 'yyyy-MM-dd');
    const endStr = format(end, 'yyyy-MM-dd');

    const { data: matr } = await supabase
      .from('interacoes')
      .select('id')
      .eq('unidade_id', unidade_id)
      .eq('fechou_matricula', true)
      .gte('data_fechamento', startStr)
      .lte('data_fechamento', endStr);

    const { count: canc } = await supabase
      .from('leads')
      .select('id', { count: 'exact', head: true })
      .eq('unidade_id', unidade_id)
      .eq('is_matriculado', true)
      .eq('ativo', false)
      .gte('updated_at', start.toISOString())
      .lte('updated_at', end.toISOString());

    // Ocupação aproximada: alunos ativos atuais (snapshot histórico não existe)
    const { count: ativos } = await supabase
      .from('leads')
      .select('id', { count: 'exact', head: true })
      .eq('unidade_id', unidade_id)
      .eq('is_matriculado', true)
      .eq('ativo', true)
      .lte('created_at', end.toISOString());

    points.push({
      semana: format(start, 'dd/MM'),
      matriculas: (matr ?? []).length,
      cancelamentos: canc ?? 0,
      ocupacao: capacidade > 0 ? Math.round(((ativos ?? 0) / capacidade) * 100) : 0,
    });
  }
  return points;
}
