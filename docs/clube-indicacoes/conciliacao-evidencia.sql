-- Additive: no historical row is updated or given invented evidence.
ALTER TABLE public.interacoes ADD COLUMN indicacao_evidencia jsonb;
COMMENT ON COLUMN public.interacoes.indicacao_evidencia IS 'Human commercial referral confirmation; server-stamped immutable evidence, not ABC identity or financial eligibility.';

CREATE OR REPLACE FUNCTION public.indicacao_evidencia_proteger()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  aluno public.leads%ROWTYPE;
  criterio text;
  observacao text;
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.indicador_lead_id IS NOT NULL THEN
    IF NEW.indicacao_evidencia IS DISTINCT FROM OLD.indicacao_evidencia
       OR NEW.lead_id IS DISTINCT FROM OLD.lead_id
       OR NEW.unidade_id IS DISTINCT FROM OLD.unidade_id THEN
      RAISE EXCEPTION 'Vínculo confirmado e sua evidência não podem ser alterados' USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.indicador_lead_id IS NULL THEN
    NEW.indicacao_evidencia := NULL;
    RETURN NEW;
  END IF;
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Confirmação exige usuário autenticado' USING ERRCODE = '42501';
  END IF;
  IF NOT (public.has_role(auth.uid(), 'admin') OR EXISTS (
    SELECT 1 FROM public.user_unidades WHERE user_id = auth.uid() AND unidade_id = NEW.unidade_id
  )) THEN
    RAISE EXCEPTION 'Unidade não autorizada' USING ERRCODE = '42501';
  END IF;
  IF NEW.indicacao_evidencia IS NULL
     OR jsonb_typeof(NEW.indicacao_evidencia) <> 'object'
     OR NEW.indicacao_evidencia->'confirmacao_expressa' IS DISTINCT FROM 'true'::jsonb THEN
    RAISE EXCEPTION 'Confirme expressamente a identidade do aluno indicador' USING ERRCODE = '22023';
  END IF;
  criterio := NEW.indicacao_evidencia->>'criterio';
  observacao := trim(NEW.indicacao_evidencia->>'observacao');
  IF criterio IS NULL OR criterio NOT IN ('cadastro_aluno', 'confirmacao_aluno', 'registro_interno')
     OR observacao IS NULL OR char_length(observacao) < 10 OR char_length(observacao) > 500 THEN
    RAISE EXCEPTION 'Informe como a identidade foi conferida e uma evidência de 10 a 500 caracteres' USING ERRCODE = '22023';
  END IF;
  SELECT * INTO aluno FROM public.leads
    WHERE id = NEW.indicador_lead_id AND unidade_id = NEW.unidade_id AND is_matriculado = true;
  IF NOT FOUND OR NEW.indicador_lead_id = NEW.lead_id OR NOT EXISTS (
    SELECT 1 FROM public.leads WHERE id = NEW.lead_id AND unidade_id = NEW.unidade_id
  ) THEN
    RAISE EXCEPTION 'Identidades inválidas para esta unidade' USING ERRCODE = '22023';
  END IF;
  -- Existing trg_indicacao_proteger stamps the same transaction's user/date.
  NEW.indicacao_evidencia := jsonb_build_object(
    'versao', 1, 'confirmacao_expressa', true, 'criterio', criterio,
    'observacao', observacao, 'usuario_id', auth.uid(), 'confirmada_em', now(),
    'unidade_id', NEW.unidade_id, 'lead_indicado_id', NEW.lead_id,
    'indicador_lead_id', aluno.id, 'nome_original', coalesce(OLD.quem_indicou, NEW.quem_indicou),
    'nome_conferido', aluno.nome,
    'telefone_final', right(regexp_replace(coalesce(aluno.telefone, ''), '\D', '', 'g'), 4)
  );
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.indicacao_evidencia_proteger() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.indicacao_evidencia_proteger() TO service_role;
CREATE TRIGGER z_indicacao_evidencia_proteger BEFORE INSERT OR UPDATE ON public.interacoes
FOR EACH ROW EXECUTE FUNCTION public.indicacao_evidencia_proteger();