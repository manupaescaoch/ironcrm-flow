import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import logo from '@/assets/evo-crm-logo-novo.png.asset.json';
import { assetUrl } from '@/lib/assetUrl';

export default function DesignSystemTeste() {
  return (
    <main className="crm2-test-page mx-auto w-full max-w-4xl px-5 py-10 space-y-5">
      <div className="flex items-center gap-3">
        <div className="h-12 w-36 bg-sidebar flex items-center justify-center px-2">
          <img src={assetUrl(logo.url)} alt="EVO CLUB CRM" className="h-full w-full object-contain" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">EVO CLUB CRM 2.0</h1>
        </div>
      </div>
      <div className="border-t border-border pt-5">
        {import.meta.env.DEV && <Button asChild variant="outline" className="mb-3">
          <Link to="/design-system-teste/gestao-operacional">Gestão Operacional · Teste <ArrowRight className="h-4 w-4" /></Link>
        </Button>}
        {import.meta.env.DEV && <Button asChild variant="outline" className="mb-3 ml-2">
          <Link to="/design-system-teste/acompanhamento-alunos">Acompanhamento de Alunos · Teste <ArrowRight className="h-4 w-4" /></Link>
        </Button>}
        <Button asChild variant="link" className="px-0">
          <Link to="/dashboard">Abrir CRM <ArrowRight className="h-4 w-4" /></Link>
        </Button>
      </div>
    </main>
  );
}