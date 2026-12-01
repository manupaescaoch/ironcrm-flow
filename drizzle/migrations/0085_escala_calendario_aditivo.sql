ALTER TABLE public.escala ADD COLUMN IF NOT EXISTS horarios jsonb;
COMMENT ON COLUMN public.escala.horarios IS 'Optional per-shift override: {"treinador":{"inicio":"08:00","fim":"14:00"},...}; null = unit default';

CREATE TABLE public.escala_horarios_padrao (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id uuid NOT NULL REFERENCES public.unidades(id) ON DELETE CASCADE,
  funcao text NOT NULL CHECK (funcao IN ('treinador','recepcao','servicos_gerais','seguranca')),
  inicio time NOT NULL,
  fim time NOT NULL CHECK (fim > inicio),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid DEFAULT auth.uid(),
  UNIQUE (unidade_id, funcao)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.escala_horarios_padrao TO authenticated;
GRANT ALL ON public.escala_horarios_padrao TO service_role;
ALTER TABLE public.escala_horarios_padrao ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.escala_feriados (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id uuid NOT NULL REFERENCES public.unidades(id) ON DELETE CASCADE,
  data date NOT NULL,
  nome text NOT NULL DEFAULT 'FERIADO',
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid DEFAULT auth.uid(),
  UNIQUE (unidade_id, data)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.escala_feriados TO authenticated;
GRANT ALL ON public.escala_feriados TO service_role;
ALTER TABLE public.escala_feriados ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['escala_horarios_padrao','escala_feriados'] LOOP
    EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL AND (public.has_role(auth.uid(), ''admin''::app_role) OR unidade_id IN (SELECT public.get_user_unidades(auth.uid()))))', 'select_'||t||'_unidade', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL AND (public.has_role(auth.uid(), ''admin''::app_role) OR public.user_has_unidade_access(auth.uid(), unidade_id)))', 'insert_'||t||'_unidade', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL AND (public.has_role(auth.uid(), ''admin''::app_role) OR public.user_has_unidade_access(auth.uid(), unidade_id))) WITH CHECK (auth.uid() IS NOT NULL AND (public.has_role(auth.uid(), ''admin''::app_role) OR public.user_has_unidade_access(auth.uid(), unidade_id)))', 'update_'||t||'_unidade', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING (auth.uid() IS NOT NULL AND (public.has_role(auth.uid(), ''admin''::app_role) OR public.user_has_unidade_access(auth.uid(), unidade_id)))', 'delete_'||t||'_unidade', t);
    EXECUTE format('CREATE POLICY termo_pi_bloqueio_unidade ON public.%I AS RESTRICTIVE FOR ALL TO authenticated USING (NOT (unidade_id = ANY ((SELECT public.termo_unidades_bloqueadas())::uuid[]))) WITH CHECK (NOT (unidade_id = ANY ((SELECT public.termo_unidades_bloqueadas())::uuid[])))', t);
  END LOOP;
END $$;