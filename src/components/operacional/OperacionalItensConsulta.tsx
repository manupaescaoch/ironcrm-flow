import { Eye, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableHeader, TableHead, TableRow, TableBody, TableCell } from '@/components/ui/table';
import { formatDateOnly } from '@/lib/brasilia';
import type { ItemOperacional } from '@/lib/gestaoOperacionalTeste';

export const ORIGEM_LABEL = { tarefa: 'Tarefa', atividade: 'Atividade', rotina: 'Rotina', pendencia: 'Pendência' };
const STATUS_LABEL: Record<string, string> = { a_fazer: 'A fazer', pendente: 'Pendente', em_andamento: 'Em andamento', aguardando: 'Aguardando', concluida: 'Concluída', atrasada: 'Atrasada', cancelada: 'Cancelada', a_verificar: 'A verificar', aberta: 'Aberta', resolvida: 'Resolvida', fora_do_periodo: 'Fora do período' };
export function StatusConsulta({ status }: { status: string }) {
  return <Badge variant={status === 'atrasada' ? 'destructive' : 'outline'} className="whitespace-nowrap">{STATUS_LABEL[status] || status}</Badge>;
}
export function OperacionalItensConsulta({ itens, nomesUnidades, onSelect }: {
  itens: ItemOperacional[]; nomesUnidades: Map<string, string>; onSelect: (item: ItemOperacional) => void;
}) {
  if (!itens.length) return <div className="border-y border-border py-12 text-center text-sm text-muted-foreground">Nenhum registro neste recorte.</div>;
  return <>
    <div className="md:hidden divide-y divide-border">
      {itens.map(i => <Button key={i.chave} variant="ghost" className="h-auto w-full justify-start whitespace-normal px-0 py-4 text-left" onClick={() => onSelect(i)}>
        <span className="flex min-w-0 flex-1 flex-col gap-2">
          <span className="flex flex-wrap items-center gap-2"><Badge variant="secondary">{ORIGEM_LABEL[i.origem]}</Badge><StatusConsulta status={i.status} /></span>
          <span className="break-words font-medium">{i.titulo}</span>
          <span className="break-words text-xs text-muted-foreground">{i.responsavel || 'Sem responsável'} · {nomesUnidades.get(i.unidade_id) || '—'}</span>
          <span className="text-xs text-muted-foreground">{formatDateOnly(i.dia)} {i.horario?.slice(0, 5)} · {i.setor || 'Sem setor'}</span>
        </span><Eye className="ml-3 h-4 w-4 shrink-0" />
      </Button>)}
    </div>
    <div className="hidden max-w-full overflow-x-auto border-y border-border md:block">
      <Table className="min-w-[800px]">
        <TableHeader><TableRow><TableHead>Registro</TableHead><TableHead>Responsável / setor</TableHead><TableHead>Unidade</TableHead><TableHead>Data / hora</TableHead><TableHead>Situação</TableHead><TableHead><span className="sr-only">Consultar</span></TableHead></TableRow></TableHeader>
        <TableBody>{itens.map(i => <TableRow key={i.chave}>
          <TableCell className="max-w-[320px]"><span className="block text-xs text-muted-foreground">{ORIGEM_LABEL[i.origem]}</span><span className="break-words font-medium">{i.titulo}</span></TableCell>
          <TableCell className="max-w-[220px]"><span className="block break-words">{i.responsavel || 'Sem responsável'}</span><span className="text-xs text-muted-foreground">{i.setor || 'Sem setor'}{i.turno ? ` · ${i.turno}` : ''}</span></TableCell>
          <TableCell>{nomesUnidades.get(i.unidade_id) || '—'}</TableCell>
          <TableCell className="whitespace-nowrap">{formatDateOnly(i.dia)}<span className="block text-xs text-muted-foreground">{i.horario?.slice(0, 5) || 'Sem horário'}</span></TableCell>
          <TableCell><StatusConsulta status={i.status} />{!i.programacaoVerificada && <AlertTriangle className="mt-1 h-4 w-4 text-muted-foreground" aria-label="Programação não confirmada" />}</TableCell>
          <TableCell><Button variant="ghost" size="icon" aria-label={`Consultar ${i.titulo}`} onClick={() => onSelect(i)}><Eye className="h-4 w-4" /></Button></TableCell>
        </TableRow>)}</TableBody>
      </Table>
    </div>
  </>;
}