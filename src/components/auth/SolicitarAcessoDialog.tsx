import { useState } from 'react';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, CheckCircle2 } from 'lucide-react';

const UNIDADES = ['SETÚBAL', 'BOA VIAGEM', 'MADALENA'] as const;
const schema = z.object({
  nome: z.string().trim().min(3, 'Informe seu nome completo').max(120),
  email: z.string().trim().email('E-mail inválido').max(200),
  telefone: z.string().trim().max(30),
  cargo: z.string().trim().max(60),
  unidade: z.enum(UNIDADES, { errorMap: () => ({ message: 'Escolha a unidade' }) }),
});

export function SolicitarAcessoDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [form, setForm] = useState({ nome: '', email: '', telefone: '', cargo: '', unidade: '' });
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    const p = schema.safeParse(form);
    if (!p.success) { setErro(p.error.issues[0].message); return; }
    setEnviando(true);
    const { data, error } = await supabase.functions.invoke('solicitar-acesso', { body: p.data });
    setEnviando(false);
    if (error || data?.error) { setErro('Não foi possível enviar agora. Tente novamente.'); return; }
    setEnviado(true);
  };

  const fechar = (v: boolean) => {
    onOpenChange(v);
    if (!v) { setEnviado(false); setErro(null); setForm({ nome: '', email: '', telefone: '', cargo: '', unidade: '' }); }
  };

  return (
    <Dialog open={open} onOpenChange={fechar}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Solicitar acesso</DialogTitle>
          <DialogDescription>Preencha seus dados. A administração analisa e libera seu acesso.</DialogDescription>
        </DialogHeader>
        {enviado ? (
          <div className="flex flex-col items-center gap-3 py-4 text-center">
            <CheckCircle2 className="h-10 w-10 text-primary" />
            <p className="text-sm">Solicitação enviada! Você recebe seu acesso assim que a administração aprovar.</p>
            <Button onClick={() => fechar(false)}>Fechar</Button>
          </div>
        ) : (
          <form onSubmit={enviar} className="space-y-3">
            <div className="space-y-1.5"><Label htmlFor="sa-nome">Nome completo</Label>
              <Input id="sa-nome" value={form.nome} onChange={(e) => set('nome', e.target.value.toUpperCase())} /></div>
            <div className="space-y-1.5"><Label htmlFor="sa-email">E-mail</Label>
              <Input id="sa-email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} /></div>
            <div className="space-y-1.5"><Label htmlFor="sa-tel">Telefone</Label>
              <Input id="sa-tel" type="tel" value={form.telefone} onChange={(e) => set('telefone', e.target.value)} /></div>
            <div className="space-y-1.5"><Label htmlFor="sa-cargo">Cargo</Label>
              <Input id="sa-cargo" value={form.cargo} onChange={(e) => set('cargo', e.target.value.toUpperCase())} /></div>
            <div className="space-y-1.5"><Label>Unidade</Label>
              <Select value={form.unidade} onValueChange={(v) => set('unidade', v)}>
                <SelectTrigger aria-label="Unidade"><SelectValue placeholder="Escolha a unidade" /></SelectTrigger>
                <SelectContent>{UNIDADES.map((u) => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
              </Select></div>
            {erro && <p className="text-sm text-destructive">{erro}</p>}
            <Button type="submit" className="w-full" disabled={enviando}>
              {enviando && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Enviar solicitação
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
