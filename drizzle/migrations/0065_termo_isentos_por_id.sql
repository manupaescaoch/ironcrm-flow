-- Isentos do aceite: lista de UUIDs em app_config.termo_pi_isentos_ids (sem a chave = ninguém).
CREATE OR REPLACE FUNCTION public.termo_isento(_uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT _uid IS NOT NULL AND _uid = ANY (public.seguranca_config_lista('termo_pi_isentos_ids'))
$$;
REVOKE ALL ON FUNCTION public.termo_isento(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.termo_isento(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.termo_situacao(_uid uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_modo text;
  v_admin boolean;
  v_isento boolean;
  v_unidades uuid[];
  v_rev_usuario boolean := false;
  v_rev_unidades uuid[];
  v_termo public.termos_versoes%ROWTYPE;
  v_aplica boolean;
  v_aceito timestamptz;
  v_pend uuid[] := '{}';
  v_bloq uuid[] := '{}';
BEGIN
  IF _uid IS NULL THEN
    RETURN jsonb_build_object('admin_geral', false, 'isento', false, 'exige_aceite', false, 'revogado', false,
      'unidades_pendentes', '[]'::jsonb, 'unidades_revogadas', '[]'::jsonb, 'bloqueadas', '[]'::jsonb);
  END IF;

  SELECT lower(btrim(valor)) INTO v_modo FROM app_config WHERE chave = 'termo_pi_modo';
  v_modo := coalesce(v_modo, 'desligado');
  v_admin := public.seguranca_admin_geral(_uid);
  v_isento := public.termo_isento(_uid);
  SELECT coalesce(array_agg(unidade_id), '{}') INTO v_unidades FROM user_unidades WHERE user_id = _uid;
  IF public.has_role(_uid, 'admin') THEN
    SELECT coalesce(array_agg(id), '{}') INTO v_unidades FROM unidades;
  END IF;

  v_aplica := v_modo = 'ativo' OR (v_modo = 'teste' AND _uid = ANY (public.seguranca_config_lista('termo_pi_usuarios_teste')));

  IF v_aplica AND NOT v_admin THEN
    SELECT (acao = 'revogar') INTO v_rev_usuario FROM seguranca_controles
      WHERE escopo = 'usuario' AND alvo_user_id = _uid ORDER BY criado_em DESC, id DESC LIMIT 1;
    v_rev_usuario := coalesce(v_rev_usuario, false);

    SELECT coalesce(array_agg(s.alvo_unidade_id), '{}') INTO v_rev_unidades FROM (
      SELECT DISTINCT ON (alvo_unidade_id) alvo_unidade_id, acao FROM seguranca_controles
      WHERE escopo = 'unidade' ORDER BY alvo_unidade_id, criado_em DESC, id DESC
    ) s WHERE s.acao = 'revogar';

    -- Isento: nunca fica pendente de aceite (suspensões manuais continuam valendo).
    IF NOT v_isento THEN
      SELECT * INTO v_termo FROM termos_versoes
        WHERE ativo AND codigo = 'propriedade_intelectual' ORDER BY versao DESC LIMIT 1;
      IF v_termo.id IS NOT NULL THEN
        SELECT aceito_em INTO v_aceito FROM termos_aceites WHERE termo_versao_id = v_termo.id AND user_id = _uid;
        IF v_aceito IS NULL THEN
          SELECT coalesce(array_agg(u), '{}') INTO v_pend FROM unnest(v_unidades) u WHERE u = ANY (v_termo.unidades_alvo);
        END IF;
      END IF;
    END IF;

    IF v_rev_usuario THEN
      SELECT coalesce(array_agg(id), '{}') INTO v_bloq FROM unidades;
    ELSE
      SELECT coalesce(array_agg(DISTINCT x), '{}') INTO v_bloq FROM unnest(v_pend || coalesce(v_rev_unidades, '{}')) x;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'admin_geral', v_admin,
    'isento', v_isento,
    'modo', v_modo,
    'exige_aceite', cardinality(v_pend) > 0 AND NOT v_rev_usuario,
    'revogado', v_rev_usuario OR (cardinality(v_unidades) > 0 AND v_unidades <@ v_bloq AND cardinality(v_pend) = 0),
    'termo_versao_id', CASE WHEN cardinality(v_pend) > 0 THEN v_termo.id END,
    'versao', CASE WHEN cardinality(v_pend) > 0 THEN v_termo.versao END,
    'aceito_em', v_aceito,
    'unidades_pendentes', to_jsonb(v_pend),
    'unidades_revogadas', to_jsonb(ARRAY(SELECT x FROM unnest(v_bloq) x WHERE x = ANY (v_unidades) AND NOT x = ANY (v_pend))),
    'bloqueadas', to_jsonb(v_bloq)
  );
END $function$;

-- Contagem por unidade sem administrador geral e sem isentos.
CREATE OR REPLACE FUNCTION public.termo_resumo_unidades(_termo uuid, _unidades uuid[])
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object(
      'id', x.id, 'nome', x.nome, 'ativos', x.ativos, 'aceitos', x.aceitos, 'pendentes', x.ativos - x.aceitos
    ) ORDER BY x.nome), '[]'::jsonb)
  FROM (
    SELECT un.id, un.nome, count(DISTINCT uu.user_id) AS ativos,
      count(DISTINCT uu.user_id) FILTER (WHERE EXISTS (
        SELECT 1 FROM termos_aceites ta WHERE ta.termo_versao_id = _termo AND ta.user_id = uu.user_id)) AS aceitos
    FROM unidades un
    JOIN user_unidades uu ON uu.unidade_id = un.id
    JOIN auth.users au ON au.id = uu.user_id
    WHERE un.id = ANY (_unidades)
      AND EXISTS (SELECT 1 FROM user_roles r WHERE r.user_id = uu.user_id)
      AND NOT uu.user_id = ANY (coalesce(public.seguranca_config_lista('seguranca_admin_geral_ids'), '{}'))
      AND NOT uu.user_id = ANY (coalesce(public.seguranca_config_lista('termo_pi_isentos_ids'), '{}'))
      AND (au.banned_until IS NULL OR au.banned_until < now())
      AND au.deleted_at IS NULL
      AND coalesce((SELECT c.acao FROM seguranca_controles c
                    WHERE c.escopo = 'usuario' AND c.alvo_user_id = uu.user_id
                    ORDER BY c.criado_em DESC, c.id DESC LIMIT 1), 'liberar') <> 'revogar'
    GROUP BY un.id, un.nome
  ) x
$$;
REVOKE ALL ON FUNCTION public.termo_resumo_unidades(uuid, uuid[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.termo_resumo_unidades(uuid, uuid[]) TO service_role;

-- Encerramento coletivo: administrador geral e isentos mantêm as sessões.
CREATE OR REPLACE FUNCTION public.seguranca_encerrar_sessoes(_executor uuid, _simular boolean, _ip text DEFAULT NULL, _ua text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_modo text;
  v_termo public.termos_versoes%ROWTYPE;
  v_geral uuid[];
  v_isentos uuid[];
  v_teste uuid[];
  v_usuarios uuid[];
  v_por_unidade jsonb;
  v_sessoes integer;
  v_com_sessao integer;
  v_outras integer;
  v_operacao text;
  v_detalhes jsonb;
  v_ja boolean;
  v_email text;
  v_removidas integer := 0;
  v_legados integer := 0;
BEGIN
  IF _executor IS NULL OR NOT public.seguranca_admin_geral(_executor) THEN
    RAISE EXCEPTION 'somente_admin_geral' USING ERRCODE = '42501';
  END IF;
  SELECT lower(btrim(valor)) INTO v_modo FROM app_config WHERE chave = 'termo_pi_modo';
  v_modo := coalesce(v_modo, 'desligado');
  SELECT * INTO v_termo FROM termos_versoes WHERE ativo AND codigo = 'propriedade_intelectual' ORDER BY versao DESC LIMIT 1;
  IF v_termo.id IS NULL THEN RAISE EXCEPTION 'termo_inexistente' USING ERRCODE = 'P0001'; END IF;

  v_geral := coalesce(public.seguranca_config_lista('seguranca_admin_geral_ids'), '{}') || ARRAY[_executor];
  v_isentos := coalesce(public.seguranca_config_lista('termo_pi_isentos_ids'), '{}');
  v_teste := coalesce(public.seguranca_config_lista('termo_pi_usuarios_teste'), '{}');
  v_ja := EXISTS (SELECT 1 FROM seguranca_eventos WHERE tipo = 'sessoes_encerradas' AND detalhes ->> 'operacao' = 'encerramento_coletivo');

  SELECT coalesce(array_agg(DISTINCT uu.user_id), '{}') INTO v_usuarios
  FROM user_unidades uu
  WHERE uu.unidade_id = ANY (v_termo.unidades_alvo)
    AND NOT uu.user_id = ANY (v_geral)
    AND NOT uu.user_id = ANY (v_isentos)
    AND (_simular OR v_modo = 'ativo' OR uu.user_id = ANY (v_teste));

  SELECT coalesce(jsonb_agg(jsonb_build_object('id', un.id, 'nome', un.nome, 'usuarios', x.n, 'tambem_em_outras', x.o) ORDER BY un.nome), '[]')
  INTO v_por_unidade
  FROM (
    SELECT uu.unidade_id, count(DISTINCT uu.user_id) AS n,
      count(DISTINCT uu.user_id) FILTER (WHERE EXISTS (
        SELECT 1 FROM user_unidades o WHERE o.user_id = uu.user_id AND NOT o.unidade_id = ANY (v_termo.unidades_alvo))) AS o
    FROM user_unidades uu
    WHERE uu.user_id = ANY (v_usuarios) AND uu.unidade_id = ANY (v_termo.unidades_alvo)
    GROUP BY uu.unidade_id
  ) x JOIN unidades un ON un.id = x.unidade_id;

  SELECT count(*), count(DISTINCT user_id) INTO v_sessoes, v_com_sessao FROM auth.sessions WHERE user_id = ANY (v_usuarios);
  SELECT count(*) INTO v_outras FROM unnest(v_usuarios) u
    WHERE EXISTS (SELECT 1 FROM user_unidades o WHERE o.user_id = u AND NOT o.unidade_id = ANY (v_termo.unidades_alvo));

  v_detalhes := jsonb_build_object(
    'termo_versao_id', v_termo.id, 'versao', v_termo.versao, 'modo', v_modo,
    'unidades', v_por_unidade, 'total_usuarios', cardinality(v_usuarios),
    'usuarios_tambem_em_outras_unidades', v_outras,
    'usuarios_com_sessao_aberta', v_com_sessao, 'sessoes', v_sessoes,
    'isentos', to_jsonb(v_isentos));

  IF _simular THEN
    RETURN v_detalhes || jsonb_build_object('simulacao', true, 'ja_executado', v_ja, 'pode_executar', v_modo = 'ativo' AND NOT v_ja);
  END IF;

  IF v_modo = 'ativo' THEN
    IF v_ja THEN RAISE EXCEPTION 'ja_executado' USING ERRCODE = 'P0001'; END IF;
    v_operacao := 'encerramento_coletivo';
  ELSIF v_modo = 'teste' THEN
    IF cardinality(v_usuarios) = 0 THEN RAISE EXCEPTION 'nenhum_usuario_de_teste' USING ERRCODE = 'P0001'; END IF;
    v_operacao := 'teste';
  ELSE
    RAISE EXCEPTION 'aviso_desligado' USING ERRCODE = 'P0001';
  END IF;

  SELECT email INTO v_email FROM auth.users WHERE id = _executor;
  INSERT INTO seguranca_eventos (tipo, severidade, origem, user_id, email, detalhes, ip, user_agent)
  VALUES ('sessoes_encerradas', 'alerta', 'servidor', _executor, v_email,
    v_detalhes || jsonb_build_object('operacao', v_operacao, 'usuarios', to_jsonb(v_usuarios)), _ip, _ua);

  DELETE FROM auth.sessions WHERE user_id = ANY (v_usuarios);
  GET DIAGNOSTICS v_removidas = ROW_COUNT;
  DELETE FROM auth.refresh_tokens WHERE session_id IS NULL AND user_id = ANY (ARRAY(SELECT x::text FROM unnest(v_usuarios) x));
  GET DIAGNOSTICS v_legados = ROW_COUNT;

  RETURN v_detalhes || jsonb_build_object('simulacao', false, 'operacao', v_operacao,
    'sessoes_encerradas', v_removidas, 'tokens_avulsos_removidos', v_legados, 'executado_em', now());
END $$;
REVOKE ALL ON FUNCTION public.seguranca_encerrar_sessoes(uuid, boolean, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.seguranca_encerrar_sessoes(uuid, boolean, text, text) TO service_role;