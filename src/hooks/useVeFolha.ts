import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUnidade } from "@/contexts/UnidadeContext";
import { useAuth } from "@/contexts/AuthContext";
import { perfilFolhaPermitido } from "@/lib/folha/acesso";

/**
 * Indica se o usuário pode ver a Folha na unidade atual (validado no servidor).
 * A resposta é reaproveitada por 1 min entre as páginas (o menu é montado a cada navegação);
 * a Folha continua checando a permissão no servidor em cada leitura e gravação.
 */
export function useVeFolha() {
  const { unidadeAtual } = useUnidade();
  const { user, userRole } = useAuth();
  const permitido = !!unidadeAtual?.id && perfilFolhaPermitido(userRole);
  const { data, isFetched } = useQuery({
    queryKey: ["folha-minhas-permissoes", user?.id ?? null, unidadeAtual?.id ?? null],
    enabled: permitido && !!user?.id,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await (supabase as any).rpc("folha_minhas_permissoes", { _unidade_id: unidadeAtual!.id });
      return !error && Array.isArray(data) && data.includes("ver");
    },
  });
  if (!permitido) return { veFolha: false, carregado: !!userRole };
  return { veFolha: data === true, carregado: isFetched };
}
