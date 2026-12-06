import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, ChevronsUpDown } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { filtrarCategorias, TIPO_LABEL, type CategoriaOficial } from '@/lib/evoCategorias';
import { cn } from '@/lib/utils';

export function useCategoriasOficiais(unidadeId: string | null) {
  return useQuery({
    queryKey: ['evo-os-categorias', unidadeId],
    enabled: !!unidadeId,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      // A política só devolve linhas quando o catálogo da unidade está utilizável (não bloqueado).
      const { data, error } = await supabase
        .from('evo_os_categorias_cache')
        .select('categoria_id,nome,tipo,grupo_dre,natureza,palavras_chave,aliases')
        .eq('unidade_id', unidadeId!)
        .eq('tipo', 'expense')
        .order('nome');
      if (error) throw error;
      return (data ?? []) as CategoriaOficial[];
    },
  });
}

interface Props {
  unidadeId: string | null;
  value: string;
  onChange: (id: string) => void;
  legado?: string;
  error?: string;
}

export function CategoriaOficialSelect({ unidadeId, value, onChange, legado, error }: Props) {
  const [aberto, setAberto] = useState(false);
  const [termo, setTermo] = useState('');
  const { data = [], isLoading, isError } = useCategoriasOficiais(unidadeId);
  const lista = useMemo(() => filtrarCategorias(data, termo), [data, termo]);
  const sel = data.find((c) => c.categoria_id === value);

  if (isLoading) return <p className="text-xs text-muted-foreground">Carregando categorias oficiais…</p>;
  if (isError || data.length === 0) {
    return (
      <div className="text-xs text-muted-foreground">
        <Label>Categoria</Label>
        <p className="mt-1">Catálogo oficial do EVO OS indisponível para esta unidade{legado ? ` — categoria atual: ${legado}` : ''}.</p>
      </div>
    );
  }

  return (
    <div>
      <Label>Categoria oficial *</Label>
      <Popover open={aberto} onOpenChange={setAberto}>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" role="combobox" aria-label="Categoria oficial"
            className={cn('mt-1 w-full justify-between font-normal', error && 'border-destructive')}>
            <span className="truncate">{sel ? sel.nome : legado ? `Atual: ${legado} (selecione a oficial)` : 'Selecione a categoria'}</span>
            <ChevronsUpDown className="h-4 w-4 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="p-0 w-[--radix-popover-trigger-width]" align="start">
          <Command shouldFilter={false}>
            <CommandInput placeholder="Pesquisar nome ou palavra-chave" value={termo} onValueChange={setTermo} />
            <CommandList>
              <CommandEmpty>Nenhuma categoria encontrada.</CommandEmpty>
              {lista.map((c) => (
                <CommandItem key={c.categoria_id} value={c.categoria_id} onSelect={() => { onChange(c.categoria_id); setAberto(false); }}>
                  <Check className={cn('mr-2 h-4 w-4', value === c.categoria_id ? 'opacity-100' : 'opacity-0')} />
                  <div className="min-w-0">
                    <div className="truncate">{c.nome}</div>
                    <div className="text-xs text-muted-foreground">
                      {c.grupo_dre ?? 'Sem grupo DRE'} · {TIPO_LABEL[c.tipo]} · Natureza: {c.natureza ?? 'não informada'}
                    </div>
                  </div>
                </CommandItem>
              ))}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {sel && <p className="text-xs text-muted-foreground mt-1">{sel.grupo_dre ?? 'Sem grupo DRE'} · {TIPO_LABEL[sel.tipo]} · Natureza: {sel.natureza ?? 'não informada'}</p>}
      {error && <p className="text-xs text-destructive mt-1">{error}</p>}
    </div>
  );
}
