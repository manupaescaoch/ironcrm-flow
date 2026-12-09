CREATE OR REPLACE FUNCTION public.nps_convite_confirmar(p_id uuid, p_telegram_user bigint, p_chat bigint, p_message bigint)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','pg_temp' AS $$
DECLARE r public.nps_convites; v_user uuid; v_employee uuid; v_nome text; v_unit text; v_count int; v_pi jsonb; v_dup boolean;
BEGIN
 IF p_id IS NULL OR p_telegram_user IS NULL OR p_telegram_user<=0 OR p_chat IS NULL OR p_chat=0 OR p_message IS NULL OR p_message<=0 THEN
  RETURN jsonb_build_object('ok',false,'erro','Confirmação inválida.'); END IF;
 SELECT * INTO r FROM public.nps_convites WHERE id=p_id FOR UPDATE;
 IF NOT FOUND OR r.status<>'disponibilizado' OR r.telegram_chat_id IS DISTINCT FROM p_chat OR r.telegram_message_id IS DISTINCT FROM p_message THEN
  RETURN jsonb_build_object('ok',false,'erro','Aviso não reconhecido.'); END IF;

 SELECT count(*),min(e.id::text)::uuid INTO v_count,v_employee
 FROM public.telegram_funcionarios t
 JOIN public.cronograma_funcionarios e ON e.id=t.funcionario_id
 WHERE t.telegram_user_id=p_telegram_user AND t.status='conectado'
 AND e.unidade_id=r.unidade_id AND e.ativo AND e.nome='RECEPÇÃO'
 AND e.cargo IS NULL AND e.setor='recepcao_compartilhada' AND e.user_id IS NULL;
 IF v_count>1 THEN RETURN jsonb_build_object('ok',false,'erro','Identidade Telegram não comprovada.'); END IF;
 IF v_count=1 THEN
  IF NOT EXISTS(SELECT 1 FROM public.telegram_groups WHERE unidade_id=r.unidade_id AND group_type='comercial' AND status='conectado' AND telegram_chat_id=p_chat) THEN
   RETURN jsonb_build_object('ok',false,'erro','Grupo original inválido.'); END IF;
  v_dup:=r.confirmado_em IS NOT NULL;
  IF NOT v_dup THEN
   UPDATE public.nps_convites SET confirmado_em=now(),confirmado_por=NULL,confirmado_por_nome='RECEPÇÃO',atualizado_em=now() WHERE id=r.id RETURNING * INTO r;
  END IF;
  SELECT nome INTO v_unit FROM public.unidades WHERE id=r.unidade_id;
  RETURN jsonb_build_object('ok',true,'duplicado',v_dup,'confirmado_em',r.confirmado_em,'responsavel','RECEPÇÃO','unidade',v_unit,'aluno',r.aluno_nome);
 END IF;

 SELECT count(*),min(user_id::text)::uuid INTO v_count,v_user FROM public.telegram_users WHERE telegram_user_id=p_telegram_user AND status='conectado';
 IF v_count<>1 OR v_user IS NULL THEN RETURN jsonb_build_object('ok',false,'erro','Identidade Telegram não comprovada.'); END IF;
 IF NOT EXISTS(SELECT 1 FROM auth.users WHERE id=v_user AND (banned_until IS NULL OR banned_until<=now()) AND deleted_at IS NULL)
 OR NOT (public.has_role(v_user,'admin') OR (EXISTS(SELECT 1 FROM public.user_unidades WHERE user_id=v_user AND unidade_id=r.unidade_id)
   AND (public.has_role(v_user,'user') OR public.has_role(v_user,'moderator')))) THEN
  RETURN jsonb_build_object('ok',false,'erro','Perfil ou unidade não autorizado.'); END IF;
 IF NOT public.has_role(v_user,'admin') THEN
  SELECT count(*),min(e.id::text)::uuid INTO v_count,v_employee FROM public.cronograma_funcionarios e
  WHERE e.unidade_id=r.unidade_id AND e.ativo AND nullif(trim(e.nome),'') IS NOT NULL AND (e.cargo='recepcao' OR e.setor='comercial')
  AND (e.user_id=v_user OR (e.user_id IS NULL AND EXISTS(SELECT 1 FROM public.telegram_funcionarios t WHERE t.funcionario_id=e.id AND t.status='conectado' AND t.telegram_user_id=p_telegram_user)));
  IF v_count<>1 THEN RETURN jsonb_build_object('ok',false,'erro','Colaborador ativo do Comercial ou Recepção não comprovado.'); END IF;
 END IF;
 v_pi:=public.termo_situacao(v_user);
 IF v_pi IS NULL OR coalesce((v_pi->>'revogado')::boolean,true) OR jsonb_typeof(v_pi->'bloqueadas') IS DISTINCT FROM 'array'
 OR (v_pi->'bloqueadas') ? r.unidade_id::text THEN RETURN jsonb_build_object('ok',false,'erro','Acesso à unidade não autorizado pelo termo de PI.'); END IF;
 IF NOT EXISTS(SELECT 1 FROM public.telegram_groups WHERE unidade_id=r.unidade_id AND group_type='comercial' AND status='conectado' AND telegram_chat_id=p_chat) THEN
  RETURN jsonb_build_object('ok',false,'erro','Grupo original inválido.'); END IF;
 v_dup:=r.confirmado_em IS NOT NULL;
 IF NOT v_dup THEN UPDATE public.nps_convites SET confirmado_em=now(),confirmado_por=v_user,atualizado_em=now() WHERE id=r.id RETURNING * INTO r; END IF;
 SELECT nome INTO v_nome FROM public.cronograma_funcionarios WHERE user_id=r.confirmado_por AND unidade_id=r.unidade_id AND ativo ORDER BY id LIMIT 1;
 IF v_nome IS NULL THEN SELECT coalesce(raw_user_meta_data->>'nome', raw_user_meta_data->>'full_name', split_part(email,'@',1)) INTO v_nome FROM auth.users WHERE id=r.confirmado_por; END IF;
 SELECT nome INTO v_unit FROM public.unidades WHERE id=r.unidade_id;
 RETURN jsonb_build_object('ok',true,'duplicado',v_dup,'confirmado_em',r.confirmado_em,'responsavel',coalesce(v_nome,'RECEPÇÃO'),'unidade',v_unit,'aluno',r.aluno_nome);
END $$;
REVOKE ALL ON FUNCTION public.nps_convite_confirmar(uuid,bigint,bigint,bigint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.nps_convite_confirmar(uuid,bigint,bigint,bigint) TO service_role;

INSERT INTO public.cronograma_funcionarios(unidade_id,nome,telefone,setor,turno,ativo,cargo,user_id)
SELECT '00000000-0000-0000-0000-000000000000','RECEPÇÃO','+5581982047880','recepcao_compartilhada','integral',true,NULL,NULL
WHERE NOT EXISTS (
 SELECT 1 FROM public.cronograma_funcionarios
 WHERE unidade_id='00000000-0000-0000-0000-000000000000' AND nome='RECEPÇÃO' AND cargo='recepcao_compartilhada'
);