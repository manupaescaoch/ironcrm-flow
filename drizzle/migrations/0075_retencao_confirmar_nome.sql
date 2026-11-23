CREATE OR REPLACE FUNCTION public.retencao_aniversario_confirmar(p_id uuid, p_telegram_user bigint, p_chat bigint, p_message bigint)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.retencao_execucoes; v_user uuid; v_quem uuid; v_nome text; v_unidade text; v_dup boolean := false;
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
  IF r.confirmado_em IS NOT NULL THEN v_dup := true; v_quem := r.confirmado_por;
  ELSE
    UPDATE public.retencao_execucoes SET confirmado_em = now(), confirmado_por = v_user, atualizado_em = now() WHERE id = r.id RETURNING * INTO r;
    v_quem := v_user;
  END IF;
  SELECT nome INTO v_nome FROM public.cronograma_funcionarios WHERE user_id = v_quem AND unidade_id = r.unidade_id AND ativo = true ORDER BY id LIMIT 1;
  v_nome := coalesce(nullif(trim(v_nome), ''), (SELECT nullif(trim(concat_ws(' ', telegram_first_name, telegram_last_name)), '') FROM public.telegram_users WHERE user_id = v_quem LIMIT 1), 'COMERCIAL');
  SELECT nome INTO v_unidade FROM public.unidades WHERE id = r.unidade_id;
  RETURN jsonb_build_object('ok', true, 'duplicado', v_dup, 'confirmado_em', r.confirmado_em, 'responsavel', v_nome, 'unidade', v_unidade, 'aluno', r.aluno_nome);
END $$;
REVOKE ALL ON FUNCTION public.retencao_aniversario_confirmar(uuid, bigint, bigint, bigint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.retencao_aniversario_confirmar(uuid, bigint, bigint, bigint) TO service_role;