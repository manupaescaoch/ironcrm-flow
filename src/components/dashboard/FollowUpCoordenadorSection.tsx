import { Link } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { FuCoordenadorItem } from '@/lib/fuCoordenadorLeitura';

export function FollowUpCoordenadorSection({ items, loading, error, onRefresh }: {
  items: FuCoordenadorItem[]; loading: boolean; error: boolean; onRefresh: () => void;
}) {
  return <section aria-label="Follow-ups do coordenador" className="space-y-3">
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-lg font-semibold">FU Coordenador</h2>
      <Button variant="ghost" size="icon" aria-label="Atualizar FU Coordenador" onClick={onRefresh} disabled={loading}>
        <RefreshCw className={loading ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
      </Button>
    </div>
    {loading ? <p role="status" className="text-sm text-muted-foreground">Carregando follow-ups…</p>
      : error ? <p role="alert" className="text-sm text-destructive">Não foi possível carregar os follow-ups desta unidade.</p>
      : items.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum follow-up aguardando contato.</p>
      : <ul className="divide-y divide-border border-y border-border">
        {items.map(item => <li key={item.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-1">
            <p className="text-sm font-medium break-words">{item.titulo}</p>
            <p className="text-xs text-muted-foreground break-words">{item.responsavel} · {item.prazo ? item.prazo.split('-').reverse().join('/') : 'Sem prazo'}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Badge variant="outline">{item.fu_tecnico_etapa}</Badge>
            <span className="text-xs text-muted-foreground">aguardando contato</span>
            {item.fu_tecnico_lead_id && <Button variant="outline" size="sm" asChild>
              <Link to={`/lead/${item.fu_tecnico_lead_id}`}>Histórico</Link>
            </Button>}
          </div>
        </li>)}
      </ul>}
  </section>;
}