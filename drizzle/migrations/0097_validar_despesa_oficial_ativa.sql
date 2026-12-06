CREATE OR REPLACE FUNCTION public.contas_pagar_validar_categoria_oficial()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE c record;
BEGIN
  IF NEW.categoria_oficial_id IS NULL THEN
    NEW.categoria_oficial_nome := NULL;
    NEW.categoria_oficial_tipo := NULL;
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE'
     AND NEW.categoria_oficial_id IS NOT DISTINCT FROM OLD.categoria_oficial_id
     AND NEW.unidade_id IS NOT DISTINCT FROM OLD.unidade_id THEN
    NEW.categoria_oficial_nome := OLD.categoria_oficial_nome;
    NEW.categoria_oficial_tipo := OLD.categoria_oficial_tipo;
    RETURN NEW;
  END IF;
  IF NOT public.evo_os_catalogo_utilizavel(NEW.unidade_id) THEN
    RAISE EXCEPTION 'catalogo_oficial_indisponivel' USING ERRCODE = '22023';
  END IF;
  SELECT nome, tipo INTO c
  FROM public.evo_os_categorias_cache
  WHERE unidade_id = NEW.unidade_id
    AND categoria_id = NEW.categoria_oficial_id
    AND tipo = 'expense'
    AND ativa IS NOT FALSE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'categoria_oficial_invalida' USING ERRCODE = '22023';
  END IF;
  NEW.categoria_oficial_nome := c.nome;
  NEW.categoria_oficial_tipo := c.tipo;
  NEW.categoria := c.nome;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.contas_pagar_validar_categoria_oficial() FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.contas_pagar_validar_categoria_oficial() TO service_role;