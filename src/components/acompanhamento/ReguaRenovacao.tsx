import { ETAPAS_RENOVACAO, UNIDADES_RENOVACAO } from '../../../supabase/functions/_shared/fuRenovacao';
import { Badge } from '@/components/ui/badge';

const grupos = { comercial: 'COMERCIAL', coordenadores: 'COORDENADORES', gerencia: 'GERÊNCIA' };

/** Configuration only. Existing OS rows cannot attest contract lifecycle or renewal absence. */
export function ReguaRenovacao({ unidadeId }: { unidadeId: string }) {
  if (!(UNIDADES_RENOVACAO as readonly string[]).includes(unidadeId)) return null;
  return <section aria-label="Régua de renovação" className="space-y-2 border-y border-border py-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-sm font-semibold text-foreground">FU Renovação</h2>
      <Badge variant="secondary">Disparos reais desligados</Badge>
    </div>
    <div className="grid grid-cols-1 items-start gap-2 sm:grid-cols-2 xl:grid-cols-3">
      {ETAPAS_RENOVACAO.map(e => <details key={e.id} className="min-w-0 border border-border bg-card">
        <summary className="cursor-pointer space-y-1 px-3 py-2 text-sm">
          <span className="inline-flex flex-wrap items-center gap-2 font-semibold">FU Renovação {e.id}<Badge variant="outline">{e.id === 'D+1' ? 'Bloqueado · aguardando comprovação' : 'Pausado'}</Badge></span>
          <span className="block text-xs text-muted-foreground">{e.responsavel} · {grupos[e.grupo]}</span>
        </summary>
        <div className="space-y-2 border-t border-border px-3 py-3">
          <p className="text-xs font-medium text-muted-foreground">Mensagem proposta</p>
          <p className="whitespace-pre-line break-words text-sm text-foreground">{e.mensagem}</p>
        </div>
      </details>)}
    </div>
  </section>;
}