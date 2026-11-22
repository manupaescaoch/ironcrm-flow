import { createContext, useContext, type ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { clienteOperacionalConsulta } from '@/lib/operacionalClienteConsulta';

const clienteConsulta = clienteOperacionalConsulta(supabase);
const Context = createContext(supabase);

export function OperacionalComandosTeste({ children }: { children: ReactNode }) {
  return <Context.Provider value={clienteConsulta}>{children}</Context.Provider>;
}

// The captured client stays guarded even after navigating away or unmounting.
export function useOperacionalClient() { return useContext(Context); }
export function useOperacionalTeste() { return useContext(Context) === clienteConsulta; }