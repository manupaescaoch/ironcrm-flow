import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { useUnidade } from '@/contexts/UnidadeContext';
import { useAuth } from '@/contexts/AuthContext';
import { cacheRetratos, chaveEscopo, invalidarCacheLocal, type EstadoAtualizacao, type ModuloCache } from '@/lib/cacheConsultas';
import { createLatestGate } from '@/lib/fuConfirmacao';
import type { RetratoEventos } from './useDashboardEventos';
import type { MatriculaItem, PeriodStats, Stats } from '@/components/dashboard/constants';
import { useDashboardStats } from './useDashboardStats';
import { useDashboardEventos } from './useDashboardEventos';
import { useDashboardFollowUps } from './useDashboardFollowUps';
import { useDashboardMatriculas } from './useDashboardMatriculas';

interface UseDashboardDataReturn {
  // Stats
  stats: ReturnType<typeof useDashboardStats>['stats'];
  periodStats: ReturnType<typeof useDashboardStats>['periodStats'];
  experimentaisSemanaCount: number;
  
  // Eventos
  eventosHoje: ReturnType<typeof useDashboardEventos>['eventosHoje'];
  confirmacoesAmanha: ReturnType<typeof useDashboardEventos>['confirmacoesAmanha'];
  pendenciasHoje: ReturnType<typeof useDashboardEventos>['pendenciasHoje'];
  pendenciasAmanha: ReturnType<typeof useDashboardEventos>['pendenciasAmanha'];
  experimentaisSemana: ReturnType<typeof useDashboardEventos>['experimentaisSemana'];
  experimentaisDetalhados: ReturnType<typeof useDashboardEventos>['experimentaisDetalhados'];
  
  // Follow-ups
  followUpItems: ReturnType<typeof useDashboardFollowUps>['followUpItems'];
  autoFollowUpItems: ReturnType<typeof useDashboardFollowUps>['autoFollowUpItems'];
  urgentAutoFollowUpItems: ReturnType<typeof useDashboardFollowUps>['urgentAutoFollowUpItems'];
  upcomingAutoFollowUpItems: ReturnType<typeof useDashboardFollowUps>['upcomingAutoFollowUpItems'];
  lastSyncTime: Date | null;
  
  // Matrículas
  matriculasDetalhadas: ReturnType<typeof useDashboardMatriculas>['matriculasDetalhadas'];
  
  // Loading state
  loading: boolean;
  
  // Actions
  refetchAll: (startDate: Date, endDate: Date) => Promise<void>;
  refetchEventos: (startDate: Date, endDate: Date) => Promise<void>;
  confirmarEnvioFollowUp: ReturnType<typeof useDashboardFollowUps>['confirmarEnvio'];

  /** Só com cache local ligado: quando os números mostrados foram lidos e se estão atualizando. */
  estadoAtualizacao: EstadoAtualizacao | null;
  /** Releitura manual sem esconder os números atuais. */
  atualizarAgora: () => Promise<void>;
}

interface OpcoesDashboardData {
  /**
   * Tela que guarda retrato local. Sem isto (ou com a chave desligada) o comportamento é o antigo:
   * sem cache e com os follow-ups carregados.
   */
  cacheModulo?: ModuloCache;
  /** Liga o retrato local (vem da chave do servidor). */
  cacheLigado?: boolean;
}

interface RetratoDashboard {
  stats: Stats;
  periodStats: PeriodStats;
  experimentaisSemanaCount: number;
  eventos: RetratoEventos;
  matriculas: MatriculaItem[];
}

export function useDashboardData(
  startDate: Date,
  endDate: Date,
  opcoes: OpcoesDashboardData = {},
): UseDashboardDataReturn {
  const { unidadeAtual, loading: unidadeLoading } = useUnidade();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  // A decisão vale para a visita inteira à tela, para não trocar de modo no meio de uma leitura.
  const modoCacheRef = useRef<{ modulo: ModuloCache | null } | null>(null);
  if (modoCacheRef.current === null) {
    modoCacheRef.current = { modulo: opcoes.cacheModulo && opcoes.cacheLigado ? opcoes.cacheModulo : null };
  }
  const modulo = modoCacheRef.current.modulo;
  const [estadoAtualizacao, setEstadoAtualizacao] = useState<EstadoAtualizacao | null>(modulo ? { fase: 'carregando' } : null);
  const gateRef = useRef(createLatestGate());
  const ultimoAplicadoRef = useRef<{ chave: string | null; token: number; retrato: RetratoDashboard; salvoEm: number } | null>(null);
  
  const statsHook = useDashboardStats();
  const eventosHook = useDashboardEventos();
  const followUpsHook = useDashboardFollowUps();
  const matriculasHook = useDashboardMatriculas();

  const chaveDe = useCallback((start: Date, end: Date) => (
    modulo && user && unidadeAtual
      ? chaveEscopo(user.id, modulo, unidadeAtual.id, [format(start, 'yyyy-MM-dd'), format(end, 'yyyy-MM-dd')])
      : null
  ), [modulo, user?.id, unidadeAtual?.id]);

  const restaurarRetrato = useCallback((r: RetratoDashboard) => {
    statsHook.restaurar({ stats: r.stats, periodStats: r.periodStats, experimentaisSemanaCount: r.experimentaisSemanaCount });
    eventosHook.restaurar(r.eventos);
    matriculasHook.restaurar(r.matriculas);
  }, [statsHook.restaurar, eventosHook.restaurar, matriculasHook.restaurar]);

  /** Leitura com retrato local: mesmas funções, sem follow-ups (o Painel não os mostra). */
  const lerComCache = useCallback(async (start: Date, end: Date, emSegundoPlano: boolean) => {
    if (unidadeLoading || !unidadeAtual) {
      setLoading(false);
      return;
    }
    const chave = chaveDe(start, end);
    const token = gateRef.current.begin();
    if (!emSegundoPlano) setLoading(true);
    try {
      const [stats, periodStats, experimentaisSemanaCount, eventos, matriculas] = await Promise.all([
        statsHook.fetchStats(start, end),
        statsHook.fetchPeriodStats(start, end),
        statsHook.fetchWeeklyStats(),
        eventosHook.fetchEventos(start, end),
        matriculasHook.fetchMatriculas(start, end),
      ]);
      if (!gateRef.current.isLatest(token)) {
        // Leitura antiga terminou depois da nova: devolve à tela o que a nova mostrou.
        if (ultimoAplicadoRef.current && ultimoAplicadoRef.current.token > token) restaurarRetrato(ultimoAplicadoRef.current.retrato);
        return;
      }
      if (stats && periodStats && experimentaisSemanaCount !== undefined && eventos && matriculas) {
        const retrato: RetratoDashboard = { stats, periodStats, experimentaisSemanaCount, eventos, matriculas };
        const salvo = chave ? cacheRetratos.salvar(chave, retrato) : { salvoEm: Date.now() };
        ultimoAplicadoRef.current = { chave, token, retrato, salvoEm: salvo.salvoEm };
        setEstadoAtualizacao({ fase: 'atualizado', dadosDe: salvo.salvoEm });
      } else {
        // Uma atualização em tempo real da lista passou na frente: números já são os do banco, só não viram retrato.
        setEstadoAtualizacao({ fase: 'atualizado', dadosDe: Date.now() });
      }
      setLoading(false);
    } catch {
      if (!gateRef.current.isLatest(token)) return;
      // Nunca mostra resultado parcial como se fosse zero: volta ao último retrato válido, se houver.
      const doCache = chave ? cacheRetratos.ler<RetratoDashboard>(chave) : null;
      const anterior = ultimoAplicadoRef.current && ultimoAplicadoRef.current.retrato
        ? { dados: ultimoAplicadoRef.current.retrato, salvoEm: ultimoAplicadoRef.current.salvoEm }
        : doCache;
      const dadosDe = anterior?.salvoEm ?? null;
      if (anterior && dadosDe) {
        restaurarRetrato(anterior.dados);
        setLoading(false);
        setEstadoAtualizacao({ fase: 'falhou', dadosDe });
        toast.error('Não foi possível atualizar agora. Mostrando os últimos números lidos.');
      } else {
        setEstadoAtualizacao({ fase: 'falhou', dadosDe: null });
        toast.error('Não foi possível carregar todos os registros. Atualize a página para tentar novamente.');
      }
    }
  }, [unidadeLoading, unidadeAtual, chaveDe, restaurarRetrato, statsHook.fetchStats, statsHook.fetchPeriodStats,
      statsHook.fetchWeeklyStats, eventosHook.fetchEventos, matriculasHook.fetchMatriculas]);

  const refetchAll = useCallback(async (start: Date, end: Date) => {
    if (modulo) {
      const chave = chaveDe(start, end);
      // Escopo novo (outra unidade/período): o que está na tela não serve de reserva para este.
      if (ultimoAplicadoRef.current && ultimoAplicadoRef.current.chave !== chave) ultimoAplicadoRef.current = null;
      // Retrato válido do mesmo usuário/unidade/período: mostra na hora e relê em segundo plano.
      const retrato = chave ? cacheRetratos.ler<RetratoDashboard>(chave) : null;
      if (retrato) {
        ultimoAplicadoRef.current = { chave, token: gateRef.current.begin(), retrato: retrato.dados, salvoEm: retrato.salvoEm };
        restaurarRetrato(retrato.dados);
        setLoading(false);
      }
      const visivel = ultimoAplicadoRef.current;
      setEstadoAtualizacao(visivel ? { fase: 'atualizando', dadosDe: visivel.salvoEm } : { fase: 'carregando' });
      await lerComCache(start, end, !!visivel);
      return;
    }
    if (unidadeLoading || !unidadeAtual) {
      setLoading(false);
      return;
    }
    
    setLoading(true);
    try {
      await Promise.all([
      statsHook.fetchStats(start, end),
      statsHook.fetchPeriodStats(start, end),
      statsHook.fetchWeeklyStats(),
      eventosHook.fetchEventos(start, end),
      matriculasHook.fetchMatriculas(start, end),
      followUpsHook.fetchFollowUp(),
      followUpsHook.fetchAutoFollowUps(),
      ]);
      setLoading(false);
    } catch {
      // Keep totals hidden behind the existing loading state, never show partial data.
      toast.error('Não foi possível carregar todos os registros. Atualize a página para tentar novamente.');
    }
  }, [
    unidadeLoading,
    unidadeAtual,
    statsHook.fetchStats,
    statsHook.fetchPeriodStats,
    statsHook.fetchWeeklyStats,
    eventosHook.fetchEventos,
    matriculasHook.fetchMatriculas,
    followUpsHook.fetchFollowUp,
    followUpsHook.fetchAutoFollowUps,
    modulo,
    lerComCache,
    chaveDe,
    restaurarRetrato,
  ]);

  const refetchEventos = useCallback(async (start: Date, end: Date) => {
    await eventosHook.fetchEventos(start, end);
    // Reagendamento muda a lista: a próxima visita à tela relê do banco.
    if (modulo && unidadeAtual) invalidarCacheLocal(modulo, unidadeAtual.id);
  }, [eventosHook.fetchEventos, modulo, unidadeAtual?.id]);

  const atualizarAgora = useCallback(async () => {
    const visivel = ultimoAplicadoRef.current;
    if (!modulo || !visivel) return refetchAll(startDate, endDate);
    setEstadoAtualizacao({ fase: 'atualizando', dadosDe: visivel.salvoEm });
    await lerComCache(startDate, endDate, true);
  }, [modulo, lerComCache, refetchAll, startDate, endDate]);

  // Dashboard loading is read-only; generation belongs to authorized server processes.
  useEffect(() => {
    refetchAll(startDate, endDate);
  }, [unidadeAtual, startDate, endDate]);

  return {
    stats: statsHook.stats,
    periodStats: statsHook.periodStats,
    experimentaisSemanaCount: statsHook.experimentaisSemanaCount,
    eventosHoje: eventosHook.eventosHoje,
    confirmacoesAmanha: eventosHook.confirmacoesAmanha,
    pendenciasHoje: eventosHook.pendenciasHoje,
    pendenciasAmanha: eventosHook.pendenciasAmanha,
    experimentaisSemana: eventosHook.experimentaisSemana,
    experimentaisDetalhados: eventosHook.experimentaisDetalhados,
    followUpItems: followUpsHook.followUpItems,
    autoFollowUpItems: followUpsHook.autoFollowUpItems,
    urgentAutoFollowUpItems: followUpsHook.urgentAutoFollowUpItems,
    upcomingAutoFollowUpItems: followUpsHook.upcomingAutoFollowUpItems,
    lastSyncTime: followUpsHook.lastSyncTime,
    matriculasDetalhadas: matriculasHook.matriculasDetalhadas,
    loading: loading || unidadeLoading,
    refetchAll,
    refetchEventos,
    confirmarEnvioFollowUp: followUpsHook.confirmarEnvio,
    estadoAtualizacao,
    atualizarAgora,
  };
}
