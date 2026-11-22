import { useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useFormularioRespostas } from '@/hooks/useFormulariosData';
import { RESPOSTAS_POR_PAGINA } from '@/lib/formularioRespostasConsulta';
import { formatTimestampInBrasilia } from '@/lib/brasilia';

function respostaTexto(valor: unknown): string {
  if (valor == null || valor === '') return '—';
  if (typeof valor === 'boolean') return valor ? 'Sim' : 'Não';
  if (Array.isArray(valor)) return valor.map(respostaTexto).join(', ');
  return typeof valor === 'object' ? JSON.stringify(valor) : String(valor);
}

export function FormularioRespostasList({ formularioId, onBack }: { formularioId: string; onBack: () => void }) {
  const [pagina, setPagina] = useState(0);
  const { data = [], isLoading, isFetching, isError, refetch } = useFormularioRespostas(formularioId, pagina);
  return <section className="min-w-0 space-y-4" aria-label="Respostas do formulário">
    <header className="flex flex-wrap items-center gap-3">
      <Button variant="outline" size="icon" aria-label="Voltar aos formulários" onClick={onBack}><ArrowLeft className="h-4 w-4" /></Button>
      <h2 className="flex-1 text-lg font-semibold">Respostas do formulário</h2>
      <Button variant="outline" size="icon" aria-label="Atualizar respostas" disabled={isFetching} onClick={() => refetch()}><RefreshCw className="h-4 w-4" /></Button>
    </header>
    {isLoading ? <p role="status">Carregando respostas…</p> : isError ? <div role="alert" className="space-y-3 border border-destructive p-4"><p>Não foi possível consultar as respostas.</p><Button variant="outline" onClick={() => refetch()}>Tentar novamente</Button></div> : data.length === 0 ? <p className="py-8 text-sm text-muted-foreground">Nenhuma resposta disponível nesta página.</p> : <div className="divide-y divide-border">
      {data.map(resposta => <article key={resposta.id} className="space-y-3 py-4">
        <header className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="break-words font-semibold">{resposta.respondido_por_nome}</h3><time className="text-xs text-muted-foreground">{formatTimestampInBrasilia(new Date(resposta.created_at))}</time></header>
        <dl className="space-y-2">{Object.entries(resposta.respostas || {}).map(([campo, valor]) => <div key={campo} className="grid min-w-0 gap-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] sm:gap-4"><dt className="break-words text-sm text-muted-foreground">{campo}</dt><dd className="whitespace-pre-wrap break-words text-sm [overflow-wrap:anywhere]">{respostaTexto(valor)}</dd></div>)}</dl>
      </article>)}
    </div>}
    <nav aria-label="Páginas de respostas" className="flex items-center justify-end gap-3">
      <Button variant="outline" size="icon" aria-label="Página anterior de respostas" disabled={pagina === 0 || isFetching} onClick={() => setPagina(p => Math.max(0, p - 1))}><ChevronLeft className="h-4 w-4" /></Button>
      <span className="text-sm tabular-nums">Página {pagina + 1}</span>
      <Button variant="outline" size="icon" aria-label="Próxima página de respostas" disabled={data.length < RESPOSTAS_POR_PAGINA || isFetching || isError} onClick={() => setPagina(p => p + 1)}><ChevronRight className="h-4 w-4" /></Button>
    </nav>
  </section>;
}