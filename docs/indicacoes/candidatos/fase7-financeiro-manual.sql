-- CANDIDATO NÃO APLICADO. Executar somente em banco descartável nesta fase.
-- Reutiliza indicacoes_registro_historico; não cria tabela/banco ou consumidor.
CREATE OR REPLACE FUNCTION public.indicacoes_financeiro_gerencia(p_unidade uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT auth.uid() IS NOT NULL
 AND p_unidade = '00000000-0000-0000-0000-000000000000'::uuid
 AND (public.has_role(auth.uid(), 'admin') OR
   (public.has_role(auth.uid(), 'gerente') AND EXISTS
     (SELECT 1 FROM public.user_unidades WHERE user_id=auth.uid() AND unidade_id=p_unidade)))
$$;
REVOKE ALL ON FUNCTION public.indicacoes_financeiro_gerencia(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.indicacoes_financeiro_gerencia(uuid) TO authenticated, service_role;

-- Política restritiva: as permissivas legadas não podem expor evidências financeiras.
CREATE POLICY "Financeiro manual restrito gerencia" ON public.indicacoes_registro_historico
 AS RESTRICTIVE FOR SELECT TO authenticated
 USING (acao <> 'financeiro_manual' OR public.indicacoes_financeiro_gerencia(unidade_id));

CREATE OR REPLACE FUNCTION public.indicacoes_financeiro_revisar(
 p_registro uuid, p_abc bigint, p_contrato text, p_referencia text,
 p_cobertura boolean, p_competencias jsonb, p_anterior uuid DEFAULT NULL
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.indicacoes_registro%ROWTYPE; v_ultimo uuid; v_id uuid; v_hash text;
 v_estado text; v_dados jsonb; p jsonb; v_meses text[] := '{}'; v_ok boolean := true;
BEGIN
 SELECT * INTO r FROM public.indicacoes_registro WHERE id=p_registro FOR UPDATE;
 IF NOT FOUND OR NOT public.indicacoes_financeiro_gerencia(r.unidade_id) THEN
  RAISE EXCEPTION 'gerencia_unidade_obrigatoria' USING ERRCODE='42501'; END IF;
 IF r.status <> 'confirmada' OR r.indicador_abc_id IS NULL OR r.indicado_abc_id=p_abc AND p_abc=r.indicador_abc_id THEN
  RAISE EXCEPTION 'indicacao_nao_confirmada'; END IF;
 IF r.indicado_abc_id IS DISTINCT FROM p_abc OR p_abc <= 0 THEN RAISE EXCEPTION 'identidade_invalida'; END IF;
 -- Correções de identidade invalidam a revisão do registro substituído.
 IF EXISTS (SELECT 1 FROM public.indicacoes_registro WHERE substitui_registro_id=r.id) THEN RAISE EXCEPTION 'registro_substituido'; END IF;
 IF p_contrato IS NULL OR p_contrato !~ '^[0-9]+$' OR p_contrato::numeric <= 0 OR length(trim(coalesce(p_referencia,'')))=0 THEN
  RAISE EXCEPTION 'contrato_referencia_obrigatorios'; END IF;
 IF jsonb_typeof(p_competencias) IS DISTINCT FROM 'array' OR jsonb_array_length(p_competencias)>120 THEN RAISE EXCEPTION 'competencias_invalidas'; END IF;
 v_ok := coalesce(p_cobertura,false) AND jsonb_array_length(p_competencias)>0;
 FOR p IN SELECT value FROM jsonb_array_elements(p_competencias) LOOP
  IF coalesce(p->>'competencia','') !~ '^[0-9]{4}-(0[1-9]|1[0-2])$'
   OR p->>'competencia' > to_char(now() AT TIME ZONE 'America/Recife','YYYY-MM')
   OR p->>'competencia'=ANY(v_meses) THEN v_ok:=false; END IF;
  v_meses:=array_append(v_meses,p->>'competencia');
  IF coalesce(p->>'integralOficial','') <> 'true' OR length(trim(coalesce(p->>'referencia','')))=0
    OR coalesce(p->>'devidoCentavos','') !~ '^[0-9]+$' OR coalesce(p->>'pagoCentavos','') !~ '^[0-9]+$' THEN
    v_ok:=false;
  ELSIF (p->>'devidoCentavos')::numeric<=0 OR (p->>'devidoCentavos')::numeric<>(p->>'pagoCentavos')::numeric THEN v_ok:=false; END IF;
 END LOOP;
 v_estado:=CASE WHEN NOT v_ok THEN 'conferencia_financeira_pendente'
   WHEN cardinality(v_meses)<2 THEN 'segundo_pagamento_pendente' ELSE 'evidencia_manual_validada' END;
 v_dados:=jsonb_build_object('abcId',p_abc,'contratoAbcId',p_contrato,'referenciaContrato',trim(p_referencia),
  'coberturaCompleta',coalesce(p_cobertura,false),'competencias',p_competencias,'estado',v_estado,
  'origem','manual','elegibilidadeFinal',false,'beneficioSimulado',NULL);
 v_hash:=md5(v_dados::text);
 SELECT id INTO v_id FROM public.indicacoes_registro_historico
  WHERE registro_id=r.id AND acao='financeiro_manual' AND dados->>'hash'=v_hash;
 IF FOUND THEN RETURN v_id; END IF;
 SELECT id INTO v_ultimo FROM public.indicacoes_registro_historico
  WHERE registro_id=r.id AND acao='financeiro_manual' ORDER BY criado_em DESC,id DESC LIMIT 1;
 IF v_ultimo IS DISTINCT FROM p_anterior THEN RAISE EXCEPTION 'revisao_desatualizada'; END IF;
 INSERT INTO public.indicacoes_registro_historico(registro_id,unidade_id,acao,dados,usuario_id)
 VALUES(r.id,r.unidade_id,'financeiro_manual',v_dados||jsonb_build_object('hash',v_hash,'anterior',p_anterior),auth.uid()) RETURNING id INTO v_id;
 RETURN v_id;
END $$;
REVOKE ALL ON FUNCTION public.indicacoes_financeiro_revisar(uuid,bigint,text,text,boolean,jsonb,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.indicacoes_financeiro_revisar(uuid,bigint,text,text,boolean,jsonb,uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.indicacoes_financeiro_status(p_unidade uuid)
RETURNS TABLE(registro_id uuid,estado text) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL OR p_unidade IS DISTINCT FROM '00000000-0000-0000-0000-000000000000'::uuid
 OR NOT (public.has_role(auth.uid(),'admin') OR EXISTS (SELECT 1 FROM public.user_unidades WHERE user_id=auth.uid() AND unidade_id=p_unidade)) THEN
 RAISE EXCEPTION 'unidade_nao_autorizada' USING ERRCODE='42501'; END IF;
 RETURN QUERY SELECT r.id,CASE WHEN r.status<>'confirmada' THEN 'confirmacao_pendente'
 ELSE coalesce(h.dados->>'estado','conferencia_financeira_pendente') END
 FROM public.indicacoes_registro r LEFT JOIN LATERAL
 (SELECT fh.dados FROM public.indicacoes_registro_historico fh WHERE fh.registro_id=r.id AND fh.acao='financeiro_manual' ORDER BY fh.criado_em DESC,fh.id DESC LIMIT 1) h ON true
 WHERE r.unidade_id=p_unidade AND NOT EXISTS(SELECT 1 FROM public.indicacoes_registro n WHERE n.substitui_registro_id=r.id);
END $$;
REVOKE ALL ON FUNCTION public.indicacoes_financeiro_status(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.indicacoes_financeiro_status(uuid) TO authenticated;
