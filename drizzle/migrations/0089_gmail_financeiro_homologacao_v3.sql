ALTER TABLE public.gmail_financeiro_config ADD COLUMN criar_contas boolean NOT NULL DEFAULT false, ADD COLUMN notificar_telegram boolean NOT NULL DEFAULT false;
ALTER TABLE public.gmail_financeiro_documentos ADD COLUMN documento_correspondente uuid REFERENCES public.gmail_financeiro_documentos(id);
CREATE OR REPLACE FUNCTION public.gmail_financeiro_correspondencia_auditoria(_unidade_id uuid, _message_id text, _anexo_id text, _fornecedor text, _valor numeric, _vencimento text, _numero text, _linha text, _chave text)
RETURNS TABLE(tipo text, documento_id uuid, divergente boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT CASE WHEN (nullif(regexp_replace(_linha,'\D','','g'),'') IS NOT NULL AND regexp_replace(d.dados->>'linha_digitavel','\D','','g') = regexp_replace(_linha,'\D','','g')) OR (length(_chave)=44 AND d.dados->>'chave_nfe'=_chave) THEN 'duplicado' ELSE 'vinculo' END,
 d.id, CASE WHEN jsonb_typeof(d.dados->'valor')='number' AND _valor IS NOT NULL THEN abs((d.dados->>'valor')::numeric - _valor)>0.01 ELSE false END
 FROM public.gmail_financeiro_documentos d
 WHERE d.unidade_id=_unidade_id AND (d.message_id<>_message_id OR d.anexo_id<>_anexo_id)
 AND d.status IN ('simulado','possivel_vinculo','duplicado')
 AND ((nullif(regexp_replace(_linha,'\D','','g'),'') IS NOT NULL AND regexp_replace(d.dados->>'linha_digitavel','\D','','g')=regexp_replace(_linha,'\D','','g'))
 OR (length(_chave)=44 AND d.dados->>'chave_nfe'=_chave)
 OR (nullif(regexp_replace(_fornecedor,'\D','','g'),'') IS NOT NULL AND regexp_replace(d.dados->>'cpf_cnpj','\D','','g')=regexp_replace(_fornecedor,'\D','','g') AND
 ((nullif(btrim(_numero),'') IS NOT NULL AND d.dados->>'numero_documento'=_numero)
 OR (jsonb_typeof(d.dados->'valor')='number' AND CASE WHEN jsonb_typeof(d.dados->'valor')='number' THEN abs((d.dados->>'valor')::numeric-_valor)<=0.01 ELSE false END AND nullif(_vencimento,'') IS NOT NULL AND d.dados->>'data_vencimento'=_vencimento))))
 ORDER BY CASE WHEN nullif(regexp_replace(_linha,'\D','','g'),'') IS NOT NULL AND regexp_replace(d.dados->>'linha_digitavel','\D','','g')=regexp_replace(_linha,'\D','','g') THEN 0 ELSE 1 END, d.created_at, d.id LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.gmail_financeiro_correspondencia_auditoria(uuid,text,text,text,numeric,text,text,text,text) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.gmail_financeiro_correspondencia_auditoria(uuid,text,text,text,numeric,text,text,text,text) TO service_role;