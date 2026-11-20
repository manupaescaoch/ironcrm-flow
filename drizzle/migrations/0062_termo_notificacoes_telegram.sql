-- Avisos do termo no Telegram (fila com chave única = sem duplicidade; tentativas com espera crescente).
CREATE TABLE public.termo_notificacoes_telegram (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chave text NOT NULL UNIQUE,
  tipo text NOT NULL CHECK (tipo IN ('aceite', 'unidade_completa')),
  termo_versao_id uuid NOT NULL,
  aceite_id uuid,
  unidade_id uuid,
  destinatario uuid NOT NULL,
  texto text NOT NULL,
  status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'enviando', 'enviado', 'falhou', 'incerto', 'sem_destino')),
  tentativas integer NOT NULL DEFAULT 0,
  proxima_tentativa_em timestamptz NOT NULL DEFAULT now(),
  ultimo_erro text,
  telegram_message_id bigint,
  enviado_em timestamptz,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.termo_notificacoes_telegram TO authenticated;
GRANT ALL ON public.termo_notificacoes_telegram TO service_role;
ALTER TABLE public.termo_notificacoes_telegram ENABLE ROW LEVEL SECURITY;
CREATE POLICY termo_notificacoes_admin_geral_le ON public.termo_notificacoes_telegram
  FOR SELECT TO authenticated USING (public.seguranca_admin_geral(auth.uid()));
CREATE INDEX termo_notificacoes_fila_idx ON public.termo_notificacoes_telegram (status, proxima_tentativa_em);

-- Contagem por unidade: usuários ativos (com cargo, conta não bloqueada, acesso não revogado,
-- sem o administrador geral), quantos aceitaram a versão e quantos faltam.
CREATE OR REPLACE FUNCTION public.termo_resumo_unidades(_termo uuid, _unidades uuid[])
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object(
      'id', x.id, 'nome', x.nome, 'ativos', x.ativos, 'aceitos', x.aceitos, 'pendentes', x.ativos - x.aceitos
    ) ORDER BY x.nome), '[]'::jsonb)
  FROM (
    SELECT un.id, un.nome, count(DISTINCT uu.user_id) AS ativos,
      count(DISTINCT uu.user_id) FILTER (WHERE EXISTS (
        SELECT 1 FROM termos_aceites ta WHERE ta.termo_versao_id = _termo AND ta.user_id = uu.user_id)) AS aceitos
    FROM unidades un
    JOIN user_unidades uu ON uu.unidade_id = un.id
    JOIN auth.users au ON au.id = uu.user_id
    WHERE un.id = ANY (_unidades)
      AND EXISTS (SELECT 1 FROM user_roles r WHERE r.user_id = uu.user_id)
      AND NOT uu.user_id = ANY (coalesce(public.seguranca_config_lista('seguranca_admin_geral_ids'), '{}'))
      AND (au.banned_until IS NULL OR au.banned_until < now())
      AND au.deleted_at IS NULL
      AND coalesce((SELECT c.acao FROM seguranca_controles c
                    WHERE c.escopo = 'usuario' AND c.alvo_user_id = uu.user_id
                    ORDER BY c.criado_em DESC, c.id DESC LIMIT 1), 'liberar') <> 'revogar'
    GROUP BY un.id, un.nome
  ) x
$$;
REVOKE ALL ON FUNCTION public.termo_resumo_unidades(uuid, uuid[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.termo_resumo_unidades(uuid, uuid[]) TO service_role;
