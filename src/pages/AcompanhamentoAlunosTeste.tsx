import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Database, Users, Unplug } from 'lucide-react';
import { Layout } from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';
import { useUnidade } from '@/contexts/UnidadeContext';
import { abasAcompanhamento } from '@/lib/acompanhamentoAlunosTeste';

function ConteudoUnidade({ nome }: { nome: string }) {
  const [aba, setAba] = useState('central');
  return <main className="min-w-0 space-y-5 p-4 md:p-6" data-acompanhamento-teste>
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0 space-y-2">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><Users className="h-4 w-4" aria-hidden="true" /><span>Relacionamento</span><span aria-hidden="true">/</span><span>{nome}</span></div>
        <h1 className="break-words text-2xl font-semibold text-foreground">Acompanhamento de Alunos</h1>
      </div>
      <Button asChild variant="outline" size="sm"><Link to="/design-system-teste?visual=crm2"><ArrowLeft className="h-4 w-4" aria-hidden="true" />Voltar ao teste</Link></Button>
    </header>
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-y border-border py-3 text-xs">
      <span className="flex items-center gap-2"><Database className="h-4 w-4 text-muted-foreground" aria-hidden="true" />Fonte: EVO OS</span>
      <Badge variant="outline">Integração aguardando contrato</Badge>
      <span className="text-muted-foreground">Última atualização: indisponível</span>
    </div>
    <Tabs value={aba} onValueChange={setAba} className="min-w-0">
      <div className="overflow-x-auto pb-2">
        <TabsList aria-label="Áreas de acompanhamento" className="h-auto w-max justify-start gap-1 bg-transparent p-0">
          {abasAcompanhamento.map(item => <TabsTrigger key={item.id} value={item.id} className="min-h-10 border-b-2 border-transparent px-3 data-[state=active]:border-primary data-[state=active]:text-primary">{item.titulo}</TabsTrigger>)}
        </TabsList>
      </div>
      {abasAcompanhamento.map(item => <TabsContent key={item.id} value={item.id} className="space-y-5">
        <h2 className="sr-only">{item.titulo}</h2>
        <section aria-label={`Indicadores de ${item.titulo}`} className="grid grid-cols-2 gap-4 border-b border-border py-4 lg:grid-cols-4">
          {item.indicadores.map(indicador => <div key={indicador} className="min-w-0"><p className="text-xs text-muted-foreground">{indicador}</p><p className="mt-2 text-2xl font-semibold" aria-label="Indisponível">—</p><p className="mt-1 text-xs text-muted-foreground">Indisponível</p></div>)}
        </section>
        {item.id === 'aniversariantes' && <div className="flex flex-wrap items-center gap-2" aria-label="Filtros de aniversariantes"><CalendarDays className="h-4 w-4 text-muted-foreground" aria-hidden="true" />{['Hoje', 'Próximos 7 dias', 'Mês atual', 'Pendentes', 'Parabenizados'].map(filtro => <Button key={filtro} variant="outline" size="sm" disabled>{filtro}</Button>)}</div>}
        <section className="min-w-0" aria-label={`Registros de ${item.titulo}`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm"><caption className="sr-only">{item.titulo} · {nome}</caption><thead className="border-b border-border"><tr>{item.colunas.map(coluna => <th scope="col" key={coluna} className="px-3 py-3 text-xs font-medium text-muted-foreground">{coluna}</th>)}</tr></thead><tbody><tr><td colSpan={item.colunas.length} className="px-4 py-12 text-center">
              <div role="status" className="mx-auto flex max-w-md flex-col items-center gap-3"><Unplug className="h-8 w-8 text-muted-foreground" aria-hidden="true" /><p className="font-medium text-foreground">Dados ainda indisponíveis</p><p className="text-sm text-muted-foreground">{item.dependencias}</p><Badge variant="outline">{nome}</Badge></div>
            </td></tr></tbody></table>
          </div>
        </section>
      </TabsContent>)}
    </Tabs>
  </main>;
}

export default function AcompanhamentoAlunosTeste() {
  const { user } = useAuth();
  const { unidadeAtual, unidadesPermitidas, loading, erro } = useUnidade();
  // Remount on user/unit change: no filters, selections or future rows can cross scopes.
  const autorizada = unidadesPermitidas.some(unidade => unidade.id === unidadeAtual?.id);
  return <Layout>{loading ? <p role="status" className="p-6 text-sm text-muted-foreground">Validando unidade…</p> : erro || !unidadeAtual || !autorizada ? <p role="alert" className="p-6 text-sm text-destructive">Não foi possível confirmar a unidade selecionada.</p> : <ConteudoUnidade key={`${user?.id}:${unidadeAtual.id}`} nome={unidadeAtual.nome} />}</Layout>;
}