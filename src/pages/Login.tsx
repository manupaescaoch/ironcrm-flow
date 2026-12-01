import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

import { useAuth } from '@/contexts/AuthContext';
import { assetUrl } from '@/lib/assetUrl';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, AlertCircle, Eye, EyeOff, Lock, Mail, ArrowRight, Info } from 'lucide-react';
import { z } from 'zod';
import crmLogo from '@/assets/evo-crm-logo-novo.png.asset.json';



const authSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(6, 'Senha deve ter no mínimo 6 caracteres'),
});


export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [createAccountNotice, setCreateAccountNotice] = useState(false);
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();

  const rawNext = searchParams.get('next');
  const nextPath = rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/dashboard';


  const handleLogin = async () => {
    setErrorMsg(null);
    const validation = authSchema.safeParse({ email, password });
    if (!validation.success) {
      setErrorMsg(validation.error.errors[0].message);
      return;
    }

    setLoading(true);
    const { error } = await signIn(email, password);
    setLoading(false);

    if (error) {
      const raw = error.message || '';
      let message = raw;
      if (raw.includes('Invalid login credentials')) {
        message = 'Email ou senha incorretos. Verifique se digitou a senha corretamente — evite usar o preenchimento automático do navegador, que pode estar com uma senha antiga salva.';
      } else if (raw.includes('Email not confirmed')) {
        message = 'Email ainda não confirmado. Verifique sua caixa de entrada.';
      } else if (raw.toLowerCase().includes('too many') || raw.toLowerCase().includes('rate')) {
        message = 'Muitas tentativas seguidas. Aguarde alguns minutos e tente novamente.';
      }
      setErrorMsg(message);
      setFailedAttempts((n) => n + 1);
      toast({
        title: 'Não foi possível entrar',
        description: message,
        variant: 'destructive',
      });
      return;
    }

    navigate(nextPath);
  };

  return (
    <main data-crm-login className="min-h-svh bg-background flex flex-col items-center justify-center px-4 py-8">
      <div data-login-card className="w-full max-w-[360px] overflow-hidden bg-card">
        <div data-login-banner className="flex items-center justify-center bg-[hsl(var(--sidebar-background))] px-6 py-8">
          <img
            src={assetUrl(crmLogo.url)}
            alt="EVO CLUB CRM"
            width={176}
            height={58}
            className="h-[58px] w-auto max-w-full object-contain"
          />
        </div>

        <div className="px-7 pb-8 pt-7">
          <h1 className="text-center text-2xl font-bold leading-tight">Acesse sua conta</h1>
          <p className="mt-1.5 text-center text-sm text-muted-foreground">
            Gestão e distribuição de atendimentos
          </p>

          <form
            noValidate
            className="mt-6"
            onSubmit={(e) => {
              e.preventDefault();
              handleLogin();
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-[13px] font-medium">E-mail</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input
                  id="email"
                  data-login-field
                  type="email"
                  placeholder="seu@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                  autoComplete="email"
                  className="h-12 bg-background pl-10 pr-3"
                />
              </div>
            </div>

            <div className="mt-4 space-y-1.5">
              <Label htmlFor="password" className="text-[13px] font-medium">Senha</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input
                  id="password"
                  data-login-field
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Sua senha"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  autoComplete="current-password"
                  className="h-12 bg-background pl-10 pr-12"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-1 top-1/2 h-9 w-9 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  title={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  aria-pressed={showPassword}
                  disabled={loading}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>

            {errorMsg && (
              <div className="mt-4">
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Erro ao entrar</AlertTitle>
                  <AlertDescription>
                    {errorMsg}
                    {failedAttempts >= 2 && (
                      <div className="mt-2">
                        Continua sem conseguir? <Link to={`/forgot-password${email ? `?email=${encodeURIComponent(email)}` : ''}`} className="underline font-medium">Redefina sua senha</Link>.
                      </div>
                    )}
                  </AlertDescription>
                </Alert>
              </div>
            )}

            <Button
              data-login-submit
              type="submit"
              className="relative mt-5 h-12 w-full text-[15px] font-semibold"
              disabled={loading}
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Entrar
              {!loading && (
                <ArrowRight className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2" aria-hidden="true" />
              )}
            </Button>

            <div className="mt-5 flex items-center justify-center gap-3 text-sm">
              <Link
                to={`/forgot-password${email ? `?email=${encodeURIComponent(email)}` : ''}`}
                className="font-medium text-primary hover:underline"
              >
                Esqueci minha senha
              </Link>
              <span aria-hidden="true" className="h-3.5 w-px bg-border" />
              <Button
                type="button"
                variant="link"
                className="h-auto p-0 text-sm font-medium text-primary"
                onClick={() => setCreateAccountNotice((v) => !v)}
                aria-expanded={createAccountNotice}
              >
                Criar conta
              </Button>
            </div>

            {createAccountNotice && (
              <p className="mt-3 flex items-start gap-2 rounded-md bg-muted px-3 py-2 text-[13px] text-muted-foreground">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Novos acessos são criados pela administração. Fale com seu gerente para receber o seu.
              </p>
            )}
          </form>
        </div>
      </div>

      <p data-login-tagline className="mt-6 text-center text-[11px] font-semibold uppercase text-muted-foreground">
        Organização gera resultados
      </p>
    </main>
  );
}
