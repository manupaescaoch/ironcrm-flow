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

/** Contagens brutas de uma unidade; os indicadores saem delas por calcularKPIs (mesmas fórmulas). */
export interface ContagensUnidade {
  matriculas_semana: number;
  matriculas_semana_anterior: number;
  cancelamentos_semana: number;
  cancelamentos_semana_anterior: number;
  experimentais_semana: number;
  comparecimentos_semana: number;
  experimentais_semana_anterior: number;
  comparecimentos_semana_anterior: number;
  follow_ups_pendentes: number;
  follow_ups_atrasados: number;
  receita_mes: number;
  receita_mes_anterior: number;
  matriculas_mes: number;
  cancelamentos_mes: number;
  investimento_mes: number;
}

/** Janelas de datas usadas pelas contagens (as mesmas strings que as leituras sempre usaram). */
export function janelasGestao(refDate: Date, now: Date = new Date()) {
  const iso = (d: Date) => d.toISOString();
  const dateOnly = (d: Date) => format(d, 'yyyy-MM-dd');
  const wkStart = monday(now);
  const wkEnd = sunday(now);
  const prevStart = monday(subWeeks(now, 1));
  const prevEnd = sunday(subWeeks(now, 1));
  const monthStart = startOfMonth(refDate);
  const monthEnd = endOfMonth(refDate);
  const prevMonthStart = startOfMonth(subMonths(refDate, 1));
  const prevMonthEnd = endOfMonth(subMonths(refDate, 1));
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  return {
    semIni: dateOnly(wkStart), semFim: dateOnly(wkEnd), antIni: dateOnly(prevStart), antFim: dateOnly(prevEnd),
    semIniTs: iso(wkStart), semFimTs: iso(wkEnd), antIniTs: iso(prevStart), antFimTs: iso(prevEnd),
    mesIni: dateOnly(monthStart), mesFim: dateOnly(monthEnd), mesAntIni: dateOnly(prevMonthStart), mesAntFim: dateOnly(prevMonthEnd),
    mesIniTs: iso(monthStart), mesFimTs: iso(monthEnd),
    fuLimite: dateOnly(yesterday),
  };
}
export type JanelasGestao = ReturnType<typeof janelasGestao>;

/** Caminho antigo: as mesmas leituras por unidade, agora em paralelo (antes uma esperava a outra). */
export async function contagensPorLeituras(unidade_id: string, j: JanelasGestao): Promise<ContagensUnidade> {
  const [
    { data: matrSem }, { data: matrAnt }, { count: cancSem }, { count: cancAnt },
    { data: expSem }, { data: expAnt }, { count: fuPend }, { count: fuAtrasados },
    { data: receitaRows }, { data: receitaAntRows }, { count: matrMesCount }, { count: cancMesCount }, { data: invRows },
  ] = await Promise.all([
    // Matrículas (semana atual e anterior) — usar data_fechamento
    supabase.from('interacoes').select('id, valor_plano, data_fechamento').eq('unidade_id', unidade_id)
      .eq('fechou_matricula', true).gte('data_fechamento', j.semIni).lte('data_fechamento', j.semFim),
    supabase.from('interacoes').select('id').eq('unidade_id', unidade_id)
      .eq('fechou_matricula', true).gte('data_fechamento', j.antIni).lte('data_fechamento', j.antFim),
    // Cancelamentos: leads matriculados que foram inativados na semana
    supabase.from('leads').select('id', { count: 'exact', head: true }).eq('unidade_id', unidade_id)
      .eq('is_matriculado', true).eq('ativo', false).gte('updated_at', j.semIniTs).lte('updated_at', j.semFimTs),
    supabase.from('leads').select('id', { count: 'exact', head: true }).eq('unidade_id', unidade_id)
      .eq('is_matriculado', true).eq('ativo', false).gte('updated_at', j.antIniTs).lte('updated_at', j.antFimTs),
    // Experimentais agendadas e comparecimentos da semana
    supabase.from('interacoes').select('id, compareceu, data_experimental').eq('unidade_id', unidade_id)
      .eq('agendou_experimental', true).gte('data_experimental', j.semIni).lte('data_experimental', j.semFim),
    supabase.from('interacoes').select('id, compareceu').eq('unidade_id', unidade_id)
      .eq('agendou_experimental', true).gte('data_experimental', j.antIni).lte('data_experimental', j.antFim),
    // Follow-ups pendentes (total e atrasados 24h)
    supabase.from('follow_ups').select('id', { count: 'exact', head: true }).eq('unidade_id', unidade_id).eq('status', 'pendente'),
    supabase.from('follow_ups').select('id', { count: 'exact', head: true }).eq('unidade_id', unidade_id)
      .eq('status', 'pendente').lte('data_prevista', j.fuLimite),
    // Receita do mês (sum valor_plano de matrículas fechadas no mês)
    supabase.from('interacoes').select('valor_plano, data_fechamento').eq('unidade_id', unidade_id)
      .eq('fechou_matricula', true).gte('data_fechamento', j.mesIni).lte('data_fechamento', j.mesFim),
    supabase.from('interacoes').select('valor_plano').eq('unidade_id', unidade_id)
      .eq('fechou_matricula', true).gte('data_fechamento', j.mesAntIni).lte('data_fechamento', j.mesAntFim),
    // Matrículas do mês
    supabase.from('interacoes').select('id', { count: 'exact', head: true }).eq('unidade_id', unidade_id)
      .eq('fechou_matricula', true).gte('data_fechamento', j.mesIni).lte('data_fechamento', j.mesFim),
    // Cancelamentos do mês (alunos matriculados inativados no mês)
    supabase.from('leads').select('id', { count: 'exact', head: true }).eq('unidade_id', unidade_id)
      .eq('is_matriculado', true).eq('ativo', false).gte('updated_at', j.mesIniTs).lte('updated_at', j.mesFimTs),
    // Investimento de marketing do mês (períodos que se sobrepõem)
    supabase.from('investimentos_marketing').select('valor, data_inicio, data_fim').eq('unidade_id', unidade_id)
      .lte('data_inicio', j.mesFim).gte('data_fim', j.mesIni),
  ]);
  return {
    matriculas_semana: (matrSem ?? []).length,
    matriculas_semana_anterior: (matrAnt ?? []).length,
    cancelamentos_semana: cancSem ?? 0,
    cancelamentos_semana_anterior: cancAnt ?? 0,
    experimentais_semana: (expSem ?? []).length,
    comparecimentos_semana: (expSem ?? []).filter((e: any) => e.compareceu === true).length,
    experimentais_semana_anterior: (expAnt ?? []).length,
    comparecimentos_semana_anterior: (expAnt ?? []).filter((e: any) => e.compareceu === true).length,
    follow_ups_pendentes: fuPend ?? 0,
    follow_ups_atrasados: fuAtrasados ?? 0,
    receita_mes: (receitaRows ?? []).reduce((s, r: any) => s + Number(r.valor_plano || 0), 0),
    receita_mes_anterior: (receitaAntRows ?? []).reduce((s, r: any) => s + Number(r.valor_plano || 0), 0),
    matriculas_mes: matrMesCount ?? 0,
    cancelamentos_mes: cancMesCount ?? 0,
    investimento_mes: (invRows ?? []).reduce((s, r: any) => s + Number(r.valor || 0), 0),
  };
}

/** Caminho novo: as mesmas contagens de todas as unidades numa chamada só, somadas no banco. */
export async function contagensAgregadas(unidadeIds: string[], j: JanelasGestao): Promise<Map<string, ContagensUnidade>> {
  const { data, error } = await (supabase as any).rpc('gestao_operacional_contagens', {
    _unidade_ids: unidadeIds,
    _sem_ini: j.semIni, _sem_fim: j.semFim, _ant_ini: j.antIni, _ant_fim: j.antFim,
    _sem_ini_ts: j.semIniTs, _sem_fim_ts: j.semFimTs, _ant_ini_ts: j.antIniTs, _ant_fim_ts: j.antFimTs,
    _mes_ini: j.mesIni, _mes_fim: j.mesFim, _mes_ant_ini: j.mesAntIni, _mes_ant_fim: j.mesAntFim,
    _mes_ini_ts: j.mesIniTs, _mes_fim_ts: j.mesFimTs,
    _fu_limite: j.fuLimite,
  });
  if (error) throw error;
  const mapa = new Map<string, ContagensUnidade>();
  for (const r of (data ?? []) as any[]) {
    mapa.set(r.unidade_id, {
      matriculas_semana: Number(r.matriculas_semana),
      matriculas_semana_anterior: Number(r.matriculas_semana_anterior),
      cancelamentos_semana: Number(r.cancelamentos_semana),
      cancelamentos_semana_anterior: Number(r.cancelamentos_semana_anterior),
      experimentais_semana: Number(r.experimentais_semana),
      comparecimentos_semana: Number(r.comparecimentos_semana),
      experimentais_semana_anterior: Number(r.experimentais_semana_anterior),
      comparecimentos_semana_anterior: Number(r.comparecimentos_semana_anterior),
      follow_ups_pendentes: Number(r.follow_ups_pendentes),
      follow_ups_atrasados: Number(r.follow_ups_atrasados),
      receita_mes: Number(r.receita_mes),
      receita_mes_anterior: Number(r.receita_mes_anterior),
      matriculas_mes: Number(r.matriculas_mes),
      cancelamentos_mes: Number(r.cancelamentos_mes),
      investimento_mes: Number(r.investimento_mes),
    });
  }
  if (unidadeIds.some((id) => !mapa.has(id))) throw new Error('contagens incompletas');
  return mapa;
}

/** Indicadores da unidade a partir das contagens. Fórmulas e alertas sem nenhuma mudança. */
export function calcularKPIs(unidade_id: string, unidade_nome: string, meta: MetaUnidade | null, c: ContagensUnidade): UnidadeKPIs {
  // Alunos ativos = valor manual definido em gestao_metas
  const alunosAtivos = meta?.alunos_ativos_manual ?? 0;

  const cancSem = c.cancelamentos_semana;
  const cancAnt = c.cancelamentos_semana_anterior;
  const experimentais = c.experimentais_semana;
  const comparecimentos = c.comparecimentos_semana;
  const taxaComp = experimentais > 0 ? Math.round((comparecimentos / experimentais) * 100) : 0;
  const expAntTotal = c.experimentais_semana_anterior;
  const compAnt = c.comparecimentos_semana_anterior;
  const taxaCompAnt = expAntTotal > 0 ? Math.round((compAnt / expAntTotal) * 100) : 0;

  const matriculas = c.matriculas_semana;
  const matriculasAnt = c.matriculas_semana_anterior;
  const taxaConv = comparecimentos > 0 ? Math.round((matriculas / comparecimentos) * 100) : 0;
  const taxaConvAnt = compAnt > 0 ? Math.round((matriculasAnt / compAnt) * 100) : 0;

  const fuPend = c.follow_ups_pendentes;
  const fuAtrasados = c.follow_ups_atrasados;
  const receita = c.receita_mes;
  const receitaAnt = c.receita_mes_anterior;
  const matriculasMes = c.matriculas_mes;
  const cancelamentosMes = c.cancelamentos_mes;
  const investimentoMes = c.investimento_mes;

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
export function useGestaoOperacional(refDate: Date = new Date(), opcoes: { cacheLigado?: boolean; agregado?: boolean } = {}) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [kpis, setKpis] = useState<UnidadeKPIs[]>([]);
  const [dadosDe, setDadosDe] = useState<number | null>(null);
  const [falhou, setFalhou] = useState(false);
  const leituraRef = useRef(0);

  const refKey = format(refDate, 'yyyy-MM');
  const cacheLigado = !!opcoes.cacheLigado && !!user?.id;
  const agregado = opcoes.agregado !== false;
  const chave = cacheLigado ? chaveEscopo(user!.id, 'gestao_operacional', 'todas', [refKey]) : null;
  // A chave do servidor chega depois da 1ª leitura: lida por ref, ligar o cache não relê tudo de novo.
  const chaveRef = useRef(chave);
  chaveRef.current = chave;

  const fetch = useCallback(async () => {
    const leitura = ++leituraRef.current;
    const chave = chaveRef.current;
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
      const [{ data: unidades, error: errUn }, { data: metas, error: errMetas }] = await Promise.all([
        supabase.from('unidades').select('id, nome').eq('ativo', true).order('nome'),
        supabase.from('gestao_metas').select('*'),
      ]);
      if (chave && (errUn || errMetas)) throw errUn ?? errMetas;
      const metaMap = new Map((metas ?? []).map((m: any) => [m.unidade_id, m as MetaUnidade]));
      const lista = unidades ?? [];
      const j = janelasGestao(refDate);

      // Uma chamada com as contagens de todas as unidades; se falhar (ou estiver desligada no
      // servidor), volta às leituras por unidade, que dão os mesmos números.
      let contagens: Map<string, ContagensUnidade> | null = null;
      if (agregado && lista.length) {
        try { contagens = await contagensAgregadas(lista.map((u) => u.id), j); } catch { contagens = null; }
      }
      if (!contagens) {
        const porUnidade = await Promise.all(lista.map((u) => contagensPorLeituras(u.id, j)));
        contagens = new Map(lista.map((u, i) => [u.id, porUnidade[i]]));
      }
      const results = lista.map((u) => calcularKPIs(u.id, u.nome, metaMap.get(u.id) ?? null, contagens!.get(u.id)!));
      if (leitura !== leituraRef.current) return; // mês trocou: descarta a leitura antiga
      setKpis(results);
      setFalhou(false);
      const chaveFinal = chaveRef.current;
      setDadosDe(chaveFinal ? cacheRetratos.salvar(chaveFinal, results).salvoEm : Date.now());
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
  }, [refKey, user?.id, agregado]);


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
