-- Candidato aditivo: aplicar apenas na implantação coordenada com EVO OS.
CREATE TABLE public.indicacoes_conferencias (
  sincronizacao_id uuid PRIMARY KEY,
  unidade_id uuid NOT NULL REFERENCES public.unidades(id),
  status text NOT NULL CHECK (status IN ('sucesso', 'falha')),
  conferido_em timestamptz,
  valido_ate timestamptz,
  resultados jsonb NOT NULL DEFAULT '[]'::jsonb,
  motivo text,
  recebida_em timestamptz NOT NULL DEFAULT clock_timestamp(),
  evento jsonb NOT NULL
);
GRANT SELECT ON public.indicacoes_conferencias TO authenticated;
GRANT ALL ON public.indicacoes_conferencias TO service_role;
ALTER TABLE public.indicacoes_conferencias ENABLE ROW LEVEL SECURITY;
CREATE POLICY indicacoes_conferencias_unidade ON public.indicacoes_conferencias FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR EXISTS (SELECT 1 FROM public.user_unidades u WHERE u.user_id = auth.uid() AND u.unidade_id = indicacoes_conferencias.unidade_id));
CREATE POLICY indicacoes_conferencias_termo ON public.indicacoes_conferencias AS RESTRICTIVE FOR SELECT TO authenticated
USING (NOT unidade_id = ANY(public.termo_unidades_bloqueadas()));
CREATE INDEX indicacoes_conferencias_ultima ON public.indicacoes_conferencias (unidade_id, recebida_em DESC);
CREATE INDEX indicacoes_conferencias_sucesso ON public.indicacoes_conferencias (unidade_id, conferido_em DESC) WHERE status = 'sucesso';
CREATE TRIGGER indicacoes_conferencias_imutavel BEFORE UPDATE OR DELETE ON public.indicacoes_conferencias
FOR EACH ROW EXECUTE FUNCTION public.seguranca_bloquear_alteracao();
CREATE TRIGGER indicacoes_conferencias_sem_truncate BEFORE TRUNCATE ON public.indicacoes_conferencias
FOR EACH STATEMENT EXECUTE FUNCTION public.seguranca_bloquear_alteracao();

CREATE OR REPLACE FUNCTION public.indicacoes_receber_conferencia(_evento jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE unidade uuid; sid uuid; anterior jsonb; r jsonb; i jsonb; conferido timestamptz;
BEGIN
  IF coalesce(auth.role(), '') <> 'service_role' THEN RAISE EXCEPTION 'servico_obrigatorio' USING ERRCODE = '42501'; END IF;
  unidade := (_evento->>'unidade_id')::uuid; sid := (_evento->>'sincronizacao_id')::uuid;
  IF NOT EXISTS (SELECT 1 FROM unidades WHERE id = unidade AND ativo) THEN RAISE EXCEPTION 'unidade_invalida' USING ERRCODE = '22023'; END IF;
  -- Uma conferência por vez por unidade; retries idênticos não criam novo histórico.
  PERFORM pg_advisory_xact_lock(hashtextextended('indicacoes:' || unidade::text, 0));
  SELECT evento INTO anterior FROM indicacoes_conferencias WHERE sincronizacao_id = sid;
  IF FOUND THEN
    IF anterior IS DISTINCT FROM _evento THEN RAISE EXCEPTION 'id_reutilizado' USING ERRCODE = '23505'; END IF;
    RETURN jsonb_build_object('ok', true, 'duplicada', true);
  END IF;
  IF _evento->>'status' = 'sucesso' THEN
    conferido := (_evento->>'conferido_em')::timestamptz;
    IF conferido > clock_timestamp() OR (_evento->>'valido_ate')::timestamptz <= conferido THEN RAISE EXCEPTION 'datas_invalidas' USING ERRCODE = '22023'; END IF;
    IF EXISTS (SELECT 1 FROM indicacoes_conferencias WHERE unidade_id = unidade AND status = 'sucesso' AND conferido_em >= conferido) THEN
      RAISE EXCEPTION 'conferencia_antiga' USING ERRCODE = '22023';
    END IF;
    FOR r IN SELECT value FROM jsonb_array_elements(_evento->'resultados') LOOP
      IF NOT EXISTS (SELECT 1 FROM leads WHERE id = (r->>'indicador_lead_id')::uuid AND unidade_id = unidade) THEN RAISE EXCEPTION 'indicador_invalido' USING ERRCODE = '22023'; END IF;
      FOR i IN SELECT value FROM jsonb_array_elements(r->'indicados') LOOP
        IF NOT EXISTS (SELECT 1 FROM interacoes x JOIN leads l ON l.id = x.lead_id
          WHERE x.id = (i->>'interacao_id')::uuid AND x.lead_id = (i->>'lead_indicado_id')::uuid
          AND x.indicador_lead_id = (r->>'indicador_lead_id')::uuid AND x.unidade_id = unidade AND l.unidade_id = unidade AND x.fechou_matricula) THEN
          RAISE EXCEPTION 'vinculo_invalido' USING ERRCODE = '22023';
        END IF;
      END LOOP;
    END LOOP;
    -- Snapshot completo: uma indicação vinculada não pode sumir em silêncio.
    IF EXISTS (
      SELECT 1 FROM interacoes x WHERE x.unidade_id = unidade AND x.indicador_lead_id IS NOT NULL AND x.fechou_matricula
      AND NOT EXISTS (
        SELECT 1 FROM jsonb_array_elements(_evento->'resultados') AS grupo(valor),
          jsonb_array_elements(grupo.valor->'indicados') AS item(valor)
        WHERE (grupo.valor->>'indicador_lead_id')::uuid = x.indicador_lead_id AND (item.valor->>'interacao_id')::uuid = x.id
      )
    ) THEN RAISE EXCEPTION 'conferencia_incompleta' USING ERRCODE = '22023'; END IF;
  ELSIF _evento->>'status' <> 'falha' THEN RAISE EXCEPTION 'status_invalido' USING ERRCODE = '22023'; END IF;
  INSERT INTO indicacoes_conferencias(sincronizacao_id, unidade_id, status, conferido_em, valido_ate, resultados, motivo, evento)
  VALUES (sid, unidade, _evento->>'status', conferido, (_evento->>'valido_ate')::timestamptz, coalesce(_evento->'resultados', '[]'), _evento->>'motivo', _evento);
  RETURN jsonb_build_object('ok', true, 'duplicada', false);
END $$;
REVOKE ALL ON FUNCTION public.indicacoes_receber_conferencia(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.indicacoes_receber_conferencia(jsonb) TO service_role;
