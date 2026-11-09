import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { FuConfirmados, createLatestGate, createCoalescedRefresh, exigirGravado, fuChave } from '@/lib/fuConfirmacao';
import { useUnidade } from '@/contexts/UnidadeContext';
import { fuDate, fuDay, addFuBusinessDays, diffFuBusinessDays, effectiveFuDay } from '@/lib/fuBusinessDays';
import { transitionExclusions } from '@/lib/fuTransition';

export type FollowUpMatriculadoTipo = 'D+1' | 'D+7' | 'D+30';

export interface FollowUpMatriculadoItem {
  lead_id: string;
  tipo: FollowUpMatriculadoTipo;
  data_matricula: string; // ISO
  diasDesdeMatricula: number;
  data_prevista: string;
  lead: {
    id: string;
    nome: string;
    telefone: string | null;
    email: string | null;
  };
}

/**
 * Régua dinâmica baseada em dias desde a matrícula:
 *   0–1   → D+1
 *   2–15  → D+7   (8–15 = D+7 atrasado)
 *   16–45 → D+30
 *   >45   → null (não exibe)
 */
function calcularEtapa(dias: number): FollowUpMatriculadoTipo | null {
  if (dias < 1) return null;
  if (dias <= 1) return 'D+1';
  if (dias <= 15) return 'D+7';
  if (dias <= 45) return 'D+30';
  return null;
}

function diffDays(dataMatricula: Date, hoje: Date) {
  return diffFuBusinessDays(dataMatricula, hoje);
}

export function useFollowUpsMatriculados() {
  const { unidadeAtual } = useUnidade();
  const [items, setItems] = useState<FollowUpMatriculadoItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const gate = useRef(createLatestGate()).current;
  const confirmados = useRef(new FuConfirmados()).current;

  const fetchItems = useCallback(async () => {
    if (!unidadeAtual) return;
    const token = gate.begin();
    const inicio = Date.now();
    setLoading(true);
    try {
      // 1) Buscar matrículas (interacoes.fechou_matricula = true) da unidade
      const { data: matriculas, error: errMat } = await supabase
        .from('interacoes')
        .select(`
          id, lead_id, data_fechamento,
          leads!inner (id, nome, telefone, email, is_matriculado, ativo)
        `)
        .eq('unidade_id', unidadeAtual.id)
        .eq('fechou_matricula', true)
        .not('data_fechamento', 'is', null)
        // Only the last ~80 calendar days can still be in the 45-business-day window.
        .gte('data_fechamento', fuDay(new Date(Date.now() - 80 * 86400000)))
        .order('data_fechamento', { ascending: false });

      if (errMat) {
        throw errMat;
      }

      // 2) Manter a matrícula mais recente por lead, filtrando ativos e is_matriculado
      const maisRecentePorLead = new Map<string, { id:string; data_fechamento: string; lead: any }>();
      (matriculas || []).forEach((row: any) => {
        const lead = row.leads;
        if (!lead || lead.is_matriculado !== true || lead.ativo === false) return;
        if (!maisRecentePorLead.has(row.lead_id)) {
          maisRecentePorLead.set(row.lead_id, {
            id:row.id,
            data_fechamento: row.data_fechamento,
            lead,
          });
        }
      });

      const leadIds = Array.from(maisRecentePorLead.keys());
      if (leadIds.length === 0) {
        if (gate.isLatest(token)) { setItems([]); setError(null); }
        return;
      }

      // 3) Buscar follow_ups D+ desses leads para excluir os já concluídos
      //    e respeitar reagendamentos (pendentes futuros)
      // Chunk ids to keep request URLs short.
      const fus: any[] = [];
      for (let i = 0; i < leadIds.length; i += 100) {
        const { data, error: errFu } = await supabase
          .from('follow_ups')
          .select('lead_id, tipo, status, data_prevista')
          .eq('unidade_id', unidadeAtual.id)
          .in('lead_id', leadIds.slice(i, i + 100))
          .in('tipo', ['D+1', 'D+7', 'D+30']);
        if (errFu) throw errFu;
        fus.push(...(data ?? []));
      }
      const pendentePorChave = new Map<string, any>();

      const concluidos = new Set<string>(); // key = lead_id|tipo
      const reagendadoFuturo = new Map<string, Date>(); // key = lead_id|tipo => data
      const hoje = fuDate(new Date());
      hoje.setHours(0, 0, 0, 0);

      (fus || []).forEach((f: any) => {
        const key = `${f.lead_id}|${f.tipo}`;
        if (f.status === 'concluido') {
          concluidos.add(key);
        } else if (f.status === 'pendente' && f.data_prevista) {
          pendentePorChave.set(key, f);
          const dp = fuDate(effectiveFuDay(f.data_prevista));
          if (dp > hoje) {
            reagendadoFuturo.set(key, dp);
          }
        }
      });

      // 4) Calcular etapa por lead
      const computados: FollowUpMatriculadoItem[] = [];
      for (const [leadId, info] of maisRecentePorLead) {
        const dataMat = fuDate(info.data_fechamento);
        const dias = diffDays(dataMat, hoje);
        const etapa = calcularEtapa(dias);
        if (!etapa) continue;

        const key = `${leadId}|${etapa}`;
        if (concluidos.has(key)) continue;
        if (reagendadoFuturo.has(key)) continue;
        const saved = pendentePorChave.get(key);
        const due = saved?.data_prevista ? effectiveFuDay(saved.data_prevista) : fuDay(addFuBusinessDays(dataMat, Number(etapa.slice(2))));
        if (due > fuDay(hoje)) continue;

        computados.push({
          lead_id: leadId,
          tipo: etapa,
          data_matricula: info.data_fechamento,
          diasDesdeMatricula: dias,
          data_prevista: due,
          lead: {
            id: info.lead.id,
            nome: info.lead.nome,
            telefone: info.lead.telefone,
            email: info.lead.email,
          },
        });
      }

      const excluded = await transitionExclusions(unidadeAtual.id,'R01',computados.flatMap(item => {
        const cycle = maisRecentePorLead.get(item.lead_id)?.id;
        return cycle ? [{lead_id:item.lead_id,etapa:item.tipo,ciclo_id:cycle}] : [];
      }));
      // Resposta de leitura antiga não pode sobrescrever uma mais nova nem desfazer um envio confirmado.
      if (!gate.isLatest(token)) return;
      setItems(confirmados.aplicar(computados.filter(item=>!excluded.has(`${item.lead_id}|${item.tipo}`)), i => fuChave(i.lead_id, i.tipo), inicio));
      setError(null);
    } catch (e) {
      console.error('Erro ao carregar FU de matriculados:', e);
      if (gate.isLatest(token)) setError('Não foi possível carregar os FU de matriculados.');
    } finally {
      if (gate.isLatest(token)) setLoading(false);
    }
  }, [unidadeAtual, gate, confirmados]);

  /** Grava o FU e só retira o aluno da lista depois que o servidor devolve o registro concluído. */
  const confirmarEnvio = useCallback(async (item: FollowUpMatriculadoItem, responsavel: string) => {
    if (!unidadeAtual) throw new Error('Unidade não selecionada.');
    const agora = new Date().toISOString();
    const { data, error: erro } = await supabase
      .from('follow_ups')
      .upsert({
        lead_id: item.lead_id,
        unidade_id: unidadeAtual.id,
        tipo: item.tipo,
        data_referencia: item.data_matricula,
        data_prevista: agora,
        status: 'concluido',
        concluido_em: agora,
        concluido_por: responsavel,
        cancelado_motivo: null,
      }, { onConflict: 'lead_id,tipo' })
      .select('id,status,concluido_em,concluido_por');
    if (erro) throw erro;
    const gravado = exigirGravado(data);
    const chave = fuChave(item.lead_id, item.tipo);
    confirmados.marcar(chave);
    setItems(prev => prev.filter(i => fuChave(i.lead_id, i.tipo) !== chave));
    return gravado;
  }, [unidadeAtual, confirmados]);

  const reagendar = useCallback(async (item: FollowUpMatriculadoItem, dia: string) => {
    if (!unidadeAtual) throw new Error('Unidade não selecionada.');
    const { data, error: erro } = await supabase
      .from('follow_ups')
      .upsert({
        lead_id: item.lead_id,
        unidade_id: unidadeAtual.id,
        tipo: item.tipo,
        data_referencia: item.data_matricula,
        data_prevista: `${dia}T00:00:00-03:00`,
        status: 'pendente',
        concluido_em: null,
        concluido_por: null,
        cancelado_motivo: 'reagendado',
      }, { onConflict: 'lead_id,tipo' })
      .select('id,status,concluido_em,concluido_por');
    if (erro) throw erro;
    // D+30 continua sem reagendamento: o servidor descarta e nada volta, então não é sucesso.
    exigirGravado(data, 'pendente');
    confirmados.esquecer(fuChave(item.lead_id, item.tipo));
    setItems(prev => prev.filter(i => fuChave(i.lead_id, i.tipo) !== fuChave(item.lead_id, item.tipo)));
  }, [unidadeAtual, confirmados]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  // Realtime: follow_ups + interacoes da unidade
  useEffect(() => {
    if (!unidadeAtual) return;
    // Debounce bursts of changes (e.g. bulk updates) into a single refetch.
    const refresh = createCoalescedRefresh(fetchItems, 1500);
    const schedule = refresh.schedule;
    const channel = supabase
      .channel('follow_ups_matriculados_realtime')
      .on('postgres_changes', {
        event: '*', schema: 'public', table: 'follow_ups',
        filter: `unidade_id=eq.${unidadeAtual.id}`,
      }, schedule)
      .on('postgres_changes', {
        event: '*', schema: 'public', table: 'interacoes',
        filter: `unidade_id=eq.${unidadeAtual.id}`,
      }, schedule)
      .subscribe();
    return () => { refresh.cancel(); supabase.removeChannel(channel); };
  }, [unidadeAtual?.id, fetchItems]);

  // Urgent = vencidos ou hoje (mesma lógica usada antes)
  const urgentItems = useMemo(() => {
    // Toda etapa calculada já é "hoje ou vencida" — D+1 com 0 dia conta como hoje,
    // D+7 com 7 dias conta como hoje, etc. Itens com dias < etapa-target ficariam "futuros"
    // mas como filtramos apenas etapas atingidas, todos aqui são urgentes.
    return items;
  }, [items]);

  return { items, urgentItems, loading, error, refetch: fetchItems, confirmarEnvio, reagendar };
}
