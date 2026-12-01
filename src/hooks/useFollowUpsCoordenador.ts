import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useUnidade } from '@/contexts/UnidadeContext';
import { pendenciasCoordenador, type FuCoordenadorItem } from '@/lib/fuCoordenadorLeitura';

export function useFollowUpsCoordenador() {
  const { user, papelStatus } = useAuth();
  const { unidadeAtual, loading: unidadeLoading } = useUnidade();
  const unidadeId = unidadeAtual?.id;
  const enabled = !!user && !!unidadeId && papelStatus === 'ok' && !unidadeLoading;
  const query = useQuery({
    queryKey: ['operacao-fu-coordenador', user?.id, unidadeId],
    enabled,
    staleTime: 0,
    queryFn: async ({ signal }) => {
      if (!unidadeId) return [];
      // Só a semana atual (seg–dom, horário de Recife): futuros entram quando a semana chegar.
      const hoje = new Date(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife' }).format(new Date()) + 'T12:00:00');
      const fim = new Date(hoje); fim.setDate(hoje.getDate() + ((7 - hoje.getDay()) % 7));
      const fimSemana = fim.toISOString().slice(0, 10);
      const rows: FuCoordenadorItem[] = [];
      for (let from = 0; ; from += 200) {
        // The authenticated Data API keeps existing task RLS authoritative.
        const { data, error } = await supabase.from('tasks')
          .select('id,titulo,responsavel,unidade_id,prazo,status,arquivada,fu_tecnico_etapa,fu_tecnico_status,fu_tecnico_confirmado_em,fu_tecnico_lead_id,lead:leads!tasks_fu_tecnico_lead_id_fkey(nome,telefone)')
          .eq('unidade_id', unidadeId).eq('arquivada', false).neq('status', 'concluida')
          .in('fu_tecnico_etapa', ['M+7', 'M+21']).in('fu_tecnico_status', ['pendente', 'em_andamento'])
          .is('fu_tecnico_confirmado_em', null).lte('prazo', fimSemana)
          .order('prazo', { ascending: true, nullsFirst: false }).order('id')
          .range(from, from + 199).abortSignal(signal);
        if (error) throw error;
        rows.push(...((data ?? []) as unknown as FuCoordenadorItem[]));
        if ((data?.length ?? 0) < 200) break;
      }
      return pendenciasCoordenador(rows, unidadeId);
    },
  });
  return {
    items: enabled ? query.data ?? [] : [],
    loading: !enabled || query.isPending,
    error: query.isError,
    refetch: query.refetch,
  };
}