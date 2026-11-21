import { createContext, useContext, useLayoutEffect, useState, useCallback, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { enderecoVisual, resolverVisual, VISUAL_SESSION_KEY, type VisualCRM } from '@/lib/visualTeste';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';

const VisualTesteContext = createContext<{ visual: VisualCRM; escolher: (v: VisualCRM) => void }>({
  visual: 'original', escolher: () => undefined,
});

function lerSessao() {
  try { return sessionStorage.getItem(VISUAL_SESSION_KEY); } catch { return null; }
}

export function VisualTesteProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [visual, setVisual] = useState<VisualCRM>(() => resolverVisual(location.search, lerSessao()));

  useLayoutEffect(() => {
    const solicitado = new URLSearchParams(location.search).get('visual');
    if (solicitado === 'crm2' || solicitado === 'original') setVisual(solicitado);
  }, [location.search]);

  useLayoutEffect(() => {
    if (visual === 'crm2') document.documentElement.dataset.visual = 'crm2';
    else delete document.documentElement.dataset.visual;
    try {
      if (visual === 'crm2') sessionStorage.setItem(VISUAL_SESSION_KEY, 'crm2');
      else sessionStorage.removeItem(VISUAL_SESSION_KEY);
    } catch { /* Session storage disabled: in-memory navigation still works. */ }
    return () => { delete document.documentElement.dataset.visual; };
  }, [visual]);

  const escolher = useCallback((v: VisualCRM) => {
    setVisual(v);
    navigate(enderecoVisual(location.pathname, location.search, location.hash, v), { replace: true });
  }, [location.pathname, location.search, location.hash, navigate]);

  return (
    <VisualTesteContext.Provider value={{ visual, escolher }}>
      {visual === 'crm2' && (
        <div className="crm2-toolbar flex items-center justify-between gap-3 border-b border-border bg-card px-4 py-2">
          <span className="text-xs font-semibold text-foreground">EVO CLUB CRM 2.0 <span className="text-muted-foreground">· Teste</span></span>
          <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => escolher('original')}>
            <RotateCcw className="h-3.5 w-3.5" /> Voltar ao visual original
          </Button>
        </div>
      )}
      {children}
    </VisualTesteContext.Provider>
  );
}

export const useVisualTeste = () => useContext(VisualTesteContext);