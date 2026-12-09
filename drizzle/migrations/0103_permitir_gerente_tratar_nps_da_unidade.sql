GRANT UPDATE (status, acao_corretiva, prazo) ON public.nps_respostas TO authenticated;

DROP POLICY IF EXISTS "select_nps_respostas_by_unidade" ON public.nps_respostas;
CREATE POLICY "select_nps_respostas_by_unidade"
ON public.nps_respostas
FOR SELECT
TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::public.app_role)
  OR (
    (
      public.has_role(auth.uid(), 'coordenador'::public.app_role)
      OR public.has_role(auth.uid(), 'gerente'::public.app_role)
    )
    AND unidade_id IS NOT NULL
    AND unidade_id IN (SELECT public.get_user_unidades(auth.uid()))
  )
);

DROP POLICY IF EXISTS "update_nps_respostas_by_unidade" ON public.nps_respostas;
CREATE POLICY "update_nps_respostas_by_unidade"
ON public.nps_respostas
FOR UPDATE
TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::public.app_role)
  OR (
    (
      public.has_role(auth.uid(), 'coordenador'::public.app_role)
      OR public.has_role(auth.uid(), 'gerente'::public.app_role)
    )
    AND unidade_id IS NOT NULL
    AND unidade_id IN (SELECT public.get_user_unidades(auth.uid()))
  )
)
WITH CHECK (
  public.has_role(auth.uid(), 'admin'::public.app_role)
  OR (
    (
      public.has_role(auth.uid(), 'coordenador'::public.app_role)
      OR public.has_role(auth.uid(), 'gerente'::public.app_role)
    )
    AND unidade_id IS NOT NULL
    AND unidade_id IN (SELECT public.get_user_unidades(auth.uid()))
  )
);