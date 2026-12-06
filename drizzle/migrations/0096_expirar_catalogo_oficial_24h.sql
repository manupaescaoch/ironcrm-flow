CREATE OR REPLACE FUNCTION public.evo_os_catalogo_utilizavel(_unidade uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.evo_os_financeiro_config c
    WHERE c.unidade_id = _unidade
      AND c.ativo
      AND c.status IN ('conectado', 'desatualizado')
      AND c.ultima_sincronizacao >= now() - interval '24 hours'
    );
$$;