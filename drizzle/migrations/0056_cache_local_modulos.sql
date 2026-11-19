CREATE POLICY "Usuarios leem somente a chave de cache local"
ON public.app_config FOR SELECT TO authenticated
USING (chave = 'cache_local_modulos');

INSERT INTO public.app_config (chave, valor)
VALUES ('cache_local_modulos', '{"dashboard": false}')
ON CONFLICT (chave) DO NOTHING;