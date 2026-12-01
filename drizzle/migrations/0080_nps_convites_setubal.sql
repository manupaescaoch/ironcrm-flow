CREATE TABLE public.nps_convites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id uuid NOT NULL,
  lead_id uuid NOT NULL,
  competencia text NOT NULL CHECK (competencia ~ '^\d{4}-\d{2}$'),
  data_envio date NOT NULL,
  turno text NOT NULL CHECK (turno IN ('10:00','15:00')),
  prioridade text NOT NULL,
  aluno_nome text NOT NULL,
  telefone text,
  status text NOT NULL DEFAULT 'reservado' CHECK (status IN ('reservado','disponibilizado','incerto')),
  telegram_chat_id bigint,
  telegram_message_id bigint,
  confirmado_em timestamptz,
  confirmado_por uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now(),
  UNIQUE (unidade_id, lead_id, competencia)
);
CREATE INDEX nps_convites_unidade_comp_idx ON public.nps_convites (unidade_id, competencia);
CREATE TABLE public.nps_convites_turnos (
  unidade_id uuid NOT NULL,
  data_envio date NOT NULL,
  turno text NOT NULL,
  criado_em timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (unidade_id, data_envio, turno)
);
GRANT SELECT ON public.nps_convites, public.nps_convites_turnos TO authenticated;
GRANT ALL ON public.nps_convites, public.nps_convites_turnos TO service_role;
ALTER TABLE public.nps_convites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nps_convites_turnos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Unidade le convites NPS" ON public.nps_convites FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR EXISTS (SELECT 1 FROM public.user_unidades u WHERE u.user_id=auth.uid() AND u.unidade_id=nps_convites.unidade_id));
CREATE POLICY "Admin le turnos NPS" ON public.nps_convites_turnos FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'admin'));

CREATE OR REPLACE FUNCTION public.nps_convite_confirmar(p_id uuid, p_telegram_user bigint, p_chat bigint, p_message bigint)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','pg_temp' AS $$
DECLARE r public.nps_convites; v_user uuid; v_employee uuid; v_nome text; v_unit text; v_count int; v_pi jsonb; v_dup boolean;
BEGIN
 IF p_id IS NULL OR p_telegram_user IS NULL OR p_telegram_user<=0 OR p_chat IS NULL OR p_chat=0 OR p_message IS NULL OR p_message<=0 THEN
  RETURN jsonb_build_object('ok',false,'erro','Confirmação inválida.'); END IF;
 SELECT * INTO r FROM public.nps_convites WHERE id=p_id FOR UPDATE;
 IF NOT FOUND OR r.status<>'disponibilizado' OR r.telegram_chat_id IS DISTINCT FROM p_chat OR r.telegram_message_id IS DISTINCT FROM p_message THEN
  RETURN jsonb_build_object('ok',false,'erro','Aviso não reconhecido.'); END IF;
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
 IF v_nome IS NULL THEN SELECT nome INTO v_nome FROM public.user_profiles WHERE id=r.confirmado_por; END IF;
 SELECT nome INTO v_unit FROM public.unidades WHERE id=r.unidade_id;
 RETURN jsonb_build_object('ok',true,'duplicado',v_dup,'confirmado_em',r.confirmado_em,'responsavel',coalesce(v_nome,'RECEPÇÃO'),'unidade',v_unit,'aluno',r.aluno_nome);
END $$;
REVOKE ALL ON FUNCTION public.nps_convite_confirmar(uuid,bigint,bigint,bigint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.nps_convite_confirmar(uuid,bigint,bigint,bigint) TO service_role;

INSERT INTO public.app_config (chave, valor) VALUES ('nps_convites_ativacao',
 '{"unidades":{"00000000-0000-0000-0000-000000000000":"2026-12-01T15:20:00Z"},"datas":["2026-12-01","2026-12-03","2026-12-08","2026-12-10","2026-12-15","2026-12-17","2026-12-22","2026-12-29"]}')
ON CONFLICT (chave) DO UPDATE SET valor=EXCLUDED.valor;

SELECT cron.schedule('nps-convites-10h', '0 13 * * 2,4', $c$select net.http_post(
  url:='https://zspcdvtdgssabpqrybib.supabase.co/functions/v1/nps-convites',
  headers:=jsonb_build_object('Content-Type','application/json','x-cron-secret', public.get_cron_secret()),
  body:='{}'::jsonb)$c$);
SELECT cron.schedule('nps-convites-15h', '0 18 * * 2,4', $c$select net.http_post(
  url:='https://zspcdvtdgssabpqrybib.supabase.co/functions/v1/nps-convites',
  headers:=jsonb_build_object('Content-Type','application/json','x-cron-secret', public.get_cron_secret()),
  body:='{}'::jsonb)$c$);