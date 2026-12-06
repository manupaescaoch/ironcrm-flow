CREATE TABLE public.evo_os_financeiro_config (
  unidade_id uuid PRIMARY KEY REFERENCES public.unidades(id),
  unidade_codigo text NOT NULL CHECK (unidade_codigo ~ '^[a-z_]{1,20}$'),
  ativo boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'nao_configurado' CHECK (status IN ('nao_configurado','conectado','desatualizado','bloqueado','erro')),
  bloqueio_motivo text,
  ultimo_erro text,
  etag text,
  versao_cadastro text,
  total_categorias integer NOT NULL DEFAULT 0,
  ultima_sincronizacao timestamptz,
  ultima_tentativa timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.evo_os_financeiro_config TO authenticated;
GRANT ALL ON public.evo_os_financeiro_config TO service_role;
ALTER TABLE public.evo_os_financeiro_config ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin geral le config evo os financeiro" ON public.evo_os_financeiro_config
  FOR SELECT TO authenticated USING (public.seguranca_admin_geral(auth.uid()));

CREATE TABLE public.evo_os_categorias_cache (
  unidade_id uuid NOT NULL REFERENCES public.evo_os_financeiro_config(unidade_id),
  categoria_id uuid NOT NULL,
  nome text NOT NULL,
  tipo text NOT NULL CHECK (tipo IN ('income','expense')),
  grupo_dre text,
  subgrupo_dre text,
  natureza text,
  escopo_unidade text,
  palavras_chave text[] NOT NULL DEFAULT '{}',
  aliases text[],
  ativa boolean,
  atualizado_em timestamptz,
  versao_cadastro text NOT NULL,
  PRIMARY KEY (unidade_id, categoria_id)
);
GRANT SELECT ON public.evo_os_categorias_cache TO authenticated;
GRANT ALL ON public.evo_os_categorias_cache TO service_role;
ALTER TABLE public.evo_os_categorias_cache ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.evo_os_catalogo_utilizavel(_unidade uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.evo_os_financeiro_config c
    WHERE c.unidade_id = _unidade AND c.ativo AND c.status IN ('conectado','desatualizado'))
$$;
REVOKE EXECUTE ON FUNCTION public.evo_os_catalogo_utilizavel(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.evo_os_catalogo_utilizavel(uuid) TO authenticated, service_role;

CREATE POLICY "unidade le catalogo utilizavel" ON public.evo_os_categorias_cache
  FOR SELECT TO authenticated USING (
    public.evo_os_catalogo_utilizavel(unidade_id)
    AND (public.has_role(auth.uid(),'admin') OR unidade_id IN (SELECT public.get_user_unidades(auth.uid())))
  );

-- Substituição atômica do catálogo (somente servidor)
CREATE OR REPLACE FUNCTION public.evo_os_categorias_substituir(_unidade uuid, _versao text, _etag text, _itens jsonb)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer;
BEGIN
  PERFORM 1 FROM public.evo_os_financeiro_config WHERE unidade_id = _unidade FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'unidade_nao_configurada'; END IF;
  DELETE FROM public.evo_os_categorias_cache WHERE unidade_id = _unidade;
  INSERT INTO public.evo_os_categorias_cache (unidade_id, categoria_id, nome, tipo, grupo_dre, subgrupo_dre, natureza,
    escopo_unidade, palavras_chave, aliases, ativa, atualizado_em, versao_cadastro)
  SELECT _unidade, (i->>'id')::uuid, i->>'nome', i->>'tipo', i->>'grupo_dre', i->>'subgrupo_dre', i->>'natureza',
    i->>'escopo_unidade',
    COALESCE(ARRAY(SELECT jsonb_array_elements_text(COALESCE(i->'palavras_chave','[]'::jsonb))), '{}'),
    CASE WHEN jsonb_typeof(i->'aliases') = 'array' THEN ARRAY(SELECT jsonb_array_elements_text(i->'aliases')) END,
    CASE WHEN jsonb_typeof(i->'ativa') = 'boolean' THEN (i->>'ativa')::boolean END,
    NULLIF(i->>'atualizado_em','')::timestamptz, _versao
  FROM jsonb_array_elements(_itens) i;
  GET DIAGNOSTICS n = ROW_COUNT;
  UPDATE public.evo_os_financeiro_config SET status = 'conectado', bloqueio_motivo = NULL, ultimo_erro = NULL,
    etag = _etag, versao_cadastro = _versao, total_categorias = n, ultima_sincronizacao = now(),
    ultima_tentativa = now(), updated_at = now() WHERE unidade_id = _unidade;
  RETURN n;
END $$;
REVOKE EXECUTE ON FUNCTION public.evo_os_categorias_substituir(uuid, text, text, jsonb) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.evo_os_categorias_substituir(uuid, text, text, jsonb) TO service_role;

ALTER TABLE public.contas_pagar
  ADD COLUMN categoria_oficial_id uuid,
  ADD COLUMN categoria_oficial_nome text,
  ADD COLUMN categoria_oficial_tipo text;

-- Valida a categoria oficial contra o catálogo utilizável da própria unidade e grava o nome do momento
CREATE OR REPLACE FUNCTION public.contas_pagar_validar_categoria_oficial()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c record;
BEGIN
  IF NEW.categoria_oficial_id IS NULL THEN
    NEW.categoria_oficial_nome := NULL; NEW.categoria_oficial_tipo := NULL; RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.categoria_oficial_id IS NOT DISTINCT FROM OLD.categoria_oficial_id
     AND NEW.unidade_id IS NOT DISTINCT FROM OLD.unidade_id THEN
    NEW.categoria_oficial_nome := OLD.categoria_oficial_nome; NEW.categoria_oficial_tipo := OLD.categoria_oficial_tipo;
    RETURN NEW;
  END IF;
  IF NOT public.evo_os_catalogo_utilizavel(NEW.unidade_id) THEN
    RAISE EXCEPTION 'catalogo_oficial_indisponivel' USING ERRCODE = '22023';
  END IF;
  SELECT nome, tipo INTO c FROM public.evo_os_categorias_cache
    WHERE unidade_id = NEW.unidade_id AND categoria_id = NEW.categoria_oficial_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'categoria_oficial_invalida' USING ERRCODE = '22023'; END IF;
  NEW.categoria_oficial_nome := c.nome; NEW.categoria_oficial_tipo := c.tipo;
  NEW.categoria := c.nome;
  RETURN NEW;
END $$;
CREATE TRIGGER contas_pagar_categoria_oficial BEFORE INSERT OR UPDATE OF categoria_oficial_id, unidade_id ON public.contas_pagar
  FOR EACH ROW EXECUTE FUNCTION public.contas_pagar_validar_categoria_oficial();

INSERT INTO public.evo_os_financeiro_config (unidade_id, unidade_codigo)
VALUES ('00000000-0000-0000-0000-000000000000', 'setubal');