import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Loader2, RefreshCw } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { sairDesteAparelho } from '@/lib/segurancaTermo';

/** Tela de espera/falha enquanto o papel do usuário não foi confirmado pelo servidor. */
export function FalhaPapel() {
  const { papelStatus, paginasStatus, tentarPapelNovamente } = useAuth();
  const navigate = useNavigate();
  const [saindo, setSaindo] = useState(false);

  if (papelStatus === 'carregando' || paginasStatus === 'carregando') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3" role="status">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        <p className="text-sm text-muted-foreground">Validando suas permissões…</p>
      </div>
    );
  }

  const expirada = papelStatus === 'sessao_expirada';
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-lg border bg-card p-6 text-center space-y-4" role="alert">
        <AlertTriangle className="w-8 h-8 mx-auto text-destructive" />
        <h1 className="text-lg font-semibold">
          {expirada ? 'Sua sessão expirou' : 'Não foi possível confirmar suas permissões'}
        </h1>
        <p className="text-sm text-muted-foreground">
          {expirada
            ? 'Entre novamente para continuar.'
            : 'A conexão com o servidor falhou. Nada foi alterado no seu acesso. Tente novamente em instantes.'}
        </p>
        {expirada ? (
          <Button
            className="w-full"
            disabled={saindo}
            onClick={async () => { setSaindo(true); await sairDesteAparelho('local'); navigate('/login', { replace: true }); }}
          >
            Entrar novamente
          </Button>
        ) : (
          <Button className="w-full" onClick={tentarPapelNovamente}>
            <RefreshCw className="w-4 h-4 mr-2" /> Tentar novamente
          </Button>
        )}
      </div>
    </div>
  );
}
