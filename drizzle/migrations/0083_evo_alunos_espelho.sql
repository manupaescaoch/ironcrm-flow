CREATE OR REPLACE FUNCTION public.evo_chave_telefone(p text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE WHEN length(d) >= 10 THEN left(d, 2) || right(d, 8) END
  FROM (SELECT CASE WHEN length(x) >= 12 AND left(x, 2) = '55' THEN substr(x, 3) ELSE x END AS d
        FROM (SELECT regexp_replace(coalesce(p, ''), '\D', '', 'g') AS x) a) b
$$;

CREATE TABLE public.evo_alunos_espelho (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id uuid NOT NULL REFERENCES public.unidades(id),
  evo_id bigint NOT NULL,
  nome text NOT NULL,
  telefones text[] NOT NULL DEFAULT '{}',
  chaves_telefone text[] NOT NULL DEFAULT '{}',
  status text,
  ultimo_acesso timestamptz,
  sincronizado_em timestamptz NOT NULL DEFAULT now(),
  UNIQUE (unidade_id, evo_id)
);
CREATE INDEX evo_alunos_espelho_chaves_idx ON public.evo_alunos_espelho USING gin (chaves_telefone);
GRANT SELECT ON public.evo_alunos_espelho TO authenticated;
GRANT ALL ON public.evo_alunos_espelho TO service_role;
ALTER TABLE public.evo_alunos_espelho ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Gestão lê espelho EVO da unidade" ON public.evo_alunos_espelho FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR ((public.has_role(auth.uid(), 'gerente') OR public.has_role(auth.uid(), 'coordenador')) AND public.user_has_unidade_access(auth.uid(), unidade_id)));

CREATE OR REPLACE FUNCTION public.evo_conferencia(p_unidade uuid)
RETURNS TABLE(tipo text, nome text, telefone_crm text, telefone_evo text, lead_id uuid, evo_id bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT (public.has_role(auth.uid(), 'admin') OR ((public.has_role(auth.uid(), 'gerente') OR public.has_role(auth.uid(), 'coordenador')) AND public.user_has_unidade_access(auth.uid(), p_unidade))) THEN
    RAISE EXCEPTION 'sem permissão';
  END IF;
  RETURN QUERY
  WITH crm AS (
    SELECT l.id, l.nome, l.telefone, public.evo_chave_telefone(coalesce(l.telefone_normalizado, l.telefone)) AS chave
    FROM leads l WHERE l.unidade_id = p_unidade AND l.is_matriculado AND l.ativo
  ), evo AS (
    SELECT e.* FROM evo_alunos_espelho e WHERE e.unidade_id = p_unidade AND e.status = 'Active'
  )
  SELECT 'evo_sem_crm', e.nome, NULL::text, e.telefones[1], NULL::uuid, e.evo_id FROM evo e
   WHERE NOT EXISTS (SELECT 1 FROM leads l WHERE l.unidade_id = p_unidade AND public.evo_chave_telefone(coalesce(l.telefone_normalizado, l.telefone)) = ANY(e.chaves_telefone))
     AND NOT EXISTS (SELECT 1 FROM crm c WHERE upper(trim(c.nome)) = upper(trim(e.nome)))
  UNION ALL
  SELECT 'crm_sem_evo', c.nome, c.telefone, NULL, c.id, NULL FROM crm c
   WHERE NOT EXISTS (SELECT 1 FROM evo e WHERE c.chave = ANY(e.chaves_telefone))
     AND NOT EXISTS (SELECT 1 FROM evo e WHERE upper(trim(e.nome)) = upper(trim(c.nome)))
  UNION ALL
  SELECT 'telefone_diferente', c.nome, c.telefone, e.telefones[1], c.id, e.evo_id FROM crm c
   JOIN evo e ON upper(trim(e.nome)) = upper(trim(c.nome))
   WHERE c.chave IS NULL OR NOT (c.chave = ANY(e.chaves_telefone));
END $$;
REVOKE ALL ON FUNCTION public.evo_conferencia(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.evo_conferencia(uuid) TO authenticated;