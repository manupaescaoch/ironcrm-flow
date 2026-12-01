import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

type Linha = { tipo: string; nome: string; telefone_crm: string | null; telefone_evo: string | null };
const GRUPOS: { tipo: string; titulo: string }[] = [
  { tipo: 'evo_sem_crm', titulo: 'Ativos na EVO sem cadastro no CRM' },
  { tipo: 'crm_sem_evo', titulo: 'Matriculados no CRM sem correspondência na EVO' },
  { tipo: 'telefone_diferente', titulo: 'Mesmo nome com telefone diferente' },
];

/** Read-only comparison of the daily EVO mirror with CRM enrollments; visible only to management roles. */
export function ConferenciaEvoSection({ unidadeId }: { unidadeId: string }) {
  const [aberto, setAberto] = useState<string | null>(null);
  const { data, isLoading, error } = useQuery({
    queryKey: ['evo-conferencia', unidadeId],
    queryFn: async () => {
      const [{ data: linhas, error: e }, { data: ult }] = await Promise.all([
        supabase.rpc('evo_conferencia', { p_unidade: unidadeId }),
        supabase.from('evo_alunos_espelho').select('sincronizado_em').eq('unidade_id', unidadeId).order('sincronizado_em', { ascending: false }).limit(1).maybeSingle(),
      ]);
      if (e) throw e;
      return { linhas: (linhas ?? []) as Linha[], sincronizado: ult?.sincronizado_em ?? null };
    },
    retry: false,
  });
  if (error || (!isLoading && !data?.sincronizado)) return null;

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-foreground/80">Conferência EVO</h2>
        {data?.sincronizado && (
          <span className="text-xs text-muted-foreground">Atualizado em {new Date(data.sincronizado).toLocaleString('pt-BR')}</span>
        )}
      </div>
      {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : GRUPOS.map((g) => {
        const itens = data!.linhas.filter((l) => l.tipo === g.tipo);
        return (
          <div key={g.tipo} className="border-t pt-2">
            <Button variant="ghost" className="w-full justify-between px-1" onClick={() => setAberto(aberto === g.tipo ? null : g.tipo)}>
              <span>{g.titulo}</span>
              <span className="flex items-center gap-2 font-semibold">{itens.length}<ChevronDown className="h-4 w-4" /></span>
            </Button>
            {aberto === g.tipo && (
              <ul className="max-h-80 overflow-auto text-sm divide-y">
                {itens.map((l, i) => (
                  <li key={i} className="flex justify-between gap-2 py-1.5 px-1">
                    <span>{l.nome}</span>
                    <span className="text-muted-foreground text-xs text-right">
                      {l.telefone_crm && <>CRM: {l.telefone_crm}</>}{l.telefone_crm && l.telefone_evo && ' · '}{l.telefone_evo && <>EVO: {l.telefone_evo}</>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </Card>
  );
}
