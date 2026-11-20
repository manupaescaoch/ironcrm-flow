-- Aviso obrigatório de propriedade intelectual e segurança.
-- Ativação controlada por app_config.termo_pi_modo: 'desligado' (padrão, nada muda), 'teste' (só IDs em termo_pi_usuarios_teste) ou 'ativo'.
-- Administrador geral: app_config.seguranca_admin_geral_ids (lista de UUIDs); sem a chave, todos os administradores.

CREATE OR REPLACE FUNCTION public.seguranca_config_lista(_chave text)
RETURNS uuid[] LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(array_agg(x::uuid), '{}')
  FROM app_config c, unnest(string_to_array(regexp_replace(coalesce(c.valor, ''), '\s', '', 'g'), ',')) x
  WHERE c.chave = _chave
    AND x ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
$$;

CREATE OR REPLACE FUNCTION public.seguranca_admin_geral(_uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT _uid IS NOT NULL
    AND public.has_role(_uid, 'admin')
    AND (
      cardinality(public.seguranca_config_lista('seguranca_admin_geral_ids')) = 0
      OR _uid = ANY (public.seguranca_config_lista('seguranca_admin_geral_ids'))
    )
$$;

CREATE OR REPLACE FUNCTION public.seguranca_bloquear_alteracao()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  RAISE EXCEPTION 'Registro protegido: % não permitido em %', TG_OP, TG_TABLE_NAME USING ERRCODE = '42501';
END $$;

-- 1. Versões do termo
CREATE TABLE public.termos_versoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo text NOT NULL DEFAULT 'propriedade_intelectual',
  versao integer NOT NULL CHECK (versao > 0),
  titulo text NOT NULL,
  conteudo text NOT NULL,
  conteudo_hash text NOT NULL DEFAULT '',
  unidades_alvo uuid[] NOT NULL,
  ativo boolean NOT NULL DEFAULT false,
  publicado_em timestamptz NOT NULL DEFAULT now(),
  UNIQUE (codigo, versao)
);
GRANT SELECT ON public.termos_versoes TO authenticated;
GRANT ALL ON public.termos_versoes TO service_role;
ALTER TABLE public.termos_versoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY termos_versoes_admin_geral_le ON public.termos_versoes
  FOR SELECT TO authenticated USING (public.seguranca_admin_geral(auth.uid()));

CREATE OR REPLACE FUNCTION public.termos_versoes_proteger()
RETURNS trigger LANGUAGE plpgsql SET search_path = public, extensions AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.conteudo_hash := encode(extensions.digest(NEW.conteudo, 'sha256'), 'hex');
    NEW.publicado_em := now();
    RETURN NEW;
  END IF;
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Versões do termo não podem ser apagadas' USING ERRCODE = '42501';
  END IF;
  IF NEW.codigo IS DISTINCT FROM OLD.codigo OR NEW.versao IS DISTINCT FROM OLD.versao
     OR NEW.titulo IS DISTINCT FROM OLD.titulo OR NEW.conteudo IS DISTINCT FROM OLD.conteudo
     OR NEW.conteudo_hash IS DISTINCT FROM OLD.conteudo_hash OR NEW.unidades_alvo IS DISTINCT FROM OLD.unidades_alvo
     OR NEW.publicado_em IS DISTINCT FROM OLD.publicado_em THEN
    RAISE EXCEPTION 'O conteúdo de uma versão do termo não pode ser alterado; crie uma nova versão' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER termos_versoes_proteger BEFORE INSERT OR UPDATE OR DELETE ON public.termos_versoes
  FOR EACH ROW EXECUTE FUNCTION public.termos_versoes_proteger();
CREATE TRIGGER termos_versoes_sem_truncate BEFORE TRUNCATE ON public.termos_versoes
  FOR EACH STATEMENT EXECUTE FUNCTION public.seguranca_bloquear_alteracao();

-- 2. Aceites (evidência imutável)
CREATE TABLE public.termos_aceites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  termo_versao_id uuid NOT NULL REFERENCES public.termos_versoes(id),
  versao integer NOT NULL DEFAULT 0,
  titulo text NOT NULL DEFAULT '',
  conteudo text NOT NULL DEFAULT '',
  conteudo_hash text NOT NULL DEFAULT '',
  user_id uuid NOT NULL,
  nome text,
  email text,
  unidades_ids uuid[] NOT NULL DEFAULT '{}',
  unidades_nomes text[] NOT NULL DEFAULT '{}',
  aceito_em timestamptz NOT NULL DEFAULT now(),
  ip text,
  user_agent text,
  UNIQUE (termo_versao_id, user_id)
);
GRANT SELECT ON public.termos_aceites TO authenticated;
GRANT ALL ON public.termos_aceites TO service_role;
ALTER TABLE public.termos_aceites ENABLE ROW LEVEL SECURITY;
CREATE POLICY termos_aceites_admin_geral_le ON public.termos_aceites
  FOR SELECT TO authenticated USING (public.seguranca_admin_geral(auth.uid()));
CREATE INDEX termos_aceites_user_idx ON public.termos_aceites (user_id, aceito_em DESC);

CREATE OR REPLACE FUNCTION public.termos_aceites_preencher()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE v public.termos_versoes%ROWTYPE;
BEGIN
  SELECT * INTO v FROM public.termos_versoes WHERE id = NEW.termo_versao_id;
  IF v.id IS NULL THEN RAISE EXCEPTION 'Versão do termo inexistente'; END IF;
  NEW.versao := v.versao;
  NEW.titulo := v.titulo;
  NEW.conteudo := v.conteudo;
  NEW.conteudo_hash := v.conteudo_hash;
  NEW.aceito_em := now();
  RETURN NEW;
END $$;
CREATE TRIGGER termos_aceites_preencher BEFORE INSERT ON public.termos_aceites
  FOR EACH ROW EXECUTE FUNCTION public.termos_aceites_preencher();
CREATE TRIGGER termos_aceites_imutavel BEFORE UPDATE OR DELETE ON public.termos_aceites
  FOR EACH ROW EXECUTE FUNCTION public.seguranca_bloquear_alteracao();
CREATE TRIGGER termos_aceites_sem_truncate BEFORE TRUNCATE ON public.termos_aceites
  FOR EACH STATEMENT EXECUTE FUNCTION public.seguranca_bloquear_alteracao();

-- 3. Controles manuais de revogação/liberação (histórico; vale o mais recente por alvo)
CREATE TABLE public.seguranca_controles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  escopo text NOT NULL CHECK (escopo IN ('usuario', 'unidade')),
  alvo_user_id uuid,
  alvo_unidade_id uuid REFERENCES public.unidades(id),
  acao text NOT NULL CHECK (acao IN ('revogar', 'liberar')),
  motivo text,
  criado_por uuid NOT NULL,
  criado_em timestamptz NOT NULL DEFAULT now(),
  CHECK ((escopo = 'usuario' AND alvo_user_id IS NOT NULL AND alvo_unidade_id IS NULL)
      OR (escopo = 'unidade' AND alvo_unidade_id IS NOT NULL AND alvo_user_id IS NULL))
);
GRANT SELECT ON public.seguranca_controles TO authenticated;
GRANT ALL ON public.seguranca_controles TO service_role;
ALTER TABLE public.seguranca_controles ENABLE ROW LEVEL SECURITY;
CREATE POLICY seguranca_controles_admin_geral_le ON public.seguranca_controles
  FOR SELECT TO authenticated USING (public.seguranca_admin_geral(auth.uid()));
CREATE INDEX seguranca_controles_usuario_idx ON public.seguranca_controles (alvo_user_id, criado_em DESC) WHERE escopo = 'usuario';
CREATE INDEX seguranca_controles_unidade_idx ON public.seguranca_controles (alvo_unidade_id, criado_em DESC) WHERE escopo = 'unidade';

CREATE OR REPLACE FUNCTION public.seguranca_carimbar_criacao()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.criado_em := now();
  RETURN NEW;
END $$;
CREATE TRIGGER seguranca_controles_carimbo BEFORE INSERT ON public.seguranca_controles
  FOR EACH ROW EXECUTE FUNCTION public.seguranca_carimbar_criacao();
CREATE TRIGGER seguranca_controles_imutavel BEFORE UPDATE OR DELETE ON public.seguranca_controles
  FOR EACH ROW EXECUTE FUNCTION public.seguranca_bloquear_alteracao();
CREATE TRIGGER seguranca_controles_sem_truncate BEFORE TRUNCATE ON public.seguranca_controles
  FOR EACH STATEMENT EXECUTE FUNCTION public.seguranca_bloquear_alteracao();

-- 4. Eventos de segurança
CREATE TABLE public.seguranca_eventos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo text NOT NULL,
  severidade text NOT NULL DEFAULT 'info' CHECK (severidade IN ('info', 'alerta', 'critico')),
  origem text NOT NULL DEFAULT 'servidor' CHECK (origem IN ('servidor', 'navegador')),
  user_id uuid,
  email text,
  unidade_ref uuid,
  detalhes jsonb NOT NULL DEFAULT '{}'::jsonb,
  ip text,
  user_agent text,
  criado_em timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.seguranca_eventos TO authenticated;
GRANT ALL ON public.seguranca_eventos TO service_role;
ALTER TABLE public.seguranca_eventos ENABLE ROW LEVEL SECURITY;
CREATE POLICY seguranca_eventos_admin_geral_le ON public.seguranca_eventos
  FOR SELECT TO authenticated USING (public.seguranca_admin_geral(auth.uid()));
CREATE INDEX seguranca_eventos_criado_idx ON public.seguranca_eventos (criado_em DESC);
CREATE INDEX seguranca_eventos_usuario_idx ON public.seguranca_eventos (user_id, tipo, criado_em DESC);
CREATE TRIGGER seguranca_eventos_carimbo BEFORE INSERT ON public.seguranca_eventos
  FOR EACH ROW EXECUTE FUNCTION public.seguranca_carimbar_criacao();
CREATE TRIGGER seguranca_eventos_imutavel BEFORE UPDATE OR DELETE ON public.seguranca_eventos
  FOR EACH ROW EXECUTE FUNCTION public.seguranca_bloquear_alteracao();
CREATE TRIGGER seguranca_eventos_sem_truncate BEFORE TRUNCATE ON public.seguranca_eventos
  FOR EACH STATEMENT EXECUTE FUNCTION public.seguranca_bloquear_alteracao();

-- 5. Situação do usuário (fonte única para o aviso, o bloqueio no banco e o painel)
CREATE OR REPLACE FUNCTION public.termo_situacao(_uid uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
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
END $$;
REVOKE ALL ON FUNCTION public.termo_situacao(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.termo_situacao(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.termo_unidades_bloqueadas()
RETURNS uuid[] LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(ARRAY(SELECT jsonb_array_elements_text(public.termo_situacao(auth.uid()) -> 'bloqueadas')::uuid), '{}')
$$;
REVOKE ALL ON FUNCTION public.termo_unidades_bloqueadas() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.termo_unidades_bloqueadas() TO authenticated, service_role;

-- Situação da própria conta, com o texto do termo quando o aceite é exigido.
CREATE OR REPLACE FUNCTION public.termo_meu_status()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE s jsonb; t public.termos_versoes%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN RETURN NULL; END IF;
  s := public.termo_situacao(auth.uid());
  IF (s ->> 'exige_aceite')::boolean THEN
    SELECT * INTO t FROM termos_versoes WHERE id = (s ->> 'termo_versao_id')::uuid;
    s := s || jsonb_build_object('titulo', t.titulo, 'conteudo', t.conteudo);
  END IF;
  RETURN s - 'bloqueadas';
END $$;
REVOKE ALL ON FUNCTION public.termo_meu_status() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.termo_meu_status() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.seguranca_config_lista(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.seguranca_config_lista(text) TO service_role;
REVOKE ALL ON FUNCTION public.seguranca_admin_geral(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.seguranca_admin_geral(uuid) TO authenticated, service_role;

-- 6. Bloqueio no banco: enquanto o aceite estiver pendente (ou o acesso revogado), as linhas das
-- unidades bloqueadas ficam invisíveis e imutáveis para a conta. Política restritiva: só soma uma
-- condição às permissões atuais; com o aceite em dia, o acesso fica exatamente como antes.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'agente_atendimentos','agente_mensagens','agentes_atendimento','agentes_atendimento_versoes','anamneses_experimental',
    'btg_dda_conexoes','btg_dda_oauth_estados','cancelamento_solicitacoes','contas_pagar','contas_pagar_envios',
    'contas_pagar_telegram_docs','contato_execucoes','cronograma_atividades','cronograma_envios','cronograma_funcionarios',
    'encerramento_tecnico_historico','encerramento_tecnico_respostas','escala','estoque_interno','experimental_presenca_telegram',
    'folha_ajuda_parcelas','folha_auditoria','folha_colaboradores','folha_competencias','folha_contracheque_itens',
    'folha_contracheques','folha_importacao_tentativas','folha_lancamentos','folha_pagamentos','follow_ups',
    'forecast_cenarios','forecast_metas','forecast_premissas','forecast_realizado','forecast_semanal',
    'formulario_envios_log','formulario_lembretes','formulario_respostas','formularios','fornecedores',
    'fu_transicao_config','fu_transicao_eventos','fu_transicao_homologacoes','gestao_lancamentos_semanais','gestao_metas',
    'insumos','interacoes','investimentos_marketing','leads','movimentacoes_estoque',
    'nps_notificacoes_log','nps_respostas','ops_execucoes','pagamentos_mensais','relatorio_diario_comercial_respostas',
    'relatorio_gerencial_zn','reuniao_anexos','reuniao_comentarios','reunioes','reunioes_encaminhamentos',
    'rotina_execucoes','rotinas','tasks','telegram_groups','transacoes_bancarias_evo_os',
    'unidade_whatsapp_config','whatsapp_conversations','whatsapp_envios_log','whatsapp_messages'
  ] LOOP
    EXECUTE format(
      'CREATE POLICY termo_pi_bloqueio_unidade ON public.%I AS RESTRICTIVE FOR ALL TO authenticated '
      'USING (unidade_id IS NULL OR NOT (unidade_id = ANY ((SELECT public.termo_unidades_bloqueadas())::uuid[]))) '
      'WITH CHECK (unidade_id IS NULL OR NOT (unidade_id = ANY ((SELECT public.termo_unidades_bloqueadas())::uuid[])))', t);
  END LOOP;
END $$;