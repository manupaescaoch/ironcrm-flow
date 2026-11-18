import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { CalendarClock, Check, Copy, Eye, Loader2, MoreVertical, Pencil, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { addDaysToDateOnly } from '@/lib/brasilia';
import { dadosPagamento, textoParaCopiar } from '@/lib/contasPagarCopiar';
import {
  ContaPagar,
  ContaStatusView,
  formatCurrency,
  formatDateBR,
  labelStatus,
  statusBadgeClass,
} from './constants';

interface Props {
  contas: ContaPagar[];
  isLoading: boolean;
  statusDe: (conta: ContaPagar) => ContaStatusView;
  hoje: string;
  canManage: boolean;
  onVer: (conta: ContaPagar) => void;
  onEditar: (conta: ContaPagar) => void;
  onDarBaixa: (conta: ContaPagar) => void;
  onReagendar: (conta: ContaPagar) => void;
  onExcluir: (conta: ContaPagar) => void;
}

function rowHighlightClass(conta: ContaPagar, hoje: string): string {
  if (conta.status === 'paga') return 'row-paid';
  const amanha = addDaysToDateOnly(hoje, 1);
  if (conta.data_vencimento === amanha) return 'row-due-tomorrow';
  if (conta.data_vencimento < hoje) return 'row-overdue';
  return '';
}

export function ContasTable({
  contas,
  isLoading,
  statusDe,
  hoje,
  canManage,
  onVer,
  onEditar,
  onDarBaixa,
  onReagendar,
  onExcluir,
}: Props) {
  const { toast } = useToast();

  const copiarPagamento = async (conta: ContaPagar) => {
    const dado = dadosPagamento(conta).find((d) => d.tipo !== 'link_pagamento') ?? dadosPagamento(conta)[0];
    if (!dado) {
      toast({ title: 'Esta conta não possui dados de pagamento.', variant: 'destructive' });
      return;
    }
    try {
      await navigator.clipboard.writeText(textoParaCopiar(dado.tipo, dado.valor));
      toast({ title: `${dado.label} copiado.` });
    } catch {
      toast({ title: 'Não foi possível copiar', variant: 'destructive' });
    }
  };

  const AcoesMenu = ({ conta }: { conta: ContaPagar }) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="icon" variant="ghost" title="Ações" onClick={(e) => e.stopPropagation()}>
          <MoreVertical className="w-4 h-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        {canManage && conta.status === 'pendente' && (
          <DropdownMenuItem onClick={() => onDarBaixa(conta)}>
            <Check className="w-4 h-4 mr-2" /> Marcar como Pago
          </DropdownMenuItem>
        )}
        {canManage && (
          <DropdownMenuItem onClick={() => onEditar(conta)}>
            <Pencil className="w-4 h-4 mr-2" /> Editar
          </DropdownMenuItem>
        )}
        {canManage && (
          <DropdownMenuItem onClick={() => onReagendar(conta)}>
            <CalendarClock className="w-4 h-4 mr-2" /> Reagendar
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => onVer(conta)}>
          <Eye className="w-4 h-4 mr-2" /> Ver detalhes
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => copiarPagamento(conta)}>
          <Copy className="w-4 h-4 mr-2" /> Copiar dados de pagamento
        </DropdownMenuItem>
        {canManage && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => onExcluir(conta)}>
              <Trash2 className="w-4 h-4 mr-2" /> Excluir
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  if (isLoading) {
    return (
      <Card className="p-10 flex items-center justify-center">
        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
      </Card>
    );
  }

  if (contas.length === 0) {
    return (
      <Card className="p-10 text-center text-sm text-muted-foreground">
        Nenhuma conta encontrada para os filtros selecionados.
      </Card>
    );
  }

  return (
    <>
      {/* Desktop */}
      <Card className="hidden md:block overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Descrição</TableHead>
                <TableHead>Vencimento</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {contas.map((conta) => {
                const status = statusDe(conta);
                return (
                  <TableRow
                    key={conta.id}
                    className={cn('cursor-pointer', rowHighlightClass(conta, hoje))}
                    onClick={() => onVer(conta)}
                  >
                    <TableCell className="font-medium max-w-[320px] truncate">{conta.descricao}</TableCell>
                    <TableCell>{formatDateBR(conta.data_vencimento)}</TableCell>
                    <TableCell className="text-right font-semibold">{formatCurrency(Number(conta.valor))}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn('text-xs', statusBadgeClass(status))}>
                        {labelStatus(status)}
                      </Badge>
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end">
                        <AcoesMenu conta={conta} />
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Mobile */}
      <div className="md:hidden space-y-2">
        {contas.map((conta) => {
          const status = statusDe(conta);
          return (
            <Card
              key={conta.id}
              className={cn('p-3 space-y-2', rowHighlightClass(conta, hoje))}
              onClick={() => onVer(conta)}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium truncate">{conta.descricao}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Badge variant="outline" className={cn('text-xs', statusBadgeClass(status))}>
                    {labelStatus(status)}
                  </Badge>
                  <div onClick={(e) => e.stopPropagation()}>
                    <AcoesMenu conta={conta} />
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold">{formatCurrency(Number(conta.valor))}</span>
                <span className="text-muted-foreground">venc. {formatDateBR(conta.data_vencimento)}</span>
              </div>
            </Card>
          );
        })}
      </div>
    </>
  );
}
