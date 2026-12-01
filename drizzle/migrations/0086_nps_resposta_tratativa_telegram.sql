ALTER TABLE public.nps_respostas
  ADD COLUMN IF NOT EXISTS tratado_em timestamptz,
  ADD COLUMN IF NOT EXISTS tratado_por uuid,
  ADD COLUMN IF NOT EXISTS tratado_por_nome text,
  ADD COLUMN IF NOT EXISTS telegram_chat_id bigint,
  ADD COLUMN IF NOT EXISTS telegram_message_id bigint;

CREATE OR REPLACE FUNCTION public.nps_resposta_tratar(p_id uuid, p_telegram_user bigint, p_chat bigint, p_message bigint)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE r public.nps_respostas; v_user uuid; v_count int; v_nome text; v_dup boolean;
BEGIN
 IF p_id IS NULL OR p_telegram_user IS NULL OR p_chat IS NULL OR p_message IS NULL THEN
  RETURN jsonb_build_object('ok',false,'erro','Confirmação inválida.'); END IF;
 SELECT * INTO r FROM public.nps_respostas WHERE id=p_id FOR UPDATE;
 IF NOT FOUND OR r.telegram_chat_id IS DISTINCT FROM p_chat OR r.telegram_message_id IS DISTINCT FROM p_message THEN
  RETURN jsonb_build_object('ok',false,'erro','Aviso não reconhecido.'); END IF;
 SELECT count(*),min(user_id::text)::uuid INTO v_count,v_user FROM public.telegram_users WHERE telegram_user_id=p_telegram_user AND status='conectado';
 IF v_count<>1 OR v_user IS NULL THEN RETURN jsonb_build_object('ok',false,'erro','Seu Telegram não está vinculado ao CRM.'); END IF;
 IF NOT (public.has_role(v_user,'admin') OR (EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=v_user AND role::text IN ('gerente','coordenador'))
   AND EXISTS(SELECT 1 FROM public.user_unidades WHERE user_id=v_user AND unidade_id=r.unidade_id))) THEN
  RETURN jsonb_build_object('ok',false,'erro','Só gerente ou coordenador da unidade pode marcar.'); END IF;
 IF NOT public.fu_confirmador_liberado(v_user, r.unidade_id) THEN RETURN jsonb_build_object('ok',false,'erro','Conta suspensa ou termo de PI não aceito.'); END IF;
 v_dup := r.tratado_em IS NOT NULL;
 IF NOT v_dup THEN
  SELECT nome INTO v_nome FROM public.cronograma_funcionarios WHERE user_id=v_user AND unidade_id=r.unidade_id AND ativo ORDER BY id LIMIT 1;
  IF v_nome IS NULL THEN SELECT coalesce(raw_user_meta_data->>'nome', raw_user_meta_data->>'full_name', split_part(email,'@',1)) INTO v_nome FROM auth.users WHERE id=v_user; END IF;
  UPDATE public.nps_respostas SET tratado_em=now(), tratado_por=v_user, tratado_por_nome=v_nome WHERE id=r.id RETURNING * INTO r;
 END IF;
 RETURN jsonb_build_object('ok',true,'duplicado',v_dup,'tratado_em',r.tratado_em,'responsavel',coalesce(r.tratado_por_nome,'—'),'aluno',r.nome,'nota',r.nota_nps,'unidade',r.unidade_nome);
END $$;
REVOKE ALL ON FUNCTION public.nps_resposta_tratar(uuid,bigint,bigint,bigint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.nps_resposta_tratar(uuid,bigint,bigint,bigint) TO service_role;