import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';

/** Sends only a one-time code/state to CRM; all OS tokens and verification stay server-side. */
export default function EvoOsOAuthCallback() {
  const executado = useRef(false);
  const [estado, setEstado] = useState('indisponivel');
  useEffect(() => {
    if (executado.current) return;
    executado.current = true;
    const query = new URLSearchParams(window.location.search);
    window.history.replaceState(window.history.state, '', window.location.pathname);
    const state = query.get('state'), code = query.get('code'), error = query.get('error');
    if (!state || (!code && !error) || window.location.origin !== 'https://ironclub-app.com') return;
    if (query.getAll('state').length !== 1 || query.getAll('code').length > 1 || query.getAll('error').length > 1 || (code && error)) { setEstado('invalido'); return; }
    setEstado('processando');
    void (async () => {
      try {
        const { data: session } = await supabase.auth.getSession();
        if (!session.session) { setEstado('sessao_expirada'); return; }
        const { data, error: falha } = await supabase.functions.invoke('acompanhamento-oauth', {
          body: { acao: 'retorno', state, ...(code ? { code } : { error }) },
        });
        setEstado(falha ? 'indisponivel' : data?.estado === 'autorizado' ? 'autorizado' : data?.estado === 'recusado' ? 'recusado' : 'indisponivel');
      } catch { setEstado('indisponivel'); }
    })();
  }, []);
  const textos: Record<string, [string, string]> = {
    indisponivel: ['Autorização indisponível', 'A conexão com o EVO OS aguarda homologação. Nenhuma leitura foi ativada.'],
    processando: ['Verificando autorização', 'Aguarde a confirmação do EVO OS.'],
    autorizado: ['Autorização recebida', 'A autorização foi protegida no servidor. A leitura de alunos continua desligada.'],
    recusado: ['Autorização negada', 'Nenhum acesso ao EVO OS foi concedido.'],
    sessao_expirada: ['Sessão expirada', 'Entre novamente no CRM e reinicie a autorização.'],
    invalido: ['Retorno inválido', 'Reinicie a autorização no CRM.'],
  };
  const [titulo, mensagem] = textos[estado] ?? textos.indisponivel;
  return <main className="min-h-screen flex items-center justify-center bg-background p-6">
    <section className="w-full max-w-sm text-center space-y-4" aria-labelledby="oauth-status">
      <ShieldAlert className="mx-auto h-8 w-8 text-primary" aria-hidden="true" />
      <h1 id="oauth-status" className="text-xl font-semibold text-foreground" aria-live="polite">{titulo}</h1>
      <p className="text-sm text-muted-foreground">{mensagem}</p>
      <Button asChild variant="outline"><Link to="/login">Voltar ao CRM</Link></Button>
    </section>
  </main>;
}