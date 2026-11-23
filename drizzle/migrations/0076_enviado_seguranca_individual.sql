CREATE OR REPLACE FUNCTION public.fu_confirmador_liberado(_uid uuid, _unidade uuid)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO public, pg_temp AS $$
DECLARE v_pi jsonb;
BEGIN
 IF _uid IS NULL OR _unidade IS NULL THEN RETURN false; END IF;
 IF NOT EXISTS(SELECT 1 FROM auth.users WHERE id=_uid AND (banned_until IS NULL OR banned_until<=now()) AND deleted_at IS NULL) THEN RETURN false; END IF;
 v_pi := public.termo_situacao(_uid);
 IF v_pi IS NULL OR coalesce((v_pi->>'revogado')::boolean,true) OR jsonb_typeof(v_pi->'bloqueadas') IS DISTINCT FROM 'array' OR (v_pi->'bloqueadas') ? _unidade::text THEN RETURN false; END IF;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.fu_confirmador_liberado(uuid,uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fu_confirmador_liberado(uuid,uuid) TO service_role;

DO $do$
DECLARE f text; d text; n text; campo text;
BEGIN
 FOREACH f IN ARRAY ARRAY['fu_matriculados','fu_tecnico','fu_gerencial'] LOOP
  d := pg_get_functiondef(format('public.%s_confirmar_envio(uuid,bigint,bigint,bigint)', f)::regprocedure);
  IF position('fu_confirmador_liberado' in d) > 0 THEN CONTINUE; END IF;
  campo := format(' SELECT * INTO l FROM public.leads WHERE id=t.%s_lead_id;', f);
  IF (length(d) - length(replace(d, campo, ''))) / length(campo) <> 1 THEN RAISE EXCEPTION 'anchor not unique in %', f; END IF;
  n := replace(d, campo, ' IF NOT public.fu_confirmador_liberado(v_user, t.unidade_id) THEN RETURN jsonb_build_object(''ok'',false,''erro'',''Conta suspensa ou termo de PI não aceito para esta unidade.''); END IF;' || chr(10) || campo);
  EXECUTE n;
 END LOOP;
END $do$;

CREATE OR REPLACE FUNCTION public.retencao_aniversario_confirmar(p_id uuid, p_telegram_user bigint, p_chat bigint, p_message bigint)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO public, pg_temp AS $$
DECLARE
 r public.retencao_execucoes; v_user uuid; v_employee uuid; v_nome text; v_unit text;
 v_os text; v_count int; v_pi jsonb; v_dup boolean;
BEGIN
 IF p_id IS NULL OR p_telegram_user IS NULL OR p_telegram_user<=0 OR p_chat IS NULL OR p_chat=0 OR p_message IS NULL OR p_message<=0 THEN
  RETURN jsonb_build_object('ok',false,'erro','Confirmação inválida.');
 END IF;
 SELECT * INTO r FROM public.retencao_execucoes WHERE id=p_id AND rotina='aniversariantes' FOR UPDATE;
 IF NOT FOUND OR r.status IS DISTINCT FROM 'enviado' OR r.telegram_chat_id IS DISTINCT FROM p_chat OR r.telegram_message_id IS DISTINCT FROM p_message THEN
  RETURN jsonb_build_object('ok',false,'erro','Aviso não reconhecido.');
 END IF;
 v_os := CASE r.unidade_id
  WHEN '00000000-0000-0000-0000-000000000000'::uuid THEN 'fab23884-583b-483a-a40c-fa5161d6f710'
  WHEN 'f3d048da-31d7-48df-b1f1-7e2a809c9a9a'::uuid THEN '26a78d7b-74c5-4685-a472-573ff4d1b235'
  WHEN 'b4df0ba8-7fa8-4f28-8924-d5ce6a9b50c6'::uuid THEN 'c2011c2f-5f1a-4231-b649-02eaa8d55805'
  ELSE NULL END;
 IF v_os IS NULL OR r.aluno_ref IS NULL OR r.aluno_ref NOT LIKE v_os || ':%' OR length(r.aluno_ref)<=length(v_os)+1
 OR r.chave::jsonb IS DISTINCT FROM jsonb_build_array('aniversario',r.unidade_id::text,r.aluno_ref,r.referencia::text) THEN
  RETURN jsonb_build_object('ok',false,'erro','Aluno ou unidade não comprovado.');
 END IF;
 SELECT count(*),min(user_id::text)::uuid INTO v_count,v_user FROM public.telegram_users WHERE telegram_user_id=p_telegram_user AND status='conectado';
 IF v_count<>1 OR v_user IS NULL THEN RETURN jsonb_build_object('ok',false,'erro','Identidade Telegram não comprovada.'); END IF;
 IF NOT EXISTS(SELECT 1 FROM auth.users WHERE id=v_user AND (banned_until IS NULL OR banned_until<=now()) AND deleted_at IS NULL)
 OR NOT EXISTS(SELECT 1 FROM public.user_unidades WHERE user_id=v_user AND unidade_id=r.unidade_id)
 OR NOT(public.has_role(v_user,'user') OR public.has_role(v_user,'moderator')) THEN
  RETURN jsonb_build_object('ok',false,'erro','Perfil ou unidade não autorizado.');
 END IF;
 SELECT count(*),min(e.id::text)::uuid INTO v_count,v_employee FROM public.cronograma_funcionarios e
 WHERE e.unidade_id=r.unidade_id AND e.ativo AND nullif(trim(e.nome),'') IS NOT NULL AND (e.cargo='recepcao' OR e.setor='comercial')
 AND (e.user_id=v_user OR (e.user_id IS NULL AND EXISTS(SELECT 1 FROM public.telegram_funcionarios t WHERE t.funcionario_id=e.id AND t.status='conectado' AND t.telegram_user_id=p_telegram_user)));
 IF v_count<>1 OR (EXISTS(SELECT 1 FROM public.cronograma_funcionarios WHERE user_id=v_user AND unidade_id=r.unidade_id)
 AND NOT EXISTS(SELECT 1 FROM public.cronograma_funcionarios WHERE user_id=v_user AND unidade_id=r.unidade_id AND ativo)) THEN
 RETURN jsonb_build_object('ok',false,'erro','Colaborador ativo do Comercial ou Recepção não comprovado.'); END IF;
 v_pi:=public.termo_situacao(v_user);
 IF v_pi IS NULL OR coalesce((v_pi->>'revogado')::boolean,true) OR jsonb_typeof(v_pi->'bloqueadas') IS DISTINCT FROM 'array'
 OR (v_pi->'bloqueadas') ? r.unidade_id::text THEN RETURN jsonb_build_object('ok',false,'erro','Acesso à unidade não autorizado pelo termo de PI.'); END IF;
 SELECT count(*) INTO v_count FROM public.telegram_groups WHERE unidade_id=r.unidade_id AND group_type='comercial' AND status='conectado' AND telegram_chat_id IS NOT NULL;
 IF v_count<>1 OR NOT EXISTS(SELECT 1 FROM public.telegram_groups WHERE unidade_id=r.unidade_id AND group_type='comercial' AND status='conectado' AND telegram_chat_id=p_chat) THEN
  RETURN jsonb_build_object('ok',false,'erro','Grupo original inválido.');
 END IF;
 v_dup:=r.confirmado_em IS NOT NULL;
 IF NOT v_dup THEN
  UPDATE public.retencao_execucoes SET confirmado_em=now(),confirmado_por=v_user,atualizado_em=now() WHERE id=r.id RETURNING * INTO r;
 END IF;
 SELECT nome INTO v_nome FROM public.cronograma_funcionarios WHERE user_id=r.confirmado_por AND unidade_id=r.unidade_id AND ativo ORDER BY id LIMIT 1;
 IF NOT v_dup THEN SELECT nome INTO v_nome FROM public.cronograma_funcionarios WHERE id=v_employee; END IF;
 SELECT nome INTO v_unit FROM public.unidades WHERE id=r.unidade_id;
 RETURN jsonb_build_object('ok',true,'duplicado',v_dup,'confirmado_em',r.confirmado_em,'confirmado_por',r.confirmado_por,'responsavel',coalesce(v_nome,'COMERCIAL'),'unidade',v_unit,'aluno',r.aluno_nome);
EXCEPTION WHEN invalid_text_representation THEN
 RETURN jsonb_build_object('ok',false,'erro','Evidência inválida.');
END $$;
REVOKE ALL ON FUNCTION public.retencao_aniversario_confirmar(uuid,bigint,bigint,bigint) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.retencao_aniversario_confirmar(uuid,bigint,bigint,bigint) TO service_role;