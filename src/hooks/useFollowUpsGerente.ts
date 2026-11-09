import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { FuConfirmados, createLatestGate, createCoalescedRefresh, exigirGravado, fuChave } from '@/lib/fuConfirmacao';
import { useUnidade } from '@/contexts/UnidadeContext';
import { fuDate, fuDay, addFuBusinessDays, diffFuBusinessDays, effectiveFuDay } from '@/lib/fuBusinessDays';
import { transitionExclusions } from '@/lib/fuTransition';

export type FollowUpGerenteTipo = 'G+7' | 'G+30';

export interface FollowUpGerenteItem {
  lead_id: string;
  tipo: FollowUpGerenteTipo;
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
 * Régua do FU Gerente (dias desde a matrícula):
 *   0–6    → não aparece
 *   7–29   → G+7
 *   30–45  → G+30
 *   >45    → não aparece
 */
function calcularEtapa(dias: number): FollowUpGerenteTipo | null {
  if (dias < 7) return null;
  if (dias <= 29) return 'G+7';
  if (dias <= 45) return 'G+30';
  return null;
}

function diffDays(dataMatricula: Date, hoje: Date) {
  return diffFuBusinessDays(dataMatricula, hoje);
}

export function useFollowUpsGerente() {
  const { unidadeAtual } = useUnidade();
  const [items, setItems] = useState<FollowUpGerenteItem[]>([]);
  const [loading, setLoading] = useState(false);
  const gate = useRef(createLatestGate()).current;
  const confirmados = useRef(new FuConfirmados()).current;

  const fetchItems = useCallback(async () => {
    if (!unidadeAtual) return;
    const token = gate.begin();
    const inicio = Date.now();
    setLoading(true);
    try {
      const { data: matriculas, error: errMat } = await supabase
        .from('interacoes')
        .select(`
          id, lead_id, data_fechamento,
          leads!inner (id, nome, telefone, email, is_matriculado, ativo)
        `)
        .eq('unidade_id', unidadeAtual.id)
        .eq('fechou_matricula', true)
        .not('data_fechamento', 'is', null)
        .gte('data_fechamento', fuDay(new Date(Date.now() - 80 * 86400000)))
        .order('data_fechamento', { ascending: false });

      if (errMat) {
        console.error('Erro ao buscar matriculados (FU gerente):', errMat);
        return;
      }
      if (!gate.isLatest(token)) return;

      const maisRecentePorLead = new Map<string, { id: string; data_fechamento: string; lead: any }>();
      (matriculas || []).forEach((row: any) => {
        const lead = row.leads;
        if (!lead || lead.is_matriculado !== true || lead.ativo === false) return;
        if (!maisRecentePorLead.has(row.lead_id)) {
          maisRecentePorLead.set(row.lead_id, { id: row.id, data_fechamento: row.data_fechamento, lead });
        }
      });

      const leadIds = Array.from(maisRecentePorLead.keys());
      if (leadIds.length === 0) {
        if (gate.isLatest(token)) setItems([]);
        return;
      }

      const fus: any[] = [];
      for (let i = 0; i < leadIds.length; i += 100) {
        const { data, error: errFu } = await supabase
          .from('follow_ups')
          .select('lead_id, tipo, status, data_prevista')
          .eq('unidade_id', unidadeAtual.id)
          .in('lead_id', leadIds.slice(i, i + 100))
          .in('tipo', ['G+7', 'G+30']);
        if (errFu) console.error('Erro ao buscar follow_ups gerente:', errFu);
        fus.push(...(data ?? []));
      }

      const concluidos = new Set<string>();
      const reagendadoFuturo = new Set<string>();
      const hoje = fuDate(new Date());
      hoje.setHours(0, 0, 0, 0);

      (fus || []).forEach((f: any) => {
        const key = `${f.lead_id}|${f.tipo}`;
        if (f.status === 'concluido') {
          concluidos.add(key);
        } else if (f.status === 'pendente' && f.data_prevista) {
          if (fuDate(effectiveFuDay(f.data_prevista)) > hoje) reagendadoFuturo.add(key);
        }
      });

      const computados: FollowUpGerenteItem[] = [];
      const { data: managed, error: managedError } = await supabase.from('tasks').select('fu_gerencial_matricula_id').eq('unidade_id',unidadeAtual.id).not('fu_gerencial_etapa','is',null);
      if (managedError) throw managedError;
      const managedIds = new Set((managed ?? []).map(t => t.fu_gerencial_matricula_id));
      for (const [leadId, info] of maisRecentePorLead) {
        const dias = diffDays(fuDate(info.data_fechamento), hoje);
        const etapa = calcularEtapa(dias);
        if (!etapa) continue;
        if (etapa === 'G+30' && managedIds.has(info.id)) continue;

        const key = `${leadId}|${etapa}`;
        if (concluidos.has(key) || reagendadoFuturo.has(key)) continue;
        const saved = (fus || []).find(f => f.lead_id === leadId && f.tipo === etapa && f.status === 'pendente');
        const due = saved?.data_prevista ? effectiveFuDay(saved.data_prevista) : fuDay(addFuBusinessDays(info.data_fechamento, Number(etapa.slice(2))));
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

      const excluded = await transitionExclusions(unidadeAtual.id,'G02',computados.flatMap(item=>{
        const cycle=maisRecentePorLead.get(item.lead_id)?.id;
        return cycle ? [{lead_id:item.lead_id,etapa:item.tipo,ciclo_id:cycle}] : [];
      }));
      // Resposta de leitura antiga não pode sobrescrever uma mais nova nem desfazer um envio confirmado.
      if (!gate.isLatest(token)) return;
      setItems(confirmados.aplicar(computados.filter(item=>!excluded.has(`${item.lead_id}|${item.tipo}`)), i => fuChave(i.lead_id, i.tipo), inicio));
    } finally {
      if (gate.isLatest(token)) setLoading(false);
    }
  }, [unidadeAtual, gate, confirmados]);

  /** Grava o envio e só retira o aluno da lista depois que o servidor devolve o FU concluído. */
  const confirmarEnvio = useCallback(async (item: FollowUpGerenteItem, responsavel: string) => {
    if (!unidadeAtual) throw new Error('Unidade não selecionada.');
    const agora = new Date().toISOString();
    const { data, error } = await supabase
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
    if (error) throw error;
    const gravado = exigirGravado(data);
    const chave = fuChave(item.lead_id, item.tipo);
    confirmados.marcar(chave);
    setItems(prev => prev.filter(i => fuChave(i.lead_id, i.tipo) !== chave));
    return gravado;
  }, [unidadeAtual, confirmados]);

  const reagendar = useCallback(async (item: FollowUpGerenteItem, dia: string) => {
    if (!unidadeAtual) throw new Error('Unidade não selecionada.');
    const { data, error } = await supabase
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
    if (error) throw error;
    exigirGravado(data, 'pendente');
    confirmados.esquecer(fuChave(item.lead_id, item.tipo));
    setItems(prev => prev.filter(i => fuChave(i.lead_id, i.tipo) !== fuChave(item.lead_id, item.tipo)));
  }, [unidadeAtual, confirmados]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  useEffect(() => {
    if (!unidadeAtual) return;
    const refresh = createCoalescedRefresh(fetchItems, 1500);
    const schedule = refresh.schedule;
    const channel = supabase
      .channel('follow_ups_gerente_realtime')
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

  const urgentItems = useMemo(() => items, [items]);

  return { items, urgentItems, loading, refetch: fetchItems, confirmarEnvio, reagendar };
}
