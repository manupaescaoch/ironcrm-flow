CREATE TABLE IF NOT EXISTS public.interacoes_comissao_ajustes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  interacao_id uuid NOT NULL REFERENCES public.interacoes(id) ON DELETE RESTRICT,
  unidade_id uuid,
  ajustado_por uuid NOT NULL,
  papel text NOT NULL,
  justificativa text NOT NULL,
  anterior jsonb NOT NULL,
  novo jsonb NOT NULL,
  criado_em timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.interacoes_comissao_ajustes TO authenticated;
GRANT ALL ON public.interacoes_comissao_ajustes TO service_role;
ALTER TABLE public.interacoes_comissao_ajustes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins e gerentes da unidade leem ajustes de comissao"
ON public.interacoes_comissao_ajustes FOR SELECT TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::app_role)
  OR (public.has_role(auth.uid(), 'gerente'::app_role)
      AND EXISTS (SELECT 1 FROM public.user_unidades uu WHERE uu.user_id = auth.uid() AND uu.unidade_id = interacoes_comissao_ajustes.unidade_id))
);

CREATE OR REPLACE FUNCTION public.interacoes_comissao_ajustes_imutavel()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN RAISE EXCEPTION 'Registro de ajuste de comissão é imutável'; END $$;
DROP TRIGGER IF EXISTS trg_interacoes_comissao_ajustes_imutavel ON public.interacoes_comissao_ajustes;
CREATE TRIGGER trg_interacoes_comissao_ajustes_imutavel
BEFORE UPDATE OR DELETE ON public.interacoes_comissao_ajustes
FOR EACH ROW EXECUTE FUNCTION public.interacoes_comissao_ajustes_imutavel();

-- Usuários logados (inclusive admin) sempre recebem os valores da regra oficial,
-- salvo um ajuste manual feito pela função auditada abaixo. Integrações do servidor não passam por aqui.
CREATE OR REPLACE FUNCTION public.interacoes_comissao_servidor()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF coalesce(auth.role(), '') <> 'authenticated' THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND coalesce(current_setting('app.comissao_ajuste_id', true), '') = NEW.id::text THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE'
     AND NEW.fechou_matricula IS NOT DISTINCT FROM OLD.fechou_matricula
     AND NEW.valor_plano IS NOT DISTINCT FROM OLD.valor_plano
     AND NEW.comissao_comercial IS NOT DISTINCT FROM OLD.comissao_comercial
     AND NEW.comissao_recepcao IS NOT DISTINCT FROM OLD.comissao_recepcao
     AND NEW.comissao_cadastrador IS NOT DISTINCT FROM OLD.comissao_cadastrador THEN
    RETURN NEW;
  END IF;
  IF coalesce(NEW.fechou_matricula, false) THEN
    NEW.comissao_comercial := round(coalesce(NEW.valor_plano, 0) * 0.03, 2);
    NEW.comissao_cadastrador := round(coalesce(NEW.valor_plano, 0) * 0.03, 2);
    NEW.comissao_recepcao := round(coalesce(NEW.valor_plano, 0) * 0.02, 2);
  ELSE
    NEW.comissao_comercial := 0;
    NEW.comissao_cadastrador := 0;
    NEW.comissao_recepcao := 0;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.interacoes_comissao_servidor() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.ajustar_comissao_manual(
  p_interacao_id uuid, p_comissao_comercial numeric, p_comissao_recepcao numeric,
  p_comissao_cadastrador numeric, p_justificativa text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_old public.interacoes%ROWTYPE; v_papel text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'nao_autenticado'; END IF;
  IF length(btrim(coalesce(p_justificativa, ''))) < 10 THEN RAISE EXCEPTION 'justificativa_obrigatoria'; END IF;
  IF p_comissao_comercial < 0 OR p_comissao_recepcao < 0 OR p_comissao_cadastrador < 0 THEN RAISE EXCEPTION 'valor_invalido'; END IF;
  SELECT * INTO v_old FROM public.interacoes WHERE id = p_interacao_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'nao_encontrado'; END IF;
  IF public.has_role(auth.uid(), 'admin'::app_role) THEN v_papel := 'admin';
  ELSIF public.has_role(auth.uid(), 'gerente'::app_role)
    AND EXISTS (SELECT 1 FROM public.user_unidades uu WHERE uu.user_id = auth.uid() AND uu.unidade_id = v_old.unidade_id) THEN
    v_papel := 'gerente';
  ELSE RAISE EXCEPTION 'sem_permissao'; END IF;
  PERFORM set_config('app.comissao_ajuste_id', p_interacao_id::text, true);
  UPDATE public.interacoes SET comissao_comercial = p_comissao_comercial,
    comissao_recepcao = p_comissao_recepcao, comissao_cadastrador = p_comissao_cadastrador
  WHERE id = p_interacao_id;
  PERFORM set_config('app.comissao_ajuste_id', '', true);
  INSERT INTO public.interacoes_comissao_ajustes(interacao_id, unidade_id, ajustado_por, papel, justificativa, anterior, novo)
  VALUES (p_interacao_id, v_old.unidade_id, auth.uid(), v_papel, btrim(p_justificativa),
    jsonb_build_object('comissao_comercial', v_old.comissao_comercial, 'comissao_recepcao', v_old.comissao_recepcao, 'comissao_cadastrador', v_old.comissao_cadastrador),
    jsonb_build_object('comissao_comercial', p_comissao_comercial, 'comissao_recepcao', p_comissao_recepcao, 'comissao_cadastrador', p_comissao_cadastrador));
END $$;
REVOKE ALL ON FUNCTION public.ajustar_comissao_manual(uuid, numeric, numeric, numeric, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ajustar_comissao_manual(uuid, numeric, numeric, numeric, text) TO authenticated;