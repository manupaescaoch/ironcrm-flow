import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Cake, RefreshCw, Smile, UserMinus } from 'lucide-react';
import { KPICard } from '@/components/ui/kpi-card';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useAcompanhamentoLeitura } from '@/hooks/useAcompanhamentoLeitura';
import { intervaloAniversario } from '@/lib/acompanhamentoApresentacao';
import { calcularNps } from '@/lib/npsKpi';

/** Retention cards on Operação: NPS of the month (CRM answers) and student counts published by the existing reader. */
export function RetencaoKPIRow({ unidadeId }: { unidadeId: string }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [notas, setNotas] = useState<number[] | null>(null);

  useEffect(() => {
    let vivo = true;
    setNotas(null);
    const hoje = new Date();
    const inicio = new Date(hoje.getFullYear(), hoje.getMonth(), 1).toISOString();
    void supabase.from('nps_respostas').select('nota_nps').eq('unidade_id', unidadeId).gte('created_at', inicio)
      .then(({ data, error }) => { if (vivo) setNotas(error ? [] : (data ?? []).map(r => Number(r.nota_nps))); });
    return () => { vivo = false; };
  }, [unidadeId]);
  const nps = useMemo(() => (notas ? calcularNps(notas) : null), [notas]);

  const semana = useMemo(() => intervaloAniversario('sete_dias'), []);
  const usuarioId = user?.id ?? '';
  const aniv = useAcompanhamentoLeitura({ usuarioId, unidadeId, aba: 'aniversariantes', cursor: null, ...semana }, !!usuarioId);
  const ren = useAcompanhamentoLeitura({ usuarioId, unidadeId, aba: 'renovacoes', cursor: null, dias: 7 }, !!usuarioId);
  const freq = useAcompanhamentoLeitura({ usuarioId, unidadeId, aba: 'frequencia', cursor: null, dias: 7 }, !!usuarioId);

  const indicador = (r: typeof aniv, chave: string) => {
    if (r.carregando) return '…';
    const v = r.resultado?.estado === 'ok' ? r.resultado.pagina.indicadores[chave] : null;
    return v === null || v === undefined ? '—' : v;
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2">
      <KPICard variant="dashboard" title="NPS do mês" icon={Smile}
        value={notas === null ? '…' : nps?.score ?? '—'}
        subtitle={nps ? `${nps.total} respostas · ${nps.promotores} promotores · ${nps.detratores} detratores` : 'Sem respostas neste mês'}
        onClick={() => navigate('/nps/dashboard')} />
      <KPICard variant="dashboard" title="Aniversariantes da Semana" icon={Cake}
        value={indicador(aniv, 'Aniversariantes')} subtitle="Próximos 7 dias"
        onClick={() => navigate('/gestao-alunos?aba=aniversariantes')} />
      <KPICard variant="dashboard" title="Renovações" icon={RefreshCw}
        value={indicador(ren, 'Vencem em até 7 dias')} subtitle="Vencem em até 7 dias"
        onClick={() => navigate('/gestao-alunos?aba=renovacoes')} />
      <KPICard variant="dashboard" title="Faltantes D+7" icon={UserMinus}
        value={indicador(freq, 'Ausentes há 7 dias')} subtitle="Sem treinar há 7 dias ou mais"
        onClick={() => navigate('/gestao-alunos?aba=frequencia')} />
    </div>
  );
}
