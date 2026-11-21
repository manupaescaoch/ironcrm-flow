import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useUnidade } from '@/contexts/UnidadeContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ChevronDown, ChevronUp, LockKeyhole } from 'lucide-react';
import { estadoConferencia, leituraBeneficiosBloqueada, nomesSituacoes, percentualOficial, podeConsultarUnidade, resultadoDaUnidade, type EstadoLeituraBeneficios } from '@/lib/clubeIndicacoes';

type Origem = { id: string; lead_id: string; lead_nome: string; indicador_lead_id: string | null; indicador_nome: string | null };
const estados: Record<EstadoLeituraBeneficios, string> = {
  sem_chave: 'Sem chave de consulta', contrato_pendente: 'Consulta ainda não habilitada',
  sem_conferencia: 'Sem conferência publicada', desatualizado: 'Dados desatualizados',
  erro: 'Erro ao consultar benefícios', atualizado: 'Conferência atualizada', sem_acesso: 'Unidade não autorizada',
};
const dataHora = (d: string | null) => d ? new Date(d).toLocaleString('pt-BR', { timeZone: 'America/Recife' }) : 'Não disponível';

export function ClubeIndicacoesBeneficios({ unidadeId, origens, busca }: { unidadeId: string; origens: Origem[]; busca: string }) {
  const { user, papelStatus } = useAuth();
  const { unidadesPermitidas } = useUnidade();
  const autorizado = podeConsultarUnidade(user?.id, papelStatus === 'ok', unidadeId, unidadesPermitidas);
  const [agora, setAgora] = useState(Date.now());
  const [abertos, setAbertos] = useState<string[]>([]);
  useEffect(() => { const timer = setInterval(() => setAgora(Date.now()), 60000); return () => clearInterval(timer); }, []);
  const leitura = leituraBeneficiosBloqueada();
  const atual = autorizado && leitura.conferencia?.unidade_id === unidadeId ? leitura.conferencia : null;
  const ids = Array.from(new Set([
    ...(autorizado ? origens.flatMap(o => o.indicador_lead_id ? [o.indicador_lead_id, o.lead_id] : []) : []),
    ...(atual?.resultados ?? []).flatMap(r => [r.indicador_lead_id, ...r.indicados.map(i => i.lead_indicado_id)]),
  ])).sort();
  const nomes = useQuery({
    queryKey: ['clube-indicacoes-nomes', user?.id, unidadeId, ids], enabled: autorizado && ids.length > 0,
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
  const indicadores = autorizado ? Array.from(new Set([...origens.flatMap(o => o.indicador_lead_id ? [o.indicador_lead_id] : []), ...(atual?.resultados ?? []).map(r => r.indicador_lead_id)])) : [];
  const filtrados = indicadores.filter(id => !busca || nome(id).toUpperCase().includes(busca) || origens.some(o => o.indicador_lead_id === id && o.lead_nome.toUpperCase().includes(busca)) || resultadoDaUnidade(atual, unidadeId, id)?.indicados.some(i => nome(i.lead_indicado_id).toUpperCase().includes(busca)));
  const estado = !autorizado ? 'sem_acesso' : atual ? estadoConferencia(atual, agora) : leitura.estado;
  const pendentes = autorizado ? origens.filter(o => !o.indicador_lead_id).length : 0;
  return <section className="space-y-4" aria-label="Benefícios conferidos">
    <div className="space-y-2">
      <h2 className="text-lg font-semibold">Benefícios por aluno indicador</h2>
      <Badge variant={estado === 'atualizado' ? 'outline' : 'secondary'} className="whitespace-normal">{estados[estado]}</Badge>
      {estado === 'sem_chave' && <p className="text-sm text-muted-foreground">A chave exclusiva do Clube de Indicações ainda não foi configurada. O acesso à leitura oficial do EVO OS aguarda confirmação.</p>}
      {estado === 'contrato_pendente' && <p className="text-sm text-muted-foreground">O acesso à leitura oficial ainda precisa ser confirmado.</p>}
      {estado === 'sem_conferencia' && <p className="text-sm text-muted-foreground">O EVO OS ainda não publicou uma conferência para esta unidade.</p>}
      {estado === 'desatualizado' && <p className="text-sm text-destructive">Conferência com mais de 48 horas ou ABC EVO não confirmado. Os percentuais abaixo não representam uma conferência atual.</p>}
      {estado === 'erro' && <p className="text-sm text-destructive">Não foi possível obter uma leitura oficial válida. Nenhum percentual foi estimado.</p>}
      <p className="text-sm text-muted-foreground">Última conferência: {dataHora(atual?.conferido_em ?? null)}</p>
      {!atual && <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <span>Vigente: <strong>Não disponível</strong></span>
        <span>Futuro: <strong>Não disponível</strong></span>
        <span>Em carência: <strong>Não disponível</strong></span>
      </div>}
      <Button variant="outline" size="sm" disabled title="Consulta bloqueada até confirmar contrato e chave exclusiva"><LockKeyhole className="mr-2 h-4 w-4" />Consulta não habilitada</Button>
      {pendentes > 0 && <p className="text-sm text-muted-foreground">{pendentes} {pendentes === 1 ? 'registro comercial pendente de vínculo' : 'registros comerciais pendentes de vínculo'} nesta unidade.</p>}
      {nomes.isError && <p className="text-sm text-destructive">Não foi possível consultar os nomes dos alunos.</p>}
    </div>
    {filtrados.length === 0 ? <p className="text-sm text-muted-foreground">{busca ? 'Nenhum indicador vinculado corresponde à busca.' : 'Nenhum aluno indicador vinculado nesta unidade.'}</p> : <div className="divide-y border-y">
      {filtrados.map(id => {
        const resultado = resultadoDaUnidade(atual, unidadeId, id);
        const linhas = origens.filter(o => o.indicador_lead_id === id);
        const indicados = Array.from(new Set([...linhas.map(o => o.lead_id), ...(resultado?.indicados ?? []).map(i => i.lead_indicado_id)]));
        const aberto = abertos.includes(id) || !!busca;
        return <div key={id} className="py-4 space-y-3">
          <div className="flex flex-wrap justify-between items-start gap-3"><h3 className="font-semibold break-words">{nome(id)}</h3><div className="flex flex-wrap gap-3 text-sm">
            <span>Vigente: <strong>{percentualOficial(resultado?.percentual_vigente)}</strong></span>
            <span>Futuro: <strong>{percentualOficial(resultado?.percentual_futuro)}</strong></span>
            <span>Em carência: <strong>{percentualOficial(resultado?.percentual_carencia)}</strong></span>
          </div></div>
          <Button variant="ghost" size="sm" aria-expanded={aberto} onClick={() => setAbertos(prev => prev.includes(id) ? prev.filter(v => v !== id) : [...prev, id])}>{aberto ? <ChevronUp className="mr-2 h-4 w-4" /> : <ChevronDown className="mr-2 h-4 w-4" />}Indicados ({indicados.length})</Button>
          {aberto && <div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>Aluno indicado</TableHead><TableHead>Situação na conferência</TableHead><TableHead>Benefício oficial</TableHead></TableRow></TableHeader><TableBody>
            {indicados.map(leadId => { const item = resultado?.indicados.find(i => i.lead_indicado_id === leadId); return <TableRow key={leadId}><TableCell className="min-w-36 break-words">{nome(leadId)}</TableCell><TableCell><Badge variant="secondary" className="whitespace-normal">{item ? nomesSituacoes[item.status] : 'Sem conferência'}</Badge></TableCell><TableCell className="whitespace-nowrap">{percentualOficial(item?.percentual)}</TableCell></TableRow>; })}
          </TableBody></Table></div>}
        </div>;
      })}
    </div>}
  </section>;
}
