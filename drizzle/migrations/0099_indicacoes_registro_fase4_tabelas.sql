CREATE TABLE public.indicacoes_registro (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id uuid NOT NULL,
  interacao_id uuid,
  lead_indicado_id uuid,
  indicado_abc_id bigint NOT NULL,
  indicado_nome text NOT NULL,
  indicador_abc_id bigint,
  indicador_nome text,
  origem_aquisicao text,
  canal_atendimento text,
  status text NOT NULL CHECK (status IN ('confirmada', 'rejeitada')),
  origem_registro text NOT NULL CHECK (origem_registro IN ('recepcao', 'regularizacao')),
  nome_original text,
  motivo text,
  registrado_por uuid NOT NULL,
  registrado_em timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX uq_indicacoes_registro_indicado_confirmado
  ON public.indicacoes_registro(unidade_id, indicado_abc_id) WHERE status = 'confirmada';
CREATE INDEX idx_indicacoes_registro_unidade ON public.indicacoes_registro(unidade_id, registrado_em DESC);
CREATE INDEX idx_indicacoes_registro_interacao ON public.indicacoes_registro(interacao_id);

CREATE TABLE public.indicacoes_registro_historico (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registro_id uuid NOT NULL,
  unidade_id uuid NOT NULL,
  acao text NOT NULL,
  dados jsonb NOT NULL,
  usuario_id uuid NOT NULL,
  criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_indicacoes_hist_registro ON public.indicacoes_registro_historico(registro_id);

GRANT SELECT ON public.indicacoes_registro, public.indicacoes_registro_historico TO authenticated;
GRANT ALL ON public.indicacoes_registro, public.indicacoes_registro_historico TO service_role;
ALTER TABLE public.indicacoes_registro ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.indicacoes_registro_historico ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Leitura da unidade" ON public.indicacoes_registro FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR EXISTS (SELECT 1 FROM public.user_unidades u WHERE u.user_id = auth.uid() AND u.unidade_id = indicacoes_registro.unidade_id));
CREATE POLICY "Leitura da unidade" ON public.indicacoes_registro_historico FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR EXISTS (SELECT 1 FROM public.user_unidades u WHERE u.user_id = auth.uid() AND u.unidade_id = indicacoes_registro_historico.unidade_id));

CREATE OR REPLACE FUNCTION public.indicacao_registrar(
  p_unidade_id uuid, p_acao text, p_indicado_abc_id bigint, p_indicador_abc_id bigint,
  p_interacao_id uuid DEFAULT NULL, p_lead_indicado_id uuid DEFAULT NULL,
  p_origem_aquisicao text DEFAULT NULL, p_canal_atendimento text DEFAULT NULL, p_motivo text DEFAULT NULL
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_indicado text; v_indicador text; v_original text; v_id uuid; v_status text; v_origem_reg text;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'nao_autenticado' USING ERRCODE = '42501'; END IF;
  IF p_unidade_id IS DISTINCT FROM '00000000-0000-0000-0000-000000000000'::uuid THEN
    RAISE EXCEPTION 'unidade_fora_da_homologacao' USING ERRCODE = '42501';
  END IF;
  IF NOT (public.has_role(v_uid, 'admin') OR EXISTS (SELECT 1 FROM public.user_unidades WHERE user_id = v_uid AND unidade_id = p_unidade_id)) THEN
    RAISE EXCEPTION 'unidade_nao_autorizada' USING ERRCODE = '42501';
  END IF;
  IF p_acao NOT IN ('registrar', 'confirmar', 'rejeitar') THEN RAISE EXCEPTION 'acao_invalida' USING ERRCODE = '22023'; END IF;
  v_status := CASE WHEN p_acao = 'rejeitar' THEN 'rejeitada' ELSE 'confirmada' END;
  v_origem_reg := CASE WHEN p_acao = 'registrar' THEN 'recepcao' ELSE 'regularizacao' END;
  IF v_origem_reg = 'regularizacao' AND p_interacao_id IS NULL THEN RAISE EXCEPTION 'interacao_obrigatoria' USING ERRCODE = '22023'; END IF;
  IF p_interacao_id IS NOT NULL THEN
    SELECT quem_indicou INTO v_original FROM public.interacoes WHERE id = p_interacao_id AND unidade_id = p_unidade_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'interacao_invalida' USING ERRCODE = '22023'; END IF;
    IF EXISTS (SELECT 1 FROM public.indicacoes_registro WHERE interacao_id = p_interacao_id AND status = 'confirmada') THEN
      RAISE EXCEPTION 'indicacao_ja_confirmada' USING ERRCODE = '23505';
    END IF;
  END IF;
  IF p_lead_indicado_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.leads WHERE id = p_lead_indicado_id AND unidade_id = p_unidade_id) THEN
    RAISE EXCEPTION 'lead_invalido' USING ERRCODE = '22023';
  END IF;
  IF p_origem_aquisicao IS NOT NULL AND p_origem_aquisicao NOT IN ('WHATSAPP','INSTAGRAM','TRÁFEGO PAGO','INDICAÇÃO','VISITA PRESENCIAL','TERCEIROS','NÃO INFORMADO') THEN
    RAISE EXCEPTION 'origem_invalida' USING ERRCODE = '22023';
  END IF;
  IF p_canal_atendimento IS NOT NULL AND p_canal_atendimento NOT IN ('PRESENCIAL','WHATSAPP','TELEFONE','INSTAGRAM','OUTRO') THEN
    RAISE EXCEPTION 'canal_invalido' USING ERRCODE = '22023';
  END IF;
  SELECT nome INTO v_indicado FROM public.evo_alunos_espelho WHERE unidade_id = p_unidade_id AND evo_id = p_indicado_abc_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'indicado_nao_localizado' USING ERRCODE = '22023'; END IF;
  IF v_status = 'confirmada' THEN
    IF p_indicador_abc_id IS NULL THEN RAISE EXCEPTION 'indicador_obrigatorio' USING ERRCODE = '22023'; END IF;
    IF p_indicador_abc_id = p_indicado_abc_id THEN RAISE EXCEPTION 'autoindicacao' USING ERRCODE = '22023'; END IF;
    SELECT nome INTO v_indicador FROM public.evo_alunos_espelho WHERE unidade_id = p_unidade_id AND evo_id = p_indicador_abc_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'indicador_nao_localizado' USING ERRCODE = '22023'; END IF;
    IF EXISTS (SELECT 1 FROM public.indicacoes_registro WHERE unidade_id = p_unidade_id AND indicado_abc_id = p_indicado_abc_id AND status = 'confirmada') THEN
      RAISE EXCEPTION 'indicado_ja_possui_indicador' USING ERRCODE = '23505';
    END IF;
  ELSE
    IF coalesce(char_length(trim(p_motivo)), 0) < 5 THEN RAISE EXCEPTION 'motivo_obrigatorio' USING ERRCODE = '22023'; END IF;
    IF p_indicador_abc_id IS NOT NULL THEN
      SELECT nome INTO v_indicador FROM public.evo_alunos_espelho WHERE unidade_id = p_unidade_id AND evo_id = p_indicador_abc_id;
    END IF;
  END IF;
  INSERT INTO public.indicacoes_registro(unidade_id, interacao_id, lead_indicado_id, indicado_abc_id, indicado_nome,
    indicador_abc_id, indicador_nome, origem_aquisicao, canal_atendimento, status, origem_registro, nome_original, motivo, registrado_por)
  VALUES (p_unidade_id, p_interacao_id, p_lead_indicado_id, p_indicado_abc_id, v_indicado,
    p_indicador_abc_id, v_indicador, p_origem_aquisicao, p_canal_atendimento, v_status, v_origem_reg, v_original, nullif(trim(p_motivo), ''), v_uid)
  RETURNING id INTO v_id;
  INSERT INTO public.indicacoes_registro_historico(registro_id, unidade_id, acao, dados, usuario_id)
  SELECT v_id, p_unidade_id, p_acao, to_jsonb(r), v_uid FROM public.indicacoes_registro r WHERE r.id = v_id;
  RETURN v_id;
END; $$;

CREATE OR REPLACE FUNCTION public.indicacoes_registro_imutavel() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN RAISE EXCEPTION 'registro_imutavel' USING ERRCODE = '42501'; END; $$;
CREATE TRIGGER trg_indicacoes_registro_imutavel BEFORE UPDATE OR DELETE ON public.indicacoes_registro
  FOR EACH ROW EXECUTE FUNCTION public.indicacoes_registro_imutavel();
CREATE TRIGGER trg_indicacoes_hist_imutavel BEFORE UPDATE OR DELETE ON public.indicacoes_registro_historico
  FOR EACH ROW EXECUTE FUNCTION public.indicacoes_registro_imutavel();

REVOKE ALL ON FUNCTION public.indicacao_registrar(uuid, text, bigint, bigint, uuid, uuid, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.indicacao_registrar(uuid, text, bigint, bigint, uuid, uuid, text, text, text) TO authenticated, service_role;