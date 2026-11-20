-- Encerramento coletivo (uma única vez) das sessões de quem é ligado às unidades do termo, com auditoria
-- em seguranca_eventos. Tokens emitidos antes do encerramento deixam de ver dados de unidade.

-- Uma só execução real: índice único sobre o evento do encerramento coletivo.
CREATE UNIQUE INDEX seguranca_eventos_encerramento_unico
  ON public.seguranca_eventos ((detalhes ->> 'operacao'))
  WHERE tipo = 'sessoes_encerradas' AND detalhes ->> 'operacao' = 'encerramento_coletivo';

-- Momento do último encerramento que alcançou a conta (null = nunca).
CREATE OR REPLACE FUNCTION public.seguranca_sessoes_encerradas_em(_uid uuid)
RETURNS timestamptz LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT max(criado_em) FROM seguranca_eventos
  WHERE tipo = 'sessoes_encerradas' AND _uid IS NOT NULL AND detalhes -> 'usuarios' ? _uid::text
$$;
REVOKE ALL ON FUNCTION public.seguranca_sessoes_encerradas_em(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.seguranca_sessoes_encerradas_em(uuid) TO service_role;

-- Verdadeiro quando o token da requisição foi emitido antes do encerramento que alcançou a conta.
CREATE OR REPLACE FUNCTION public.seguranca_sessao_encerrada()
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_em timestamptz; v_iat bigint;
BEGIN
  IF auth.uid() IS NULL THEN RETURN false; END IF;
  v_em := public.seguranca_sessoes_encerradas_em(auth.uid());
  IF v_em IS NULL THEN RETURN false; END IF;
  v_iat := nullif(auth.jwt() ->> 'iat', '')::bigint;
  RETURN v_iat IS NULL OR to_timestamp(v_iat) < date_trunc('second', v_em);
END $$;
REVOKE ALL ON FUNCTION public.seguranca_sessao_encerrada() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.seguranca_sessao_encerrada() TO authenticated, service_role;

-- Bloqueio no banco: token anterior ao encerramento não enxerga nenhuma unidade.
CREATE OR REPLACE FUNCTION public.termo_unidades_bloqueadas()
RETURNS uuid[] LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE WHEN public.seguranca_sessao_encerrada()
    THEN coalesce(ARRAY(SELECT id FROM unidades), '{}')
    ELSE coalesce(ARRAY(SELECT jsonb_array_elements_text(public.termo_situacao(auth.uid()) -> 'bloqueadas')::uuid), '{}')
  END
$$;
REVOKE ALL ON FUNCTION public.termo_unidades_bloqueadas() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.termo_unidades_bloqueadas() TO authenticated, service_role;

-- A tela usa este status para mandar a sessão antiga de volta ao login.
CREATE OR REPLACE FUNCTION public.termo_meu_status()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE s jsonb; t public.termos_versoes%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN RETURN NULL; END IF;
  IF public.seguranca_sessao_encerrada() THEN
    RETURN jsonb_build_object('sessao_encerrada', true, 'exige_aceite', false, 'revogado', false, 'admin_geral', false,
      'unidades_pendentes', '[]'::jsonb, 'unidades_revogadas', '[]'::jsonb);
  END IF;
  s := public.termo_situacao(auth.uid());
  IF (s ->> 'exige_aceite')::boolean THEN
    SELECT * INTO t FROM termos_versoes WHERE id = (s ->> 'termo_versao_id')::uuid;
    s := s || jsonb_build_object('titulo', t.titulo, 'conteudo', t.conteudo);
  END IF;
  RETURN (s - 'bloqueadas') || jsonb_build_object('sessao_encerrada', false);
END $$;
REVOKE ALL ON FUNCTION public.termo_meu_status() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.termo_meu_status() TO authenticated, service_role;

-- Encerramento coletivo. _simular = true só conta, sem alterar nada.
-- Real: modo 'ativo' = uma única vez (operação 'encerramento_coletivo');
-- modo 'teste' = só contas da lista de teste, sem consumir a execução real.
CREATE OR REPLACE FUNCTION public.seguranca_encerrar_sessoes(_executor uuid, _simular boolean, _ip text DEFAULT NULL, _ua text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_modo text;
  v_termo public.termos_versoes%ROWTYPE;
  v_geral uuid[];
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
  v_teste := coalesce(public.seguranca_config_lista('termo_pi_usuarios_teste'), '{}');
  v_ja := EXISTS (SELECT 1 FROM seguranca_eventos WHERE tipo = 'sessoes_encerradas' AND detalhes ->> 'operacao' = 'encerramento_coletivo');

  -- Simulação conta sempre o público real; execução no modo teste alcança só as contas de teste.
  SELECT coalesce(array_agg(DISTINCT uu.user_id), '{}') INTO v_usuarios
  FROM user_unidades uu
  WHERE uu.unidade_id = ANY (v_termo.unidades_alvo)
    AND NOT uu.user_id = ANY (v_geral)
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
    'usuarios_com_sessao_aberta', v_com_sessao, 'sessoes', v_sessoes);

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

  -- Auditoria primeiro: o índice único impede uma segunda execução real, mesmo simultânea.
  SELECT email INTO v_email FROM auth.users WHERE id = _executor;
  INSERT INTO seguranca_eventos (tipo, severidade, origem, user_id, email, detalhes, ip, user_agent)
  VALUES ('sessoes_encerradas', 'alerta', 'servidor', _executor, v_email,
    v_detalhes || jsonb_build_object('operacao', v_operacao, 'usuarios', to_jsonb(v_usuarios)), _ip, _ua);

  -- Encerra as sessões no servidor (tokens de renovação vinculados caem junto).
  DELETE FROM auth.sessions WHERE user_id = ANY (v_usuarios);
  GET DIAGNOSTICS v_removidas = ROW_COUNT;
  DELETE FROM auth.refresh_tokens WHERE session_id IS NULL AND user_id = ANY (ARRAY(SELECT x::text FROM unnest(v_usuarios) x));
  GET DIAGNOSTICS v_legados = ROW_COUNT;

  RETURN v_detalhes || jsonb_build_object('simulacao', false, 'operacao', v_operacao,
    'sessoes_encerradas', v_removidas, 'tokens_avulsos_removidos', v_legados, 'executado_em', now());
END $$;
REVOKE ALL ON FUNCTION public.seguranca_encerrar_sessoes(uuid, boolean, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.seguranca_encerrar_sessoes(uuid, boolean, text, text) TO service_role;
