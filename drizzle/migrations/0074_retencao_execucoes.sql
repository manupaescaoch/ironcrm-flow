CREATE TABLE public.retencao_execucoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rotina text NOT NULL CHECK (rotina IN ('renovacoes','ausentes','treinos','aniversariantes')),
  unidade_id uuid NOT NULL REFERENCES public.unidades(id),
  chave text NOT NULL UNIQUE,
  etapa text,
  referencia date NOT NULL,
  status text NOT NULL DEFAULT 'reservado' CHECK (status IN ('reservado','enviado','falhou','incerto')),
  aluno_ref text,
  aluno_nome text,
  telegram_chat_id bigint,
  telegram_message_id bigint,
  confirmado_em timestamptz,
  confirmado_por uuid,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.retencao_execucoes TO authenticated;
GRANT ALL ON public.retencao_execucoes TO service_role;
ALTER TABLE public.retencao_execucoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins consultam execucoes de retencao" ON public.retencao_execucoes
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.retencao_aniversario_confirmar(p_id uuid, p_telegram_user bigint, p_chat bigint, p_message bigint)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.retencao_execucoes; v_user uuid; v_nome text; v_unidade text;
BEGIN
  SELECT * INTO r FROM public.retencao_execucoes WHERE id = p_id AND rotina = 'aniversariantes' FOR UPDATE;
  IF NOT FOUND OR r.status <> 'enviado' OR r.telegram_chat_id IS DISTINCT FROM p_chat OR r.telegram_message_id IS DISTINCT FROM p_message THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'Aviso não reconhecido.');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.telegram_groups g WHERE g.unidade_id = r.unidade_id AND g.group_type = 'comercial' AND g.status = 'conectado' AND g.telegram_chat_id = p_chat) THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'Grupo não autorizado.');
  END IF;
  SELECT tu.user_id INTO v_user FROM public.telegram_users tu WHERE tu.telegram_user_id = p_telegram_user AND tu.status = 'conectado' AND tu.user_id IS NOT NULL LIMIT 1;
  IF v_user IS NULL OR NOT (public.has_role(v_user, 'admin') OR EXISTS (SELECT 1 FROM public.user_unidades uu WHERE uu.user_id = v_user AND uu.unidade_id = r.unidade_id)) THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'Seu Telegram não está vinculado a esta unidade no CRM.');
  END IF;
  SELECT nome INTO v_unidade FROM public.unidades WHERE id = r.unidade_id;
  IF r.confirmado_em IS NOT NULL THEN
    SELECT COALESCE(full_name, '') INTO v_nome FROM public.user_profiles WHERE id = r.confirmado_por;
    RETURN jsonb_build_object('ok', true, 'duplicado', true, 'confirmado_em', r.confirmado_em, 'responsavel', COALESCE(v_nome, ''), 'unidade', v_unidade, 'aluno', r.aluno_nome);
  END IF;
  UPDATE public.retencao_execucoes SET confirmado_em = now(), confirmado_por = v_user, atualizado_em = now() WHERE id = r.id RETURNING * INTO r;
  SELECT COALESCE(full_name, '') INTO v_nome FROM public.user_profiles WHERE id = v_user;
  RETURN jsonb_build_object('ok', true, 'duplicado', false, 'confirmado_em', r.confirmado_em, 'responsavel', COALESCE(v_nome, ''), 'unidade', v_unidade, 'aluno', r.aluno_nome);
END $$;
REVOKE ALL ON FUNCTION public.retencao_aniversario_confirmar(uuid, bigint, bigint, bigint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.retencao_aniversario_confirmar(uuid, bigint, bigint, bigint) TO service_role;