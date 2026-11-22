import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';

/** Reserved callback. No exchange while the server candidate is not homologated. */
export default function EvoOsOAuthCallback() {
  useEffect(() => {
    // Remove authorization codes/state/errors before any navigation; never persist or log them.
    window.history.replaceState(window.history.state, '', window.location.pathname);
  }, []);
  return <main className="min-h-screen flex items-center justify-center bg-background p-6">
    <section className="w-full max-w-sm text-center space-y-4" aria-labelledby="oauth-status">
      <ShieldAlert className="mx-auto h-8 w-8 text-primary" aria-hidden="true" />
      <h1 id="oauth-status" className="text-xl font-semibold text-foreground">Autorização indisponível</h1>
      <p className="text-sm text-muted-foreground">A conexão com o EVO OS aguarda homologação. Nenhuma autorização foi armazenada.</p>
      <Button asChild variant="outline"><Link to="/login">Voltar ao CRM</Link></Button>
    </section>
  </main>;
}