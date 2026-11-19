REVOKE ALL ON public.integracao_requisicoes FROM anon;
REVOKE ALL ON public.integracao_requisicoes FROM authenticated;
GRANT SELECT ON public.integracao_requisicoes TO authenticated;
GRANT ALL ON public.integracao_requisicoes TO service_role;