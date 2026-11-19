import { memo, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Check, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { criarLimitador, type EstadoAtualizacao } from '@/lib/cacheConsultas';

interface Props {
  estado: EstadoAtualizacao;
  onAtualizar: () => Promise<void>;
  className?: string;
}

function horario(ms: number) {
  return new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function quandoFoi(ms: number, agora: number) {
  const s = Math.floor((agora - ms) / 1000);
  if (s < 10) return 'agora';
  if (s < 60) return `há ${s}s`;
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  return `às ${horario(ms)}`;
}

/** Mostra de quando são os números, se estão sendo atualizados, e permite reler sem travar a tela. */
export const StatusAtualizacao = memo(function StatusAtualizacao({ estado, onAtualizar, className }: Props) {
  const [agora, setAgora] = useState(() => Date.now());
  const limitador = useRef(criarLimitador()).current;

  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 10_000);
    return () => clearInterval(t);
  }, []);

  const ocupado = estado.fase === 'carregando' || estado.fase === 'atualizando';

  const atualizar = () => {
    const r = limitador.tentar();
    if ('esperaMs' in r) {
      toast.info(`Acabou de atualizar. Tente de novo em ${Math.ceil(r.esperaMs / 1000)}s.`);
      return;
    }
    void onAtualizar();
  };

  let texto: string;
  let icone = <Check className="h-3 w-3 text-primary" />;
  if (estado.fase === 'carregando') {
    texto = 'Carregando…';
    icone = <RefreshCw className="h-3 w-3 animate-spin" />;
  } else if (estado.fase === 'atualizando') {
    texto = `Números de ${horario(estado.dadosDe)} · atualizando…`;
    icone = <RefreshCw className="h-3 w-3 animate-spin" />;
  } else if (estado.fase === 'atualizado') {
    texto = `Atualizado ${quandoFoi(estado.dadosDe, agora)}`;
  } else {
    texto = estado.dadosDe
      ? `Falha ao atualizar · mostrando números de ${horario(estado.dadosDe)}`
      : 'Falha ao carregar';
    icone = <AlertTriangle className="h-3 w-3 text-destructive" />;
  }

  return (
    <div className={cn('flex items-center gap-1.5 text-xs text-muted-foreground', className)} aria-live="polite">
      {icone}
      <span>{texto}</span>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-6 px-2 text-xs"
        onClick={atualizar}
        disabled={ocupado}
        aria-label="Atualizar agora"
      >
        Atualizar agora
      </Button>
    </div>
  );
});
