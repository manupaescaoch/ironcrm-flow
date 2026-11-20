-- Administrador geral somente pela lista de identificadores (sem cair para "todos os administradores").
CREATE OR REPLACE FUNCTION public.seguranca_admin_geral(_uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT _uid IS NOT NULL
    AND public.has_role(_uid, 'admin')
    AND _uid = ANY (public.seguranca_config_lista('seguranca_admin_geral_ids'))
$$;

-- Lead duplicado: só revela o lead existente a quem pode ver aquela unidade; para os demais a
-- gravação segue e a regra de acesso da tabela recusa sem detalhes (sem nome, código ou existência).
CREATE OR REPLACE FUNCTION public.check_duplicate_lead()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  normalized_phone text;
  existing_lead record;
  v_papel text := coalesce(auth.role(), '');
  v_uid uuid := auth.uid();
BEGIN
  IF current_setting('app.bypass_permissions', true) = 'true' THEN
    RETURN NEW;
  END IF;

  IF v_papel IN ('anon', 'authenticated') AND NOT (
    v_uid IS NOT NULL
    AND (public.has_role(v_uid, 'admin') OR NEW.unidade_id IN (SELECT public.get_user_unidades(v_uid)))
    AND (NEW.unidade_id IS NULL OR NOT NEW.unidade_id = ANY (public.termo_unidades_bloqueadas()))
  ) THEN
    RETURN NEW;
  END IF;

  normalized_phone := public.canonical_phone(NEW.telefone);
  IF normalized_phone IS NULL OR normalized_phone = '' THEN
    RETURN NEW;
  END IF;

  SELECT id, nome, telefone, ativo INTO existing_lead
  FROM public.leads
  WHERE unidade_id IS NOT DISTINCT FROM NEW.unidade_id
    AND public.canonical_phone(telefone) = normalized_phone
    AND (TG_OP = 'INSERT' OR id != NEW.id)
  ORDER BY ativo DESC
  LIMIT 1;

  IF FOUND THEN
    RAISE EXCEPTION 'Lead duplicado detectado: já existe um lead (%) com este telefone nesta unidade. Lead existente: % - % - %',
      CASE WHEN existing_lead.ativo THEN 'ativo' ELSE 'inativo' END,
      existing_lead.nome, existing_lead.id,
      CASE WHEN existing_lead.ativo THEN 'ativo' ELSE 'inativo' END
      USING ERRCODE = 'unique_violation';
  END IF;
  RETURN NEW;
END $$;

-- Fila do Telegram: também recusas, ativação e alertas de segurança.
ALTER TABLE public.termo_notificacoes_telegram DROP CONSTRAINT termo_notificacoes_telegram_tipo_check;
ALTER TABLE public.termo_notificacoes_telegram ADD CONSTRAINT termo_notificacoes_telegram_tipo_check
  CHECK (tipo IN ('aceite', 'unidade_completa', 'recusa', 'ativacao', 'alerta'));

-- Ativação única: liga o aviso para todos e encerra as sessões uma só vez (religar nunca repete o encerramento).
CREATE OR REPLACE FUNCTION public.seguranca_ativar_aviso(_executor uuid, _ip text DEFAULT NULL, _ua text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_modo text; v_ja boolean; v_email text; v_res jsonb;
BEGIN
  IF _executor IS NULL OR NOT public.seguranca_admin_geral(_executor) THEN
    RAISE EXCEPTION 'somente_admin_geral' USING ERRCODE = '42501';
  END IF;
  SELECT lower(btrim(valor)) INTO v_modo FROM app_config WHERE chave = 'termo_pi_modo';
  v_modo := coalesce(v_modo, 'desligado');
  v_ja := EXISTS (SELECT 1 FROM seguranca_eventos WHERE tipo = 'sessoes_encerradas' AND detalhes ->> 'operacao' = 'encerramento_coletivo');
  IF v_modo = 'ativo' AND v_ja THEN
    RETURN jsonb_build_object('ja_ativo', true);
  END IF;

  UPDATE app_config SET valor = 'ativo', updated_at = now() WHERE chave = 'termo_pi_modo';
  IF NOT FOUND THEN INSERT INTO app_config (chave, valor) VALUES ('termo_pi_modo', 'ativo'); END IF;
  UPDATE app_config SET valor = '', updated_at = now() WHERE chave = 'termo_pi_usuarios_teste';

  SELECT email INTO v_email FROM auth.users WHERE id = _executor;
  INSERT INTO seguranca_eventos (tipo, severidade, origem, user_id, email, detalhes, ip, user_agent)
  VALUES ('aviso_ativado', 'alerta', 'servidor', _executor, v_email,
    jsonb_build_object('modo_anterior', v_modo, 'encerramento_ja_feito', v_ja), _ip, _ua);

  IF v_ja THEN
    RETURN jsonb_build_object('ja_ativo', false, 'reativado', true);
  END IF;
  v_res := public.seguranca_encerrar_sessoes(_executor, false, _ip, _ua);
  RETURN jsonb_build_object('ja_ativo', false, 'reativado', false, 'encerramento', v_res);
END $$;
REVOKE ALL ON FUNCTION public.seguranca_ativar_aviso(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.seguranca_ativar_aviso(uuid, text, text) TO service_role;