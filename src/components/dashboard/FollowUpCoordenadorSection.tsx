import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { AlertTriangle, CalendarClock, Check, Eye, Loader2, MessageCircle, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { WhatsAppLink, normalizePhoneForWhatsApp } from '@/components/WhatsAppLink';
import { useUnidade } from '@/contexts/UnidadeContext';
import { cn } from '@/lib/utils';
import { fuDate, diffFuBusinessDays, fuDay } from '@/lib/fuBusinessDays';
import type { FuCoordenadorItem } from '@/lib/fuCoordenadorLeitura';

const proper = (s: string) => s.toLocaleLowerCase('pt-BR').replace(/(^|\s)\p{L}/gu, c => c.toLocaleUpperCase('pt-BR'));

function mensagem(etapa: string | null, nome: string, coord: string, unidade: string) {
  const primeiro = proper(nome.trim().split(/\s+/)[0] || 'Aluno');
  const local = proper(unidade.replace(/^(EVO|IRON)\s+/i, ''));
  return etapa === 'M+7'
    ? `Oi, ${primeiro}! Aqui é ${coord}, da EVO ${local}.\n\nQueria saber como foram seus primeiros treinos. O acompanhamento e os exercícios estão funcionando bem para você?\n\nSe houver algum movimento em que precise de mais orientação, pode me contar.`
    : `Oi, ${primeiro}! Aqui é ${coord}, da EVO ${local}.\n\nEstamos chegando ao seu primeiro mês de treinos. Como você está percebendo sua evolução e adaptação aos exercícios?\n\nSe estiver encontrando alguma dificuldade, pode me contar por aqui.`;
}

export function FollowUpCoordenadorSection({ items, loading, error, onRefresh }: {
  items: FuCoordenadorItem[]; loading: boolean; error: boolean; onRefresh: () => void;
}) {
  const navigate = useNavigate();
  const { unidadeAtual } = useUnidade();
  const [salvando, setSalvando] = useState<string | null>(null);
  const [selected, setSelected] = useState<FuCoordenadorItem | null>(null);
  const [newDate, setNewDate] = useState('');
  const rpc = supabase.rpc as unknown as (n: string, a: Record<string, unknown>) => Promise<{ data: { ok?: boolean; erro?: string } | null; error: unknown }>;
  const confirmar = async (item: FuCoordenadorItem, nome: string) => {
    setSalvando(item.id);
    const { data, error } = await rpc('fu_tecnico_confirmar_crm', { p_task: item.id });
    setSalvando(null);
    if (error || !data?.ok) { toast.error(data?.erro || `Não consegui confirmar ${nome}. Nada foi alterado.`); return; }
    toast.success(`Enviado: ${nome}`); onRefresh();
  };
  const reagendar = async () => {
    if (!selected || !newDate) return;
    setSalvando(selected.id);
    const { data, error } = await rpc('fu_tecnico_reagendar_crm', { p_task: selected.id, p_dia: newDate });
    setSalvando(null);
    if (error || !data?.ok) { toast.error(data?.erro || 'Não consegui reagendar. Nada foi alterado.'); return; }
    toast.success('Follow-up reagendado!'); setSelected(null); onRefresh();
  };
  const hoje = fuDay(fuDate(new Date()));
  const atrasoDe = (i: FuCoordenadorItem) => i.prazo ? diffFuBusinessDays(i.prazo.slice(0, 10), hoje) : 0;
  const sorted = [...items].sort((a, b) => atrasoDe(b) - atrasoDe(a));

  const renderItem = (item: FuCoordenadorItem) => {
    const nome = item.lead?.nome || item.titulo;
    const telefone = item.lead?.telefone || null;
    const atraso = atrasoDe(item);
    const timeInfo = atraso <= 0 ? { text: 'hoje', className: 'text-amber-700 bg-amber-100' } : { text: `${atraso}d atrasado`, className: 'text-red-700 bg-red-100' };
    const msg = mensagem(item.fu_tecnico_etapa, nome, item.responsavel ? proper(item.responsavel.split(/\s+/)[0]) : 'Coordenador', unidadeAtual?.nome || '');
    const data = item.prazo ? fuDate(item.prazo.slice(0, 10)).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' }) : null;
    return (
      <div key={item.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-lg border bg-background gap-3">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <Badge className={cn('shrink-0', item.fu_tecnico_etapa === 'M+7' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700')}>
            {item.fu_tecnico_etapa}
          </Badge>
          <div className="flex-1 min-w-0">
            <p className="font-semibold break-words">{nome}</p>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              {telefone && <WhatsAppLink phone={telefone} message={msg} showIcon className="text-green-600 hover:text-green-700" />}
              {data && <span className="flex items-center gap-1 text-xs text-muted-foreground"><CalendarClock className="w-3 h-3" />FU: {data}</span>}
              <Badge variant="outline" className={cn('text-xs', timeInfo.className)}>{timeInfo.text}</Badge>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Button variant="ghost" size="sm" onClick={() => confirmar(item, nome)} disabled={salvando === item.id} title="Marcar como enviado" aria-label={`Marcar FU de ${nome} como enviado`}>
            {salvando === item.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4 text-green-600" />}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => { const d = new Date(); d.setDate(d.getDate() + 1); setNewDate(d.toISOString().slice(0, 10)); setSelected(item); }} disabled={salvando === item.id} title="Reagendar" aria-label={`Reagendar FU de ${nome}`}>
            <CalendarClock className="w-4 h-4 text-blue-600" />
          </Button>
          {item.fu_tecnico_lead_id && (
            <Button variant="ghost" size="sm" onClick={() => navigate(`/lead/${item.fu_tecnico_lead_id}`)} title="Ver aluno" aria-label={`Ver ${nome}`}>
              <Eye className="w-4 h-4" />
            </Button>
          )}
          {telefone && (
            <Button variant="outline" size="sm" asChild>
              <a href={`https://wa.me/${normalizePhoneForWhatsApp(telefone)}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer" aria-label={`Enviar FU para ${nome} pelo WhatsApp`}>
                <MessageCircle className="w-4 h-4 mr-2" />WhatsApp
              </a>
            </Button>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
    <Dialog open={!!selected} onOpenChange={o => { if (!o) setSelected(null); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Reagendar follow-up</DialogTitle>
          <DialogDescription>Escolha a nova data para {selected?.lead?.nome || selected?.titulo}.</DialogDescription></DialogHeader>
        <Input type="date" value={newDate} onChange={e => setNewDate(e.target.value)} />
        <DialogFooter>
          <Button variant="outline" onClick={() => setSelected(null)}>Cancelar</Button>
          <Button onClick={reagendar} disabled={!newDate || !!salvando}>{salvando ? 'Salvando...' : 'Reagendar'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <Card aria-label="Follow-ups do coordenador" className="border-red-200 bg-red-50/30 dark:bg-red-950/10">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2"><AlertTriangle className="w-5 h-5 text-red-500" /><span>FU Coordenador</span></div>
          <Badge variant="destructive">{sorted.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground mb-3">Vencidos / Hoje</p>
        {error ? (
          <div role="alert" className="flex flex-wrap items-center gap-3 py-4">
            <p className="text-sm text-destructive">Não foi possível carregar os follow-ups desta unidade.</p>
            <Button variant="outline" size="sm" onClick={onRefresh} disabled={loading}><RefreshCw className="w-4 h-4 mr-2" />Tentar novamente</Button>
          </div>
        ) : loading ? (
          <div role="status" className="flex items-center gap-2 py-6 text-sm text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin" />Carregando follow-ups…</div>
        ) : sorted.length > 0 ? (
          <div className="max-h-[500px] overflow-y-auto"><div className="space-y-2">{sorted.map(renderItem)}</div></div>
        ) : (
          <div className="py-6 text-center text-muted-foreground"><Check className="w-8 h-8 mx-auto mb-2 text-green-500" /><p>Nenhum follow-up aguardando contato.</p></div>
        )}
      </CardContent>
    </Card>
    </>
  );
}
