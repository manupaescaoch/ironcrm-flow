-- Read-only snapshot of the installed functions on 2026-11-21. Isolated tests only.
CREATE OR REPLACE FUNCTION public.indicacao_bloquear_exclusao()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  IF OLD.indicador_lead_id IS NOT NULL THEN
    RAISE EXCEPTION 'Indicação consolidada não pode ser excluída' USING ERRCODE = 'P0001';
  END IF;
  RETURN OLD;
END; $function$;
CREATE OR REPLACE FUNCTION public.indicacao_proteger()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_unid uuid;
BEGIN
  -- Indicação consolidada (vinculada) é imutável e não pode ser apagada.
  IF TG_OP = 'UPDATE' AND OLD.indicador_lead_id IS NOT NULL THEN
    IF NEW.indicador_lead_id IS DISTINCT FROM OLD.indicador_lead_id
       OR coalesce(trim(NEW.quem_indicou), '') = ''
       OR NEW.quem_indicou IS DISTINCT FROM OLD.quem_indicou
       OR NEW.indicacao_vinculada_em IS DISTINCT FROM OLD.indicacao_vinculada_em
       OR NEW.indicacao_vinculada_por IS DISTINCT FROM OLD.indicacao_vinculada_por THEN
      RAISE EXCEPTION 'Indicação consolidada não pode ser alterada ou removida' USING ERRCODE = 'P0001';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.indicador_lead_id IS NULL THEN
    IF TG_OP = 'INSERT' OR OLD.indicador_lead_id IS NULL THEN
      NEW.indicacao_vinculada_em := NULL;
      NEW.indicacao_vinculada_por := NULL;
    END IF;
    RETURN NEW;
  END IF;

  -- Novo vínculo: validar identidade estável.
  IF NEW.indicador_lead_id = NEW.lead_id THEN
    RAISE EXCEPTION 'O aluno não pode indicar a si mesmo' USING ERRCODE = 'P0001';
  END IF;
  SELECT unidade_id INTO v_unid FROM public.leads WHERE id = NEW.indicador_lead_id;
  IF NOT FOUND OR v_unid IS DISTINCT FROM NEW.unidade_id THEN
    RAISE EXCEPTION 'Aluno indicador inválido para esta unidade' USING ERRCODE = 'P0001';
  END IF;
  IF coalesce(trim(NEW.quem_indicou), '') = '' THEN
    RAISE EXCEPTION 'Indicação sem registro de origem' USING ERRCODE = 'P0001';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.interacoes i
    WHERE i.lead_id = NEW.lead_id AND i.id <> NEW.id
      AND i.indicador_lead_id IS NOT NULL AND i.indicador_lead_id <> NEW.indicador_lead_id
  ) THEN
    RAISE EXCEPTION 'Esta matrícula já tem outro indicador vinculado' USING ERRCODE = 'P0001';
  END IF;
  -- Somente uma indicação vinculada por aluno indicado.
  IF EXISTS (
    SELECT 1 FROM public.interacoes i
    WHERE i.lead_id = NEW.lead_id AND i.id <> NEW.id AND i.indicador_lead_id IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'Esta matrícula já tem indicador vinculado' USING ERRCODE = 'P0001';
  END IF;

  NEW.indicacao_vinculada_em := now();
  NEW.indicacao_vinculada_por := auth.uid();
  RETURN NEW;
END;
$function$;
CREATE TRIGGER trg_indicacao_proteger BEFORE INSERT OR UPDATE ON interacoes FOR EACH ROW EXECUTE FUNCTION indicacao_proteger();
CREATE TRIGGER trg_indicacao_bloquear_exclusao BEFORE DELETE ON interacoes FOR EACH ROW EXECUTE FUNCTION indicacao_bloquear_exclusao();