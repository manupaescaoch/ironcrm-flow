-- Comissões: para usuários comuns, o servidor recalcula a comissão pela regra vigente (3% cadastrador / 2% fechamento).
CREATE OR REPLACE FUNCTION public.interacoes_comissao_servidor()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF coalesce(auth.role(), '') <> 'authenticated' THEN RETURN NEW; END IF;
  IF public.has_role(auth.uid(), 'admin'::app_role) THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE'
     AND NEW.fechou_matricula IS NOT DISTINCT FROM OLD.fechou_matricula
     AND NEW.valor_plano IS NOT DISTINCT FROM OLD.valor_plano
     AND NEW.comissao_comercial IS NOT DISTINCT FROM OLD.comissao_comercial
     AND NEW.comissao_recepcao IS NOT DISTINCT FROM OLD.comissao_recepcao
     AND NEW.comissao_cadastrador IS NOT DISTINCT FROM OLD.comissao_cadastrador THEN
    RETURN NEW;
  END IF;
  IF coalesce(NEW.fechou_matricula, false) THEN
    NEW.comissao_comercial := coalesce(NEW.valor_plano, 0) * 0.03;
    NEW.comissao_cadastrador := coalesce(NEW.valor_plano, 0) * 0.03;
    NEW.comissao_recepcao := coalesce(NEW.valor_plano, 0) * 0.02;
  ELSE
    NEW.comissao_comercial := 0;
    NEW.comissao_cadastrador := 0;
    NEW.comissao_recepcao := 0;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.interacoes_comissao_servidor() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_interacoes_comissao_servidor ON public.interacoes;
CREATE TRIGGER trg_interacoes_comissao_servidor
BEFORE INSERT OR UPDATE ON public.interacoes
FOR EACH ROW EXECUTE FUNCTION public.interacoes_comissao_servidor();

-- Papéis: usuário comum só consulta o próprio papel (admins e o servidor continuam consultando qualquer um).
CREATE OR REPLACE FUNCTION public.get_user_role(p_user_id uuid)
 RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT CASE role
      WHEN 'admin' THEN 'admin' WHEN 'moderator' THEN 'recepcao' WHEN 'user' THEN 'comercial'
      WHEN 'coordenador' THEN 'coordenador' ELSE NULL END
  FROM public.user_roles
  WHERE user_id = p_user_id
    AND (coalesce(auth.role(), '') <> 'authenticated'
         OR p_user_id = auth.uid()
         OR EXISTS (SELECT 1 FROM public.user_roles a WHERE a.user_id = auth.uid() AND a.role = 'admin'))
  LIMIT 1
$function$;