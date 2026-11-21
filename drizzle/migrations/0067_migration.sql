ALTER TABLE public.interacoes
  ADD COLUMN IF NOT EXISTS indicador_lead_id uuid,
  ADD COLUMN IF NOT EXISTS indicacao_vinculada_em timestamptz,
  ADD COLUMN IF NOT EXISTS indicacao_vinculada_por uuid;

COMMENT ON COLUMN public.interacoes.indicador_lead_id IS 'Aluno indicador (leads.id, mesma unidade). Nulo + quem_indicou preenchido = pendente de conciliação; nunca vinculado automaticamente por nome.';
COMMENT ON COLUMN public.interacoes.quem_indicou IS 'Texto original do indicador (legado/evidência). Não é identidade.';

CREATE INDEX IF NOT EXISTS idx_interacoes_indicador_lead ON public.interacoes(indicador_lead_id) WHERE indicador_lead_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.indicacao_proteger()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
$$;

REVOKE ALL ON FUNCTION public.indicacao_proteger() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_indicacao_proteger ON public.interacoes;
CREATE TRIGGER trg_indicacao_proteger
BEFORE INSERT OR UPDATE ON public.interacoes
FOR EACH ROW EXECUTE FUNCTION public.indicacao_proteger();

-- Impede remover a interação de uma indicação consolidada.
CREATE OR REPLACE FUNCTION public.indicacao_bloquear_exclusao()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF OLD.indicador_lead_id IS NOT NULL THEN
    RAISE EXCEPTION 'Indicação consolidada não pode ser excluída' USING ERRCODE = 'P0001';
  END IF;
  RETURN OLD;
END; $$;
DROP TRIGGER IF EXISTS trg_indicacao_bloquear_exclusao ON public.interacoes;
CREATE TRIGGER trg_indicacao_bloquear_exclusao
BEFORE DELETE ON public.interacoes
FOR EACH ROW EXECUTE FUNCTION public.indicacao_bloquear_exclusao();

CREATE UNIQUE INDEX IF NOT EXISTS uq_interacoes_indicacao_vinculada_por_lead
  ON public.interacoes(lead_id) WHERE indicador_lead_id IS NOT NULL;