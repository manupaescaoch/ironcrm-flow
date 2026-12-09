-- Qualquer integrante do grupo COMERCIAL da unidade confirma Enviado no aviso original; contas vinculadas ao CRM seguem na validação individual.
CREATE OR REPLACE FUNCTION public.fu_matriculados_confirmar_envio(p_task uuid, p_telegram_user bigint, p_chat bigint, p_message bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE t public.tasks; l public.leads; v_user uuid; v_nome text; v_unit text; v_coletivo int;
BEGIN
 SELECT * INTO t FROM public.tasks WHERE id=p_task FOR UPDATE;
 IF t.fu_matriculados_matricula_id IS NULL THEN RETURN jsonb_build_object('ok',false,'erro','FU não encontrado.'); END IF;
 SELECT count(*) INTO v_coletivo FROM public.telegram_funcionarios tf JOIN public.cronograma_funcionarios e ON e.id=tf.funcionario_id
  WHERE tf.telegram_user_id=p_telegram_user AND tf.status='conectado' AND e.unidade_id=t.unidade_id AND e.ativo AND e.nome='RECEPÇÃO'
  AND e.cargo IS NULL AND e.setor='recepcao_compartilhada' AND e.user_id IS NULL;
 IF v_coletivo>1 THEN v_coletivo:=0; END IF;
 IF v_coletivo=0 THEN SELECT user_id INTO v_user FROM public.telegram_users WHERE telegram_user_id=p_telegram_user AND status='conectado'; IF v_user IS NULL THEN v_coletivo:=2; END IF; END IF;
 IF v_coletivo=0 AND (v_user IS NULL OR NOT (public.has_role(v_user,'admin') OR ((public.has_role(v_user,'user') OR (public.has_role(v_user,'moderator') AND t.fu_matriculados_etapa IN('BV','M+3','M+32'))) AND EXISTS(SELECT 1 FROM public.user_unidades WHERE user_id=v_user AND unidade_id=t.unidade_id)))) THEN RETURN jsonb_build_object('ok',false,'erro','Vincule seu Telegram a um usuário autorizado da unidade.'); END IF;
 IF NOT EXISTS(SELECT 1 FROM public.telegram_groups WHERE unidade_id=t.unidade_id AND group_type='comercial' AND status='conectado' AND telegram_chat_id=p_chat) OR t.fu_matriculados_chat_id IS DISTINCT FROM p_chat OR t.fu_matriculados_message_id IS DISTINCT FROM p_message THEN RETURN jsonb_build_object('ok',false,'erro','Aviso inválido ou substituído; utilize o COMERCIAL da unidade atual.'); END IF;
 IF v_coletivo=0 AND NOT public.fu_confirmador_liberado(v_user, t.unidade_id) THEN RETURN jsonb_build_object('ok',false,'erro','Conta suspensa ou termo de PI não aceito para esta unidade.'); END IF;
 SELECT * INTO l FROM public.leads WHERE id=t.fu_matriculados_lead_id;
 IF l.ativo IS DISTINCT FROM true OR l.is_matriculado IS DISTINCT FROM true OR l.unidade_id IS DISTINCT FROM t.unidade_id OR NOT EXISTS(SELECT 1 FROM public.interacoes WHERE id=t.fu_matriculados_matricula_id AND fechou_matricula=true AND cancelado IS DISTINCT FROM true) THEN RETURN jsonb_build_object('ok',false,'erro','Matrícula inativa.'); END IF;
 SELECT nome INTO v_unit FROM public.unidades WHERE id=t.unidade_id;
 IF t.fu_matriculados_confirmado_em IS NOT NULL THEN RETURN jsonb_build_object('ok',true,'duplicado',true,'confirmado_em',t.fu_matriculados_confirmado_em,'responsavel',t.fu_matriculados_confirmado_nome,'unidade',v_unit,'aluno',l.nome,'etapa',t.fu_matriculados_etapa); END IF;
 IF t.status='concluida' THEN RETURN jsonb_build_object('ok',false,'erro','Acompanhamento encerrado.'); END IF;
 IF v_coletivo=0 THEN SELECT nome INTO v_nome FROM public.cronograma_funcionarios WHERE user_id=v_user AND unidade_id=t.unidade_id AND ativo=true ORDER BY id LIMIT 1; END IF;
 v_nome:=CASE v_coletivo WHEN 1 THEN 'RECEPÇÃO' WHEN 2 THEN 'EQUIPE COMERCIAL' ELSE coalesce(v_nome,(SELECT nullif(trim(concat_ws(' ',telegram_first_name,telegram_last_name)),'') FROM public.telegram_users WHERE user_id=v_user),CASE WHEN t.fu_matriculados_etapa='BV' THEN 'COMERCIAL' ELSE 'RECEPÇÃO' END) END;
 UPDATE public.tasks SET fu_matriculados_confirmado_em=now(),fu_matriculados_confirmado_por=v_user,fu_matriculados_confirmado_nome=v_nome WHERE id=t.id;
 IF t.fu_matriculados_etapa='BV' THEN UPDATE public.interacoes SET boas_vindas_enviada_em=now() WHERE id=t.fu_matriculados_matricula_id; END IF;
 INSERT INTO public.task_history(task_id,user_id,user_name,campo,valor_anterior,valor_novo) VALUES(t.id,v_user,v_nome,CASE WHEN t.fu_matriculados_etapa='BV' THEN 'fu_matriculados_envio_aluno' ELSE 'fu_recepcao_envio_aluno' END,'pendente',jsonb_build_object('status','enviado','etapa',t.fu_matriculados_etapa,'confirmado_em',now(),'telegram_user_id',p_telegram_user)::text);
 RETURN jsonb_build_object('ok',true,'duplicado',false,'confirmado_em',now(),'responsavel',v_nome,'unidade',v_unit,'aluno',l.nome,'etapa',t.fu_matriculados_etapa);
END $function$;
REVOKE ALL ON FUNCTION public.fu_matriculados_confirmar_envio(uuid,bigint,bigint,bigint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fu_matriculados_confirmar_envio(uuid,bigint,bigint,bigint) TO service_role;

CREATE OR REPLACE FUNCTION public.nps_convite_confirmar(p_id uuid, p_telegram_user bigint, p_chat bigint, p_message bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE r public.nps_convites; v_user uuid; v_employee uuid; v_nome text; v_unit text; v_count int; v_pi jsonb; v_dup boolean; v_col text;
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
 v_col:=CASE WHEN v_count=1 THEN 'RECEPÇÃO' END;
 IF v_col IS NULL AND NOT EXISTS(SELECT 1 FROM public.telegram_users WHERE telegram_user_id=p_telegram_user AND status='conectado') THEN v_col:='EQUIPE COMERCIAL'; END IF;
 IF v_col IS NOT NULL THEN
  IF NOT EXISTS(SELECT 1 FROM public.telegram_groups WHERE unidade_id=r.unidade_id AND group_type='comercial' AND status='conectado' AND telegram_chat_id=p_chat) THEN
   RETURN jsonb_build_object('ok',false,'erro','Grupo original inválido.'); END IF;
  v_dup:=r.confirmado_em IS NOT NULL;
  IF NOT v_dup THEN
   UPDATE public.nps_convites SET confirmado_em=now(),confirmado_por=NULL,confirmado_por_nome=v_col,atualizado_em=now() WHERE id=r.id RETURNING * INTO r;
  END IF;
  SELECT nome INTO v_unit FROM public.unidades WHERE id=r.unidade_id;
  RETURN jsonb_build_object('ok',true,'duplicado',v_dup,'confirmado_em',r.confirmado_em,'responsavel',coalesce(r.confirmado_por_nome,v_col),'unidade',v_unit,'aluno',r.aluno_nome);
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
END $function$;
REVOKE ALL ON FUNCTION public.nps_convite_confirmar(uuid,bigint,bigint,bigint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.nps_convite_confirmar(uuid,bigint,bigint,bigint) TO service_role;

CREATE OR REPLACE FUNCTION public.retencao_aniversario_confirmar(p_id uuid, p_telegram_user bigint, p_chat bigint, p_message bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
 r public.retencao_execucoes; v_user uuid; v_employee uuid; v_nome text; v_unit text;
 v_os text; v_count int; v_pi jsonb; v_dup boolean; v_col text;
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
 SELECT count(*) INTO v_count FROM public.telegram_funcionarios t JOIN public.cronograma_funcionarios e ON e.id=t.funcionario_id
 WHERE t.telegram_user_id=p_telegram_user AND t.status='conectado' AND e.unidade_id=r.unidade_id AND e.ativo AND e.nome='RECEPÇÃO'
 AND e.cargo IS NULL AND e.setor='recepcao_compartilhada' AND e.user_id IS NULL;
 IF v_count>1 THEN RETURN jsonb_build_object('ok',false,'erro','Identidade Telegram não comprovada.'); END IF;
 v_col:=CASE WHEN v_count=1 THEN 'RECEPÇÃO' END;
 IF v_col IS NULL AND NOT EXISTS(SELECT 1 FROM public.telegram_users WHERE telegram_user_id=p_telegram_user AND status='conectado') THEN v_col:='EQUIPE COMERCIAL'; END IF;
 IF v_col IS NOT NULL THEN
  SELECT count(*) INTO v_count FROM public.telegram_groups WHERE unidade_id=r.unidade_id AND group_type='comercial' AND status='conectado' AND telegram_chat_id IS NOT NULL;
  IF v_count<>1 OR NOT EXISTS(SELECT 1 FROM public.telegram_groups WHERE unidade_id=r.unidade_id AND group_type='comercial' AND status='conectado' AND telegram_chat_id=p_chat) THEN
   RETURN jsonb_build_object('ok',false,'erro','Grupo original inválido.'); END IF;
  v_dup:=r.confirmado_em IS NOT NULL;
  IF NOT v_dup THEN UPDATE public.retencao_execucoes SET confirmado_em=now(),confirmado_por=NULL,atualizado_em=now() WHERE id=r.id RETURNING * INTO r; END IF;
  SELECT nome INTO v_unit FROM public.unidades WHERE id=r.unidade_id;
  RETURN jsonb_build_object('ok',true,'duplicado',v_dup,'confirmado_em',r.confirmado_em,'confirmado_por',NULL,'responsavel',v_col,'unidade',v_unit,'aluno',r.aluno_nome);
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
END $function$;
REVOKE ALL ON FUNCTION public.retencao_aniversario_confirmar(uuid,bigint,bigint,bigint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.retencao_aniversario_confirmar(uuid,bigint,bigint,bigint) TO service_role;