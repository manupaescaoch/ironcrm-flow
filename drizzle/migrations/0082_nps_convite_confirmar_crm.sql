ALTER TABLE public.nps_convites ADD COLUMN IF NOT EXISTS confirmado_por_nome text;
CREATE OR REPLACE FUNCTION public.nps_convite_confirmar_crm(p_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','pg_temp' AS $$
DECLARE r public.nps_convites; v_user uuid := auth.uid(); v_nome text; v_dup boolean;
BEGIN
 IF v_user IS NULL OR p_id IS NULL THEN RETURN jsonb_build_object('ok',false,'erro','Sessão inválida.'); END IF;
 SELECT * INTO r FROM public.nps_convites WHERE id=p_id FOR UPDATE;
 IF NOT FOUND OR r.status<>'disponibilizado' THEN RETURN jsonb_build_object('ok',false,'erro','Convite não encontrado.'); END IF;
 IF NOT (public.has_role(v_user,'admin') OR (EXISTS(SELECT 1 FROM public.user_unidades WHERE user_id=v_user AND unidade_id=r.unidade_id)
   AND (public.has_role(v_user,'user') OR public.has_role(v_user,'moderator')))) THEN
  RETURN jsonb_build_object('ok',false,'erro','Sem acesso a esta unidade.'); END IF;
 v_dup := r.confirmado_em IS NOT NULL;
 IF NOT v_dup THEN
  SELECT nome INTO v_nome FROM public.cronograma_funcionarios WHERE user_id=v_user AND unidade_id=r.unidade_id AND ativo ORDER BY id LIMIT 1;
  IF v_nome IS NULL THEN SELECT coalesce(raw_user_meta_data->>'nome', raw_user_meta_data->>'full_name', split_part(email,'@',1)) INTO v_nome FROM auth.users WHERE id=v_user; END IF;
  UPDATE public.nps_convites SET confirmado_em=now(), confirmado_por=v_user, confirmado_por_nome=v_nome, atualizado_em=now() WHERE id=r.id RETURNING * INTO r;
 END IF;
 RETURN jsonb_build_object('ok',true,'duplicado',v_dup,'responsavel',coalesce(r.confirmado_por_nome,'Equipe'));
END $$;
REVOKE ALL ON FUNCTION public.nps_convite_confirmar_crm(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.nps_convite_confirmar_crm(uuid) TO authenticated, service_role;