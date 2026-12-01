import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { UserPlus, X } from 'lucide-react';

export interface SolicitacaoAcesso {
  id: string; nome: string; email: string; telefone: string | null; cargo: string | null; unidade_id: string | null; created_at: string;
}

export function SolicitacoesAcessoCard({ refreshKey, onAceitar, unidadeNome }: {
  refreshKey: number; onAceitar: (s: SolicitacaoAcesso) => void; unidadeNome: (id: string | null) => string;
}) {
  const [itens, setItens] = useState<SolicitacaoAcesso[]>([]);
  const { toast } = useToast();
  const carregar = async () => {
    const { data } = await supabase.from('solicitacoes_acesso')
      .select('id, nome, email, telefone, cargo, unidade_id, created_at')
      .eq('status', 'pendente').order('created_at');
    setItens(data ?? []);
  };
  useEffect(() => { carregar(); }, [refreshKey]);

  const recusar = async (s: SolicitacaoAcesso) => {
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from('solicitacoes_acesso')
      .update({ status: 'recusada', decidido_por: u.user?.id, decidido_em: new Date().toISOString() }).eq('id', s.id);
    if (error) toast({ title: 'Não foi possível recusar', variant: 'destructive' });
    else { toast({ title: 'Solicitação recusada' }); carregar(); }
  };

  if (itens.length === 0) return null;
  return (
    <Card className="mb-6">
      <CardHeader><CardTitle className="text-lg">Solicitações de acesso ({itens.length})</CardTitle></CardHeader>
      <CardContent className="space-y-2">
        {itens.map((s) => (
          <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 border p-3">
            <div className="text-sm">
              <p className="font-semibold">{s.nome}</p>
              <p className="text-muted-foreground">{s.email}{s.telefone ? ` · ${s.telefone}` : ''} · {unidadeNome(s.unidade_id)}{s.cargo ? ` · ${s.cargo}` : ''}</p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => onAceitar(s)}><UserPlus className="mr-1 h-4 w-4" />Aceitar</Button>
              <Button size="sm" variant="outline" onClick={() => recusar(s)}><X className="mr-1 h-4 w-4" />Recusar</Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
