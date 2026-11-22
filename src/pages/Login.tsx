import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

import { useAuth } from '@/contexts/AuthContext';
import { assetUrl } from '@/lib/assetUrl';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { z } from 'zod';
import evoLogo from '@/assets/evo-login-logo.png.asset.json';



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
    <main className="min-h-svh bg-background flex items-center justify-center px-4 py-8 sm:px-6">
      <Card className="w-full max-w-xl px-6 py-10 sm:px-12 sm:py-12">
        <CardHeader className="p-0 text-center space-y-[24px]">
          <img
            src={assetUrl(evoLogo.url)}
            alt="EVO Club CRM"
            width={222}
            height={50}
            className="mx-auto h-auto w-[222px] max-w-full object-contain"
          />
          <h1 className="text-2xl leading-tight font-bold sm:text-[32px] sm:leading-9">
            Gestão inteligente para transformar oportunidades em novos alunos.
          </h1>
          <div aria-hidden="true" className="mx-auto h-1 w-14 bg-primary" />
        </CardHeader>
        <CardContent className="p-0 pt-7 space-y-5">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="seu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
              autoComplete="email"
              className="h-12 bg-background px-4"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Senha</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
                autoComplete="current-password"
                className="h-12 bg-background pl-4 pr-12"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-1 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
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
          )}

          <Button 
            className="w-full h-12 text-lg font-semibold" 
            onClick={handleLogin}
            disabled={loading}
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Entrar
          </Button>
          <div className="text-center">
            <Link to={`/forgot-password${email ? `?email=${encodeURIComponent(email)}` : ''}`} className="text-sm text-muted-foreground hover:text-foreground">
              Esqueci minha senha
            </Link>
          </div>

        </CardContent>
      </Card>
    </main>
  );
}
