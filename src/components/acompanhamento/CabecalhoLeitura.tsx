import { Database } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export type EstadoCabecalho = { carregando: boolean; status: 'ok' | 'parcial' | 'indisponivel'; atualizadoEm: string | null };

const ROTULO = { ok: 'Leitura disponível', parcial: 'Dados parciais', indisponivel: 'Leitura indisponível' } as const;

/** Compact source/status line shared by all tabs; status stays discreet. */
export function StatusLeitura({ estado }: { estado: EstadoCabecalho | null }) {
  const status = estado?.status ?? 'indisponivel';
  return <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground" role="status" aria-live="polite">
    <span className="flex items-center gap-1.5"><Database className="h-3.5 w-3.5" aria-hidden="true" />Dados atualizados</span>
    <span className="flex items-center gap-1.5"><span aria-hidden="true" className={cn('h-2 w-2', estado?.carregando ? 'bg-muted-foreground' : status === 'ok' ? 'bg-primary' : status === 'parcial' ? 'bg-warning' : 'bg-destructive')} />{estado?.carregando ? 'Consultando…' : ROTULO[status]}</span>
    <span>Última atualização: {estado?.atualizadoEm ? new Date(estado.atualizadoEm).toLocaleString('pt-BR') : 'indisponível'}</span>
    <Badge variant="outline" className="text-[10px]">Somente leitura</Badge>
  </div>;
}
