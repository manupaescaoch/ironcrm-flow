CREATE OR REPLACE FUNCTION public.fu_d30_desativado()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
 -- D+30 continua desativado para geração/reagendamento; só a conclusão manual é registrada.
 IF NEW.tipo='D+30' AND NEW.status IS DISTINCT FROM 'concluido' THEN RETURN NULL; END IF;
 RETURN NEW;
END $function$;