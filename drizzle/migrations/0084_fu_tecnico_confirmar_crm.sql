CREATE OR REPLACE FUNCTION public.fu_tecnico_confirmar_crm(p_task uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE t public.tasks; l public.leads; v_user uuid := auth.uid(); v_nome text;
BEGIN
 IF v_user IS NULL THEN RETURN jsonb_build_object('ok',false,'erro','Sessão inválida.'); END IF;
 SELECT * INTO t FROM public.tasks WHERE id=p_task FOR UPDATE;
 IF t.id IS NULL OR t.fu_tecnico_etapa IS NULL THEN RETURN jsonb_build_object('ok',false,'erro','Tarefa não encontrada.'); END IF;
 IF NOT (public.has_role(v_user,'admin') OR (EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=v_user AND role::text IN ('gerente','coordenador'))
   AND EXISTS(SELECT 1 FROM public.user_unidades WHERE user_id=v_user AND unidade_id=t.unidade_id))) THEN
  RETURN jsonb_build_object('ok',false,'erro','Sem permissão nesta unidade.'); END IF;
 IF NOT public.fu_confirmador_liberado(v_user, t.unidade_id) THEN RETURN jsonb_build_object('ok',false,'erro','Conta suspensa ou termo de PI não aceito.'); END IF;
 SELECT * INTO l FROM public.leads WHERE id=t.fu_tecnico_lead_id;
 IF t.fu_tecnico_status IN ('concluido','dispensado','cancelado') OR l.ativo IS DISTINCT FROM true OR l.is_matriculado IS DISTINCT FROM true OR l.unidade_id IS DISTINCT FROM t.unidade_id THEN
  RETURN jsonb_build_object('ok',false,'erro','Acompanhamento encerrado ou matrícula inativa.'); END IF;
 IF t.fu_tecnico_confirmado_em IS NOT NULL THEN RETURN jsonb_build_object('ok',true,'duplicado',true,'responsavel',t.fu_tecnico_confirmado_nome); END IF;
 SELECT nome INTO v_nome FROM public.cronograma_funcionarios WHERE user_id=v_user AND unidade_id=t.unidade_id AND ativo ORDER BY id LIMIT 1;
 IF v_nome IS NULL THEN SELECT coalesce(raw_user_meta_data->>'nome', raw_user_meta_data->>'full_name', split_part(email,'@',1)) INTO v_nome FROM auth.users WHERE id=v_user; END IF;
 UPDATE public.tasks SET fu_tecnico_confirmado_em=now(), fu_tecnico_confirmado_por=v_user, fu_tecnico_confirmado_nome=v_nome WHERE id=t.id;
 RETURN jsonb_build_object('ok',true,'duplicado',false,'responsavel',v_nome);
END $$;

CREATE OR REPLACE FUNCTION public.fu_tecnico_reagendar_crm(p_task uuid, p_dia date)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE t public.tasks; v_user uuid := auth.uid();
BEGIN
 IF v_user IS NULL OR p_dia IS NULL OR p_dia < (now() AT TIME ZONE 'America/Recife')::date THEN RETURN jsonb_build_object('ok',false,'erro','Data inválida.'); END IF;
 SELECT * INTO t FROM public.tasks WHERE id=p_task FOR UPDATE;
 IF t.id IS NULL OR t.fu_tecnico_etapa IS NULL OR t.fu_tecnico_confirmado_em IS NOT NULL THEN RETURN jsonb_build_object('ok',false,'erro','Tarefa não disponível.'); END IF;
 IF NOT (public.has_role(v_user,'admin') OR (EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=v_user AND role::text IN ('gerente','coordenador'))
   AND EXISTS(SELECT 1 FROM public.user_unidades WHERE user_id=v_user AND unidade_id=t.unidade_id))) THEN
  RETURN jsonb_build_object('ok',false,'erro','Sem permissão nesta unidade.'); END IF;
 UPDATE public.tasks SET prazo=p_dia WHERE id=t.id;
 RETURN jsonb_build_object('ok',true);
END $$;

REVOKE ALL ON FUNCTION public.fu_tecnico_confirmar_crm(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.fu_tecnico_reagendar_crm(uuid, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fu_tecnico_confirmar_crm(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.fu_tecnico_reagendar_crm(uuid, date) TO authenticated;