CREATE FUNCTION public.indicacoes_fase5_pode_ler(p_unidade_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
 SELECT auth.uid() IS NOT NULL
 AND p_unidade_id = '00000000-0000-0000-0000-000000000000'::uuid
 AND EXISTS (SELECT 1 FROM public.unidades WHERE id=p_unidade_id AND ativo=true)
 AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=auth.uid())
 AND public.user_has_unidade_access(auth.uid(),p_unidade_id)
 AND NOT (p_unidade_id = ANY(public.termo_unidades_bloqueadas()))
 AND NOT EXISTS (SELECT 1 FROM public.user_paginas_permitidas WHERE user_id=auth.uid() AND NOT ('/indicacoes'=ANY(paginas)));
$$;
REVOKE ALL ON FUNCTION public.indicacoes_fase5_pode_ler(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.indicacoes_fase5_pode_ler(uuid) TO authenticated, service_role;
CREATE FUNCTION public.indicacoes_cadastro(p_unidade_id uuid, p_de integer DEFAULT 0, p_ate integer DEFAULT 999)
RETURNS TABLE(evo_id bigint,nome text,status text,sincronizado_em timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
BEGIN
 IF NOT public.indicacoes_fase5_pode_ler(p_unidade_id) THEN RAISE EXCEPTION 'unidade_nao_autorizada' USING ERRCODE='42501'; END IF;
 IF p_de IS NULL OR p_ate IS NULL OR p_de<0 OR p_ate<p_de OR p_ate-p_de>999 THEN RAISE EXCEPTION 'paginacao_invalida' USING ERRCODE='22023'; END IF;
 RETURN QUERY SELECT e.evo_id,e.nome,e.status,e.sincronizado_em FROM public.evo_alunos_espelho e WHERE e.unidade_id=p_unidade_id ORDER BY e.nome,e.evo_id OFFSET p_de LIMIT p_ate-p_de+1;
END; $$;
REVOKE ALL ON FUNCTION public.indicacoes_cadastro(uuid,integer,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.indicacoes_cadastro(uuid,integer,integer) TO authenticated,service_role;
CREATE TABLE public.indicacoes_beneficios_revalidacoes (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), unidade_id uuid NOT NULL,
 competencia text NOT NULL CHECK (competencia ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
 indicador_abc_id bigint NOT NULL, versao_motor text NOT NULL,
 evidencia jsonb NOT NULL CHECK (jsonb_typeof(evidencia)='object'),
 resultado jsonb NOT NULL CHECK (jsonb_typeof(resultado)='object'),
 hash_evidencia text NOT NULL, motivo_alteracao text NOT NULL,
 simulacao boolean NOT NULL DEFAULT true CHECK (simulacao=true), criado_em timestamptz NOT NULL DEFAULT now(),
 UNIQUE(unidade_id,competencia,indicador_abc_id,hash_evidencia)
);
GRANT SELECT ON public.indicacoes_beneficios_revalidacoes TO authenticated;
GRANT ALL ON public.indicacoes_beneficios_revalidacoes TO service_role;
ALTER TABLE public.indicacoes_beneficios_revalidacoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Simulações autorizadas de Setúbal" ON public.indicacoes_beneficios_revalidacoes FOR SELECT TO authenticated USING (public.indicacoes_fase5_pode_ler(unidade_id));
CREATE INDEX idx_indicacoes_revalidacoes_competencia ON public.indicacoes_beneficios_revalidacoes(unidade_id,competencia,criado_em DESC);
CREATE TRIGGER trg_indicacoes_revalidacoes_imutavel BEFORE UPDATE OR DELETE ON public.indicacoes_beneficios_revalidacoes FOR EACH ROW EXECUTE FUNCTION public.indicacoes_registro_imutavel();
CREATE FUNCTION public.indicacoes_simulacao_registrar(p_unidade_id uuid,p_competencia text,p_indicador_abc_id bigint,p_versao text,p_evidencia jsonb,p_resultado jsonb,p_motivo text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_hash text; v_id uuid;
BEGIN
 IF p_unidade_id IS DISTINCT FROM '00000000-0000-0000-0000-000000000000'::uuid OR NOT EXISTS(SELECT 1 FROM public.unidades WHERE id=p_unidade_id AND ativo=true) THEN RAISE EXCEPTION 'unidade_fora_da_homologacao'; END IF;
 IF p_competencia IS NULL OR p_competencia !~ '^[0-9]{4}-(0[1-9]|1[0-2])$' OR p_indicador_abc_id IS NULL OR p_indicador_abc_id<=0 OR coalesce(length(p_versao),0) NOT BETWEEN 1 AND 100 OR coalesce(length(trim(p_motivo)),0) NOT BETWEEN 5 AND 2000 OR jsonb_typeof(p_evidencia) IS DISTINCT FROM 'object' OR jsonb_typeof(p_resultado) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'simulacao_invalida'; END IF;
 v_hash:=md5(jsonb_build_object('versao',p_versao,'evidencia',p_evidencia,'resultado',p_resultado)::text);
 INSERT INTO public.indicacoes_beneficios_revalidacoes(unidade_id,competencia,indicador_abc_id,versao_motor,evidencia,resultado,hash_evidencia,motivo_alteracao)
 VALUES(p_unidade_id,p_competencia,p_indicador_abc_id,p_versao,p_evidencia,p_resultado,v_hash,trim(p_motivo)) ON CONFLICT DO NOTHING RETURNING id INTO v_id;
 IF v_id IS NULL THEN SELECT id INTO v_id FROM public.indicacoes_beneficios_revalidacoes WHERE unidade_id=p_unidade_id AND competencia=p_competencia AND indicador_abc_id=p_indicador_abc_id AND hash_evidencia=v_hash; END IF;
 RETURN v_id;
END; $$;
REVOKE ALL ON FUNCTION public.indicacoes_simulacao_registrar(uuid,text,bigint,text,jsonb,jsonb,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.indicacoes_simulacao_registrar(uuid,text,bigint,text,jsonb,jsonb,text) TO service_role;
COMMENT ON TABLE public.indicacoes_beneficios_revalidacoes IS 'Fase 5: histórico somente de simulações; gravação de serviço preparada, sem agendamento e sem concessão real.';