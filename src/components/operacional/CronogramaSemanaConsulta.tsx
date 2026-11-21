import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { diasDoPeriodo } from '@/lib/gestaoOperacionalTeste';
import { formatDateLocal, formatDateOnly } from '@/lib/brasilia';
import type { ItemOperacional } from '@/lib/gestaoOperacionalTeste';
import { StatusConsulta } from './OperacionalItensConsulta';

export function CronogramaSemanaConsulta({ itens, inicio, fim, onSelect }: {
  itens: ItemOperacional[]; inicio: string; fim: string; onSelect: (item: ItemOperacional) => void;
}) {
  const [offset, setOffset] = useState(0);
  useEffect(() => setOffset(0), [inicio, fim]);
  const dias = diasDoPeriodo(inicio, fim);
  const semana = dias.slice(offset, offset + 7);
  return <section className="space-y-4">
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-sm font-semibold">Programação semanal <span className="font-normal text-muted-foreground">· {formatDateOnly(formatDateLocal(semana[0] || new Date()))}</span></h2>
      <div className="flex gap-1"><Button variant="outline" size="icon" aria-label="Semana anterior" disabled={offset === 0} onClick={() => setOffset(n => Math.max(0, n - 7))}><ChevronLeft className="h-4 w-4" /></Button><Button variant="outline" size="icon" aria-label="Próxima semana" disabled={offset + 7 >= dias.length} onClick={() => setOffset(n => n + 7)}><ChevronRight className="h-4 w-4" /></Button></div>
    </div>
    <div className="max-w-full overflow-x-auto pb-2">
      <div className="grid min-w-[1120px] grid-cols-7 divide-x divide-border border border-border">
        {semana.map(d => {
          const key = formatDateLocal(d);
          const eventos = itens.filter(i => i.origem === 'atividade' && i.dia === key).sort((a, b) => (a.horario || '99:99').localeCompare(b.horario || '99:99'));
          return <div key={key} className="min-w-0">
            <div className="border-b border-border bg-muted/40 px-3 py-2"><p className="text-xs font-semibold uppercase">{d.toLocaleDateString('pt-BR', { weekday: 'short' })}</p><p className="text-xs text-muted-foreground">{formatDateOnly(key)}</p></div>
            <div className="min-h-[260px] space-y-2 p-2">{eventos.length ? eventos.map(i => <Button key={i.chave} variant="outline" className="h-auto w-full justify-start whitespace-normal p-2 text-left" onClick={() => onSelect(i)}>
              <span className="flex min-w-0 flex-col gap-2"><span className="flex items-center gap-1 text-xs text-muted-foreground"><Clock className="h-3 w-3 shrink-0" />{i.horario?.slice(0, 5) || 'Sem horário'}{i.turno ? ` · ${i.turno}` : ''}</span><span className="break-words text-xs font-semibold">{i.titulo}</span><span className="break-words text-xs text-muted-foreground">{i.responsavel || 'Sem responsável'}</span><span className="flex flex-wrap gap-1"><Badge variant="secondary" className="max-w-full whitespace-normal break-words">{i.setor || 'Sem setor'}</Badge><StatusConsulta status={i.status} /></span></span>
            </Button>) : <p className="py-6 text-center text-xs text-muted-foreground">Sem atividades</p>}</div>
          </div>;
        })}
      </div>
    </div>
  </section>;
}