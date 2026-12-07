CREATE TABLE public.cronograma_atividades_arquivo_inativas AS
SELECT ca.*, now() AS arquivado_em
FROM public.cronograma_atividades ca
JOIN public.unidades u ON u.id = ca.unidade_id
WHERE u.ativo = false AND u.nome IN ('EVO BOA VIAGEM', 'EVO MADALENA');
GRANT ALL ON public.cronograma_atividades_arquivo_inativas TO service_role;
ALTER TABLE public.cronograma_atividades_arquivo_inativas ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.cronograma_historico_arquivo_inativas AS
SELECT h.*, now() AS arquivado_em
FROM public.cronograma_atividades_historico h
WHERE h.atividade_id IN (SELECT id FROM public.cronograma_atividades_arquivo_inativas);
GRANT ALL ON public.cronograma_historico_arquivo_inativas TO service_role;
ALTER TABLE public.cronograma_historico_arquivo_inativas ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.ops_execucoes_arquivo_inativas AS
SELECT e.*, now() AS arquivado_em
FROM public.ops_execucoes e
WHERE e.atividade_id IN (SELECT id FROM public.cronograma_atividades_arquivo_inativas);
GRANT ALL ON public.ops_execucoes_arquivo_inativas TO service_role;
ALTER TABLE public.ops_execucoes_arquivo_inativas ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.cronograma_envios_vinculo_arquivo_inativas AS
SELECT e.id AS envio_id, e.atividade_id, now() AS arquivado_em
FROM public.cronograma_envios e
WHERE e.atividade_id IN (SELECT id FROM public.cronograma_atividades_arquivo_inativas);
GRANT ALL ON public.cronograma_envios_vinculo_arquivo_inativas TO service_role;
ALTER TABLE public.cronograma_envios_vinculo_arquivo_inativas ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.cronograma_atividades DISABLE TRIGGER bloquear_unidade_inativa;
ALTER TABLE public.cronograma_envios DISABLE TRIGGER bloquear_unidade_inativa;
ALTER TABLE public.ops_execucoes DISABLE TRIGGER bloquear_unidade_inativa;

DELETE FROM public.cronograma_atividades
WHERE id IN (SELECT id FROM public.cronograma_atividades_arquivo_inativas);

ALTER TABLE public.cronograma_atividades ENABLE TRIGGER bloquear_unidade_inativa;
ALTER TABLE public.cronograma_envios ENABLE TRIGGER bloquear_unidade_inativa;
ALTER TABLE public.ops_execucoes ENABLE TRIGGER bloquear_unidade_inativa;