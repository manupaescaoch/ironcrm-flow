CREATE OR REPLACE FUNCTION public.termo_situacao(_uid uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_modo text;
  v_admin boolean;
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
    RETURN jsonb_build_object('admin_geral', false, 'exige_aceite', false, 'revogado', false,
      'unidades_pendentes', '[]'::jsonb, 'unidades_revogadas', '[]'::jsonb, 'bloqueadas', '[]'::jsonb);
  END IF;

  SELECT lower(btrim(valor)) INTO v_modo FROM app_config WHERE chave = 'termo_pi_modo';
  v_modo := coalesce(v_modo, 'desligado');
  v_admin := public.seguranca_admin_geral(_uid);
  SELECT coalesce(array_agg(unidade_id), '{}') INTO v_unidades FROM user_unidades WHERE user_id = _uid;
  -- Administrador enxerga todas as unidades, então precisa aceitar por todas as unidades do aviso.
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

    SELECT * INTO v_termo FROM termos_versoes
      WHERE ativo AND codigo = 'propriedade_intelectual' ORDER BY versao DESC LIMIT 1;
    IF v_termo.id IS NOT NULL THEN
      SELECT aceito_em INTO v_aceito FROM termos_aceites WHERE termo_versao_id = v_termo.id AND user_id = _uid;
      IF v_aceito IS NULL THEN
        SELECT coalesce(array_agg(u), '{}') INTO v_pend FROM unnest(v_unidades) u WHERE u = ANY (v_termo.unidades_alvo);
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