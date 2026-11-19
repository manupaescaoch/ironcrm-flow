import { fetchAllRows } from '@/lib/fetchAllRows';
import { useState, useCallback, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useUnidade } from '@/contexts/UnidadeContext';
import { EventoItem } from '@/components/dashboard/EventosHoje';
import { mapToEventoItem, sortEventosByTime } from '@/utils/dashboardMappers';
import { format } from 'date-fns';
import { addDaysToDateOnly, getTodayInBrasilia } from '@/lib/brasilia';
import { createCoalescedRefresh, createLatestGate } from '@/lib/fuConfirmacao';

interface UseDashboardEventosReturn {
  eventosHoje: EventoItem[];
  confirmacoesAmanha: EventoItem[];
  pendenciasHoje: EventoItem[];
  pendenciasAmanha: EventoItem[];
  experimentaisSemana: EventoItem[];
  experimentaisDetalhados: EventoItem[];
  loading: boolean;
  fetchEventos: (startDate: Date, endDate: Date) => Promise<RetratoEventos | undefined>;
  /** Mostra um retrato já calculado por esta mesma função (cache local). */
  restaurar: (r: RetratoEventos) => void;
}

export interface RetratoEventos {
  eventosHoje: EventoItem[];
  confirmacoesAmanha: EventoItem[];
  pendenciasHoje: EventoItem[];
  pendenciasAmanha: EventoItem[];
  experimentaisSemana: EventoItem[];
  experimentaisDetalhados: EventoItem[];
}

export function useDashboardEventos(): UseDashboardEventosReturn {
  const { unidadeAtual } = useUnidade();
  
  const [eventosHoje, setEventosHoje] = useState<EventoItem[]>([]);
  const [confirmacoesAmanha, setConfirmacoesAmanha] = useState<EventoItem[]>([]);
  const [pendenciasHoje, setPendenciasHoje] = useState<EventoItem[]>([]);
  const [pendenciasAmanha, setPendenciasAmanha] = useState<EventoItem[]>([]);
  const [experimentaisSemana, setExperimentaisSemana] = useState<EventoItem[]>([]);
  const [experimentaisDetalhados, setExperimentaisDetalhados] = useState<EventoItem[]>([]);
  const [loading, setLoading] = useState(false);
  const lastDateRangeRef = useRef<{ startDate: Date; endDate: Date } | null>(null);
  const gate = useRef(createLatestGate()).current;

  const fetchEventos = useCallback(async (startDate: Date, endDate: Date) => {
    if (!unidadeAtual) return;
    
    lastDateRangeRef.current = { startDate, endDate };
    const token = gate.begin();
    setLoading(true);
    try {
      const today = getTodayInBrasilia();
      const tomorrow = addDaysToDateOnly(today, 1);
      const startDateStr = format(startDate, 'yyyy-MM-dd');
      const endDateStr = format(endDate, 'yyyy-MM-dd');
      const minDate = startDateStr < today ? startDateStr : today;
      const maxDate = endDateStr > tomorrow ? endDateStr : tomorrow;

      // Fetch experimentais
      const { data: experimentaisData, error: experimentaisDataError } = await fetchAllRows((from, to) => supabase
        .from('interacoes')
        .select(`*, leads (id, nome, telefone, email, origem, status_funil, plano_escolhido, cadastrado_por, atendido_por, observacoes, data_aula_experimental, created_by, user_id, ativo, created_at, updated_at)`, { count: 'exact' })
        .eq('agendou_experimental', true)
        .eq('unidade_id', unidadeAtual.id)
        .eq('cancelado', false)
        .gte('data_experimental', minDate)
        .lte('data_experimental', maxDate)
        .order('id', { ascending: true }).range(from, to));
      if (experimentaisDataError) throw experimentaisDataError;

      // Fetch avaliações físicas
      const { data: avaliacoesData, error: avaliacoesDataError } = await fetchAllRows((from, to) => supabase
        .from('interacoes')
        .select(`*, leads (id, nome, telefone, email, origem, status_funil, plano_escolhido, cadastrado_por, atendido_por, observacoes, data_aula_experimental, created_by, user_id, ativo, created_at, updated_at)`, { count: 'exact' })
        .eq('tipo', 'Avaliação Física')
        .eq('unidade_id', unidadeAtual.id)
        .eq('cancelado', false)
        .gte('data_avaliacao', minDate)
        .lte('data_avaliacao', maxDate)
        .order('id', { ascending: true }).range(from, to));
      if (avaliacoesDataError) throw avaliacoesDataError;


      const todayItems: EventoItem[] = [];
      const tomorrowItems: EventoItem[] = [];
      const pendenciasHojeItems: EventoItem[] = [];
      const pendenciasAmanhaItems: EventoItem[] = [];
      const weekItems: EventoItem[] = [];
      const detailedItems: EventoItem[] = [];

      const processItem = (item: any, tipoEvento: 'experimental' | 'avaliacao') => {
        const eventoItem = mapToEventoItem(item, tipoEvento);
        if (!eventoItem) return;
        
        const dataEvento = tipoEvento === 'avaliacao' 
          ? eventoItem.interacao.data_avaliacao 
          : eventoItem.interacao.data_experimental;
        const isAgendado = tipoEvento === 'avaliacao' 
          ? eventoItem.interacao.status_avaliacao === 'agendada'
          : eventoItem.interacao.compareceu !== true && eventoItem.interacao.compareceu !== false;

        if (dataEvento && dataEvento >= startDateStr && dataEvento <= endDateStr) {
          weekItems.push(eventoItem);
          if (tipoEvento === 'experimental') detailedItems.push(eventoItem);
        }

        if (dataEvento === today && isAgendado) {
          todayItems.push(eventoItem);
          pendenciasHojeItems.push(eventoItem);
        } else if (dataEvento === tomorrow && !eventoItem.interacao.confirmado) {
          tomorrowItems.push(eventoItem);
          pendenciasAmanhaItems.push(eventoItem);
        }
      };

      experimentaisData?.forEach(item => processItem(item, 'experimental'));
      avaliacoesData?.forEach(item => processItem(item, 'avaliacao'));

      // Leitura antiga não sobrescreve uma mais nova.
      if (!gate.isLatest(token)) return;
      const retrato: RetratoEventos = {
        eventosHoje: todayItems.sort(sortEventosByTime),
        confirmacoesAmanha: tomorrowItems.sort(sortEventosByTime),
        pendenciasHoje: pendenciasHojeItems.sort(sortEventosByTime),
        pendenciasAmanha: pendenciasAmanhaItems.sort(sortEventosByTime),
        experimentaisSemana: weekItems,
        experimentaisDetalhados: detailedItems,
      };
      setEventosHoje(retrato.eventosHoje);
      setConfirmacoesAmanha(retrato.confirmacoesAmanha);
      setPendenciasHoje(retrato.pendenciasHoje);
      setPendenciasAmanha(retrato.pendenciasAmanha);
      setExperimentaisSemana(retrato.experimentaisSemana);
      setExperimentaisDetalhados(retrato.experimentaisDetalhados);
      return retrato;
    } finally {
      if (gate.isLatest(token)) setLoading(false);
    }
  }, [unidadeAtual, gate]);

  const restaurar = useCallback((r: RetratoEventos) => {
    // Uma leitura antiga em andamento não deve sobrescrever o retrato restaurado.
    gate.begin();
    setEventosHoje(r.eventosHoje);
    setConfirmacoesAmanha(r.confirmacoesAmanha);
    setPendenciasHoje(r.pendenciasHoje);
    setPendenciasAmanha(r.pendenciasAmanha);
    setExperimentaisSemana(r.experimentaisSemana);
    setExperimentaisDetalhados(r.experimentaisDetalhados);
  }, [gate]);

  // Realtime subscription for interacoes and leads tables
  useEffect(() => {
    if (!unidadeAtual) return;

    // Agrupa avisos: cada FU confirmado grava uma interação e antes disparava uma leitura completa por aviso.
    const refresh = createCoalescedRefresh(async () => {
      if (lastDateRangeRef.current) {
        await fetchEventos(lastDateRangeRef.current.startDate, lastDateRangeRef.current.endDate);
      }
    }, 1500);
    const handleRealtimeUpdate = refresh.schedule;

    const interacoesChannel = supabase
      .channel('interacoes_realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'interacoes',
          filter: `unidade_id=eq.${unidadeAtual.id}`,
        },
        () => handleRealtimeUpdate()
      )
      .subscribe();

    return () => {
      refresh.cancel();
      supabase.removeChannel(interacoesChannel);
    };
  }, [unidadeAtual?.id, fetchEventos]);

  return {
    eventosHoje,
    confirmacoesAmanha,
    pendenciasHoje,
    pendenciasAmanha,
    experimentaisSemana,
    experimentaisDetalhados,
    loading,
    fetchEventos,
    restaurar,
  };
}
