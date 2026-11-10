DROP POLICY IF EXISTS insert_encerramento_tecnico_public ON public.encerramento_tecnico_respostas;
REVOKE INSERT, UPDATE, DELETE, SELECT ON public.encerramento_tecnico_respostas FROM anon;
REVOKE EXECUTE ON FUNCTION public.encerramento_tecnico_existente(uuid, text, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.encerramento_tecnico_existente(uuid, text, date) TO authenticated, service_role;
GRANT ALL ON public.encerramento_tecnico_respostas TO service_role;