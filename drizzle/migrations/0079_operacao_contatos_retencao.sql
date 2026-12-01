CREATE TABLE public.operacao_contatos_retencao (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id uuid NOT NULL REFERENCES public.unidades(id),
  tipo text NOT NULL CHECK (tipo IN ('nps','aniversario','renovacao','faltante')),
  aluno_ref text NOT NULL CHECK (length(aluno_ref) BETWEEN 1 AND 200),
  aluno_nome text,
  referencia text NOT NULL CHECK (length(referencia) BETWEEN 1 AND 40),
  confirmado_por uuid NOT NULL DEFAULT auth.uid(),
  confirmado_por_nome text,
  confirmado_em timestamptz NOT NULL DEFAULT now(),
  UNIQUE (unidade_id, tipo, aluno_ref, referencia)
);
GRANT SELECT, INSERT ON public.operacao_contatos_retencao TO authenticated;
GRANT ALL ON public.operacao_contatos_retencao TO service_role;
ALTER TABLE public.operacao_contatos_retencao ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Ver confirmações da unidade" ON public.operacao_contatos_retencao FOR SELECT TO authenticated
  USING (public.user_has_unidade_access(auth.uid(), unidade_id));
CREATE POLICY "Confirmar envio na unidade" ON public.operacao_contatos_retencao FOR INSERT TO authenticated
  WITH CHECK (public.user_has_unidade_access(auth.uid(), unidade_id) AND confirmado_por = auth.uid());
CREATE OR REPLACE FUNCTION public.operacao_contatos_carimbo() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.confirmado_por := auth.uid(); NEW.confirmado_em := now(); RETURN NEW; END $$;
CREATE TRIGGER operacao_contatos_carimbo BEFORE INSERT ON public.operacao_contatos_retencao
  FOR EACH ROW WHEN (auth.uid() IS NOT NULL) EXECUTE FUNCTION public.operacao_contatos_carimbo();