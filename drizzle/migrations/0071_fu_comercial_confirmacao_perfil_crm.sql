CREATE OR REPLACE FUNCTION public.fu_comercial_confirmar_transacional(p_fu uuid, p_actor uuid, p_lead uuid, p_unidade uuid, p_etapa text, p_telegram_user bigint, p_chat bigint, p_message bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE f public.follow_ups; v_at timestamptz; v_name text; hid uuid; h text; bytes bytea; v_count int; v_employee uuid; v_protection jsonb;
BEGIN
 IF p_unidade IS NULL OR p_unidade NOT IN ('f3d048da-31d7-48df-b1f1-7e2a809c9a9a','b4df0ba8-7fa8-4f28-8924-d5ce6a9b50c6') OR p_etapa IS NULL OR p_etapa NOT IN ('D+1','D+7','D+15') THEN RAISE EXCEPTION 'Categoria ou unidade não autorizada' USING ERRCODE='42501'; END IF;
 IF p_actor IS NULL OR p_telegram_user IS NULL OR p_chat IS NULL OR p_message IS NULL OR p_message<=0 THEN RAISE EXCEPTION 'Identidade inválida' USING ERRCODE='42501'; END IF;
 SELECT count(*) INTO v_count FROM public.telegram_users WHERE telegram_user_id=p_telegram_user AND status='conectado';
 IF v_count<>1 OR NOT EXISTS(SELECT 1 FROM public.telegram_users WHERE telegram_user_id=p_telegram_user AND user_id=p_actor AND status='conectado') THEN RAISE EXCEPTION 'Identidade Telegram não comprovada' USING ERRCODE='42501'; END IF;
 IF NOT EXISTS(SELECT 1 FROM auth.users WHERE id=p_actor AND (banned_until IS NULL OR banned_until<=now())) OR NOT EXISTS(SELECT 1 FROM public.user_unidades WHERE user_id=p_actor AND unidade_id=p_unidade) OR NOT(public.has_role(p_actor,'user') OR public.has_role(p_actor,'moderator')) THEN RAISE EXCEPTION 'Perfil ou unidade não autorizado' USING ERRCODE='42501'; END IF;
 -- CRM profile (role user/moderator), unit link and connected Telegram identity already proven above.
 -- An employee record is optional; when the account has an explicit record in this unit it must be active.
 IF EXISTS(SELECT 1 FROM public.cronograma_funcionarios e WHERE e.user_id=p_actor AND e.unidade_id=p_unidade)
 AND NOT EXISTS(SELECT 1 FROM public.cronograma_funcionarios e WHERE e.user_id=p_actor AND e.unidade_id=p_unidade AND e.ativo) THEN
  RAISE EXCEPTION 'Vínculo comercial inativo' USING ERRCODE='42501'; END IF;
 SELECT count(*),min(e.id::text)::uuid INTO v_count,v_employee FROM public.cronograma_funcionarios e WHERE e.unidade_id=p_unidade AND e.ativo AND nullif(trim(e.nome),'') IS NOT NULL AND (e.cargo='recepcao' OR e.setor='comercial') AND (e.user_id=p_actor OR (e.user_id IS NULL AND EXISTS(SELECT 1 FROM public.telegram_funcionarios t WHERE t.funcionario_id=e.id AND t.status='conectado' AND t.telegram_user_id=p_telegram_user)));
 IF v_count<>1 THEN v_employee:=NULL; END IF;
 v_protection:=public.termo_situacao(p_actor);
 IF v_protection IS NULL OR coalesce((v_protection->>'revogado')::boolean,true) OR jsonb_typeof(v_protection->'bloqueadas') IS DISTINCT FROM 'array' OR (v_protection->'bloqueadas') ? p_unidade::text THEN RAISE EXCEPTION 'Acesso à unidade não autorizado' USING ERRCODE='42501'; END IF;
 SELECT count(*) INTO v_count FROM public.telegram_groups WHERE unidade_id=p_unidade AND group_type='comercial' AND status='conectado' AND telegram_chat_id IS NOT NULL;
 IF v_count<>1 OR NOT EXISTS(SELECT 1 FROM public.telegram_groups WHERE unidade_id=p_unidade AND group_type='comercial' AND status='conectado' AND telegram_chat_id=p_chat) THEN RAISE EXCEPTION 'Grupo original inválido' USING ERRCODE='42501'; END IF;
 SELECT * INTO f FROM public.follow_ups WHERE id=p_fu FOR UPDATE;
 IF f.id IS NULL OR f.lead_id IS DISTINCT FROM p_lead OR f.unidade_id IS DISTINCT FROM p_unidade OR f.tipo IS DISTINCT FROM p_etapa THEN RAISE EXCEPTION 'Follow-up inválido' USING ERRCODE='22023'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.formulario_envios_log WHERE idempotency_key='fu-comercial-individual|'||p_unidade::text||'|'||p_fu::text AND resposta_id=p_fu AND unidade_id=p_unidade AND tipo_formulario='fu_comercial_individual' AND status='enviado' AND telegram_message_id=p_message AND destino_grupo_hash=encode(sha256(convert_to(p_chat::text,'UTF8')),'hex')) THEN RAISE EXCEPTION 'Mensagem original inválida' USING ERRCODE='42501'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.leads WHERE id=p_lead AND unidade_id=p_unidade AND ativo AND NOT is_matriculado AND NOT coalesce(pausado_fu,false) AND status_funil IS DISTINCT FROM 'perdido' AND status_funil IS DISTINCT FROM 'convertido') THEN RAISE EXCEPTION 'Aluno não elegível' USING ERRCODE='22023'; END IF;
 IF f.status NOT IN('pendente','concluido') OR(f.status='concluido' AND f.concluido_em IS NULL) THEN RAISE EXCEPTION 'Follow-up não confirmável' USING ERRCODE='22023'; END IF;
 v_at:=coalesce(f.concluido_em,now());
 bytes:=decode(substr(encode(sha256(convert_to('fu-confirmation:'||p_fu::text||':'||to_char(v_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),'UTF8')),'hex'),1,32),'hex');
 bytes:=set_byte(bytes,6,(get_byte(bytes,6)&15)|80);bytes:=set_byte(bytes,8,(get_byte(bytes,8)&63)|128); h:=encode(bytes,'hex');hid:=(substr(h,1,8)||'-'||substr(h,9,4)||'-'||substr(h,13,4)||'-'||substr(h,17,4)||'-'||substr(h,21,12))::uuid;
 IF f.status='concluido' THEN RETURN jsonb_build_object('row',to_jsonb(f),'alreadyConfirmed',true,'historyPending',NOT EXISTS(SELECT 1 FROM public.interacoes WHERE id=hid AND lead_id=p_lead AND unidade_id=p_unidade)); END IF;
 SELECT nome INTO v_name FROM public.cronograma_funcionarios WHERE id=v_employee;
 IF nullif(trim(v_name),'') IS NULL THEN SELECT upper(nullif(trim(raw_user_meta_data->>'full_name'),'')) INTO v_name FROM auth.users WHERE id=p_actor; END IF;
 v_name:=coalesce(nullif(trim(v_name),''),'USUÁRIO CRM');
 UPDATE public.follow_ups SET status='concluido',concluido_em=v_at,concluido_por=v_name WHERE id=p_fu RETURNING * INTO f;
 INSERT INTO public.interacoes(id,lead_id,unidade_id,tipo,descricao,data_interacao,atendido_por,created_by) VALUES(hid,p_lead,p_unidade,'Follow Up','Follow-up '||p_etapa||' realizado via WhatsApp',v_at,v_name,p_actor);
 RETURN jsonb_build_object('row',to_jsonb(f),'alreadyConfirmed',false,'historyPending',false,'historyId',hid);
END $function$;
REVOKE ALL ON FUNCTION public.fu_comercial_confirmar_transacional(uuid,uuid,uuid,uuid,text,bigint,bigint,bigint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fu_comercial_confirmar_transacional(uuid,uuid,uuid,uuid,text,bigint,bigint,bigint) TO service_role;