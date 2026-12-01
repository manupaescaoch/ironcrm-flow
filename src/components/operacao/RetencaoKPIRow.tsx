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

type RespostaNps = { id: string; nome: string; whatsapp: string | null; nota_nps: number; categoria: string | null; created_at: string };
const classe = (n: number) => (n >= 9 ? 'Promotor' : n >= 7 ? 'Passivo' : 'Detrator');

/** Retention cards on Operação; clicking a card opens its contact list below (Abrir + Enviado). */
export function RetencaoKPIRow({ unidadeId, unidadeNome }: { unidadeId: string; unidadeNome: string }) {
  const { user } = useAuth();
  const [respostas, setRespostas] = useState<RespostaNps[] | null>(null);
  const [aberta, setAberta] = useState<TipoRetencao | null>(null);

  useEffect(() => {
    let vivo = true;
    setRespostas(null);
    const hoje = new Date();
    const inicio = new Date(hoje.getFullYear(), hoje.getMonth(), 1).toISOString();
    void supabase.from('nps_respostas').select('id,nome,whatsapp,nota_nps,categoria,created_at').eq('unidade_id', unidadeId).gte('created_at', inicio).order('nota_nps')
      .then(({ data, error }) => { if (vivo) setRespostas(error ? [] : (data ?? []) as RespostaNps[]); });
    return () => { vivo = false; };
  }, [unidadeId]);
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
    nps: (respostas ?? []).map(r => ({ ref: r.id, nome: r.nome, telefone: r.whatsapp, referencia: 'resposta', tag: classe(Number(r.nota_nps)),
      detalhe: `Nota ${r.nota_nps} · ${new Date(r.created_at).toLocaleDateString('pt-BR')}` })),
    aniversario: registros(aniv).map(r => ({ ref: r.id, nome: r.celulas[0] ?? 'Aluno', telefone: r.celulas[2], referencia: ano, detalhe: `Aniversário ${r.celulas[1] ?? '—'}` })),
    renovacao: registros(ren).map(r => ({ ref: r.id, nome: r.celulas[0] ?? 'Aluno', telefone: null, referencia: r.celulas[2] ?? 'sem-data', detalhe: `${r.celulas[1] ?? 'Plano —'} · vence ${r.celulas[2] ?? '—'}` })),
    faltante: registros(freq).map(r => ({ ref: r.id, nome: r.celulas[0] ?? 'Aluno', telefone: null, referencia: semanaRef, detalhe: `Última presença ${r.celulas[1] ?? '—'} · ${r.celulas[2] ?? '—'} dias sem treinar` })),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [respostas, aniv.resultado, ren.resultado, freq.resultado, ano, semanaRef]);

  const estado: Record<TipoRetencao, { carregando: boolean; indisponivel: boolean }> = {
    nps: { carregando: respostas === null, indisponivel: false },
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
          subtitle={nps ? `${nps.total} respostas · ${nps.promotores} promotores · ${nps.detratores} detratores` : 'Sem respostas neste mês'}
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
