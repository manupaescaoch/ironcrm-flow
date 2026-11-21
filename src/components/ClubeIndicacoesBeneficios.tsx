import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { RefreshCw } from 'lucide-react';
import { ConferenciaIndicacoes, estadoConferencia, nomesSituacoes, resultadoDaUnidade } from '@/lib/clubeIndicacoes';

type Origem = { id: string; lead_id: string; lead_nome: string; indicador_lead_id: string | null; indicador_nome: string | null };
const estados = { aguardando: 'Aguardando conferência do EVO OS', atualizado: 'Sincronizado', desatualizado: 'Dados desatualizados', falha: 'Falha de sincronização — última conferência preservada' };
const dataHora = (d: string | null) => d ? new Date(d).toLocaleString('pt-BR') : 'Ainda não recebida';

export function ClubeIndicacoesBeneficios({ unidadeId, origens, busca }: { unidadeId: string; origens: Origem[]; busca: string }) {
  const { user } = useAuth();
  const [agora, setAgora] = useState(Date.now());
  useEffect(() => { const timer = setInterval(() => setAgora(Date.now()), 60000); return () => clearInterval(timer); }, []);
  const consulta = useQuery({
    queryKey: ['clube-indicacoes-conferencia', user?.id, unidadeId],
    enabled: !!user && !!unidadeId,
    refetchInterval: 60000,
    queryFn: async () => {
      const tabela = () => supabase.from('indicacoes_conferencias' as never)
        .select('sincronizacao_id,unidade_id,status,recebida_em,conferido_em,valido_ate,resultados,motivo').eq('unidade_id', unidadeId);
      const [a, u] = await Promise.all([
        tabela().eq('status', 'sucesso').order('conferido_em', { ascending: false }).limit(1),
        tabela().order('recebida_em', { ascending: false }).limit(1),
      ]);
      const erro = a.error || u.error;
      if (erro) {
        if (['PGRST205', '42P01'].includes(erro.code)) return { atual: null, ultimo: null, preparado: false };
        throw erro;
      }
      const atuais = a.data as unknown as ConferenciaIndicacoes[];
      const ultimos = u.data as unknown as ConferenciaIndicacoes[];
      return { atual: atuais[0] ?? null, ultimo: ultimos[0] ?? null, preparado: true };
    },
  });
  const atual = consulta.data?.atual ?? null;
  const ultimo = consulta.data?.ultimo ?? null;
  const ids = Array.from(new Set([
    ...origens.flatMap(o => o.indicador_lead_id ? [o.indicador_lead_id, o.lead_id] : []),
    ...(atual?.resultados ?? []).flatMap(r => [r.indicador_lead_id, ...r.indicados.map(i => i.lead_indicado_id)]),
  ])).sort();
  const nomes = useQuery({
    queryKey: ['clube-indicacoes-nomes', user?.id, unidadeId, ids], enabled: !!user && ids.length > 0,
    queryFn: async () => {
      const mapa: Record<string, string> = {};
      for (let from = 0; from < ids.length; from += 200) {
        const { data, error } = await supabase.from('leads').select('id,nome').eq('unidade_id', unidadeId).in('id', ids.slice(from, from + 200));
        if (error) throw error;
        for (const aluno of data || []) mapa[aluno.id] = aluno.nome;
      }
      return mapa;
    },
  });
  const nome = (id: string) => nomes.data?.[id] || origens.find(o => o.lead_id === id)?.lead_nome || origens.find(o => o.indicador_lead_id === id)?.indicador_nome || 'Aluno vinculado';
  const indicadores = Array.from(new Set([...origens.flatMap(o => o.indicador_lead_id ? [o.indicador_lead_id] : []), ...(atual?.resultados ?? []).map(r => r.indicador_lead_id)]));
  const filtrados = indicadores.filter(id => !busca || nome(id).toUpperCase().includes(busca) || origens.some(o => o.indicador_lead_id === id && o.lead_nome.toUpperCase().includes(busca)) || resultadoDaUnidade(atual, unidadeId, id)?.indicados.some(i => nome(i.lead_indicado_id).toUpperCase().includes(busca)));
  const estado = estadoConferencia(atual, ultimo, agora);
  return <section className="space-y-4" aria-label="Benefícios conferidos">
    <div className="flex flex-wrap justify-between items-start gap-3">
      <div className="min-w-0 space-y-1">
        <h2 className="text-lg font-semibold">Benefícios por aluno indicador</h2>
        <Badge variant={estado === 'atualizado' ? 'outline' : 'secondary'} className="whitespace-normal">{consulta.isLoading ? 'Consultando conferência…' : consulta.isError ? 'Não foi possível consultar a sincronização' : estados[estado]}</Badge>
        <p className="text-sm text-muted-foreground">Última conferência: {dataHora(atual?.conferido_em ?? null)}</p>
        {atual && <p className="text-xs text-muted-foreground">Validade informada pelo EVO OS: {dataHora(atual.valido_ate)}</p>}
        {consulta.data?.preparado === false && <p className="text-sm text-muted-foreground">Recebimento dos benefícios ainda não ativado.</p>}
        {nomes.isError && <p className="text-sm text-destructive">Não foi possível consultar os nomes dos alunos.</p>}
      </div>
      <Button variant="outline" size="sm" disabled={consulta.isFetching} onClick={() => { void consulta.refetch(); void nomes.refetch(); }}><RefreshCw className="mr-2 h-4 w-4" />Consultar atualização</Button>
    </div>
    {filtrados.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum aluno indicador vinculado encontrado.</p> : <div className="divide-y border-y">
      {filtrados.map(id => {
        const resultado = resultadoDaUnidade(atual, unidadeId, id);
        const linhas = origens.filter(o => o.indicador_lead_id === id);
        const indicados = Array.from(new Set([...linhas.map(o => o.lead_id), ...(resultado?.indicados ?? []).map(i => i.lead_indicado_id)]));
        return <div key={id} className="py-4 space-y-3">
          <div className="flex flex-wrap justify-between gap-3"><h3 className="font-semibold break-words">{nome(id)}</h3><div className="flex flex-wrap gap-3 text-sm">
            <span>Vigente: <strong>{resultado ? `${resultado.percentual_vigente}%` : 'Não conferido'}</strong></span>
            <span>Futuro: <strong>{resultado ? `${resultado.percentual_futuro}%` : 'Não conferido'}</strong></span>
          </div></div>
          <div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>Aluno indicado</TableHead><TableHead>Situação na conferência</TableHead><TableHead>Benefício</TableHead></TableRow></TableHeader><TableBody>
            {indicados.map(leadId => { const item = resultado?.indicados.find(i => i.lead_indicado_id === leadId); return <TableRow key={leadId}><TableCell className="min-w-36 break-words">{nome(leadId)}</TableCell><TableCell><Badge variant="secondary" className="whitespace-normal">{item ? nomesSituacoes[item.status] : 'Aguardando conferência'}</Badge></TableCell><TableCell className="whitespace-nowrap">{item ? `${item.percentual}%${item.status === 'carencia' ? ' em carência' : ''}` : 'Não conferido'}</TableCell></TableRow>; })}
          </TableBody></Table></div>
        </div>;
      })}
    </div>}
  </section>;
}
