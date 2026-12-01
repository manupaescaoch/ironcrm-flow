import { useEffect, useMemo, useState } from 'react';
import { Cake, RefreshCw, Smile, UserMinus } from 'lucide-react';
import { KPICard } from '@/components/ui/kpi-card';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useAcompanhamentoLeitura } from '@/hooks/useAcompanhamentoLeitura';
import { intervaloAniversario } from '@/lib/acompanhamentoApresentacao';
import { calcularNps } from '@/lib/npsKpi';
import { semanaReferencia, type ItemRetencao, type TipoRetencao } from '@/lib/retencaoListas';
import { RetencaoListaSection } from './RetencaoListaSection';

type ConviteNps = { id: string; aluno_nome: string; telefone: string | null; prioridade: string; data_envio: string; turno: string; confirmado_em: string | null; confirmado_por_nome: string | null };
type RespostaNps = { id: string; nome: string; whatsapp: string | null; nota_nps: number; categoria: string | null; created_at: string };

/** Retention cards on Operação; clicking a card opens its contact list below (Abrir + Enviado). */
export function RetencaoKPIRow({ unidadeId, unidadeNome }: { unidadeId: string; unidadeNome: string }) {
  const { user } = useAuth();
  const [respostas, setRespostas] = useState<RespostaNps[] | null>(null);
  const [convites, setConvites] = useState<ConviteNps[] | null>(null);
  const [aberta, setAberta] = useState<TipoRetencao | null>(null);

  useEffect(() => {
    let vivo = true;
    setRespostas(null);
    const hoje = new Date();
    const inicio = new Date(hoje.getFullYear(), hoje.getMonth(), 1).toISOString();
    void supabase.from('nps_respostas').select('id,nome,whatsapp,nota_nps,categoria,created_at').eq('unidade_id', unidadeId).gte('created_at', inicio).order('nota_nps')
      .then(({ data, error }) => { if (vivo) setRespostas(error ? [] : (data ?? []) as RespostaNps[]); });
    const competencia = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`;
    setConvites(null);
    void supabase.from('nps_convites').select('id,aluno_nome,telefone,prioridade,data_envio,turno,confirmado_em,confirmado_por_nome')
      .eq('unidade_id', unidadeId).eq('competencia', competencia).eq('status', 'disponibilizado').order('data_envio', { ascending: false }).order('created_at')
      .then(({ data, error }) => { if (vivo) setConvites(error ? [] : (data ?? []) as ConviteNps[]); });
    return () => { vivo = false; };
  }, [unidadeId]);
  const convitesPendentes = convites?.filter(c => !c.confirmado_em).length ?? null;
  const nps = useMemo(() => (respostas ? calcularNps(respostas.map(r => Number(r.nota_nps))) : null), [respostas]);

  const semana = useMemo(() => intervaloAniversario('sete_dias'), []);
  const usuarioId = user?.id ?? '';
  const aniv = useAcompanhamentoLeitura({ usuarioId, unidadeId, aba: 'aniversariantes', cursor: null, ...semana }, !!usuarioId);
  const ren = useAcompanhamentoLeitura({ usuarioId, unidadeId, aba: 'renovacoes', cursor: null, dias: 7 }, !!usuarioId);
  const freq = useAcompanhamentoLeitura({ usuarioId, unidadeId, aba: 'frequencia', cursor: null, dias: 7 }, !!usuarioId);

  const indicador = (r: typeof aniv, k: string) => {
    if (r.carregando) return '…';
    const v = r.resultado?.estado === 'ok' ? r.resultado.pagina.indicadores[k] : null;
    return v === null || v === undefined ? '—' : v;
  };
  const registros = (r: typeof aniv) => (r.resultado?.estado === 'ok' ? r.resultado.pagina.registros : []);
  const ano = String(new Date().getFullYear());
  const semanaRef = semanaReferencia();

  const listas = useMemo<Record<TipoRetencao, ItemRetencao[]>>(() => ({
    nps: (convites ?? []).map(c => ({ ref: c.id, nome: c.aluno_nome, telefone: c.telefone, referencia: 'convite', tag: 'Convite', enviadoPor: c.confirmado_em ? (c.confirmado_por_nome ?? 'Equipe') : null,
      detalhe: `${c.prioridade} · lista de ${c.data_envio.split('-').reverse().join('/')} ${c.turno}` })),
    aniversario: registros(aniv).map(r => ({ ref: r.id, nome: r.celulas[0] ?? 'Aluno', telefone: r.celulas[2], referencia: ano, detalhe: `Aniversário ${r.celulas[1] ?? '—'}` })),
    renovacao: registros(ren).map(r => ({ ref: r.id, nome: r.celulas[0] ?? 'Aluno', telefone: null, referencia: r.celulas[2] ?? 'sem-data', detalhe: `${r.celulas[1] ?? 'Plano —'} · vence ${r.celulas[2] ?? '—'}` })),
    faltante: registros(freq).map(r => ({ ref: r.id, nome: r.celulas[0] ?? 'Aluno', telefone: null, referencia: semanaRef, detalhe: `Última presença ${r.celulas[1] ?? '—'} · ${r.celulas[2] ?? '—'} dias sem treinar` })),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [convites, aniv.resultado, ren.resultado, freq.resultado, ano, semanaRef]);

  const estado: Record<TipoRetencao, { carregando: boolean; indisponivel: boolean }> = {
    nps: { carregando: convites === null, indisponivel: false },
    aniversario: { carregando: aniv.carregando, indisponivel: aniv.resultado?.estado !== 'ok' },
    renovacao: { carregando: ren.carregando, indisponivel: ren.resultado?.estado !== 'ok' },
    faltante: { carregando: freq.carregando, indisponivel: freq.resultado?.estado !== 'ok' },
  };
  const alternar = (t: TipoRetencao) => setAberta(a => (a === t ? null : t));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2">
        <KPICard variant="dashboard" title="NPS do mês" icon={Smile} isActive={aberta === 'nps'}
          value={respostas === null ? '…' : nps?.score ?? '—'}
          subtitle={`${convitesPendentes === null ? '…' : convitesPendentes} convites para enviar · ${nps ? `${nps.total} respostas` : 'sem respostas no mês'}`}
          onClick={() => alternar('nps')} />
        <KPICard variant="dashboard" title="Aniversariantes da Semana" icon={Cake} isActive={aberta === 'aniversario'}
          value={indicador(aniv, 'Aniversariantes')} subtitle="Próximos 7 dias" onClick={() => alternar('aniversario')} />
        <KPICard variant="dashboard" title="Renovações" icon={RefreshCw} isActive={aberta === 'renovacao'}
          value={indicador(ren, 'Vencem em até 7 dias')} subtitle="Vencem em até 7 dias" onClick={() => alternar('renovacao')} />
        <KPICard variant="dashboard" title="Faltantes D+7" icon={UserMinus} isActive={aberta === 'faltante'}
          value={indicador(freq, 'Ausentes há 7 dias')} subtitle="Sem treinar há 7 dias ou mais" onClick={() => alternar('faltante')} />
      </div>
      {aberta && <RetencaoListaSection tipo={aberta} itens={listas[aberta]} {...estado[aberta]} unidadeId={unidadeId} unidadeNome={unidadeNome} />}
    </div>
  );
}
