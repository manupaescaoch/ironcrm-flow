-- A confirmação de envio dos FU continua bloqueada para gravação direta na tabela,
-- mas passa a aceitar as funções autorizadas do CRM (que já validam papel, unidade e termo),
-- além do Telegram. A trava distingue pelo papel do banco em execução, que o usuário não controla.
CREATE OR REPLACE FUNCTION public.fu_tecnico_proteger_confirmacao()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
 IF auth.uid() IS NOT NULL AND pg_trigger_depth()=1 AND current_user IN ('anon','authenticated') AND (
 NEW.fu_tecnico_confirmado_em IS DISTINCT FROM OLD.fu_tecnico_confirmado_em OR
 NEW.fu_tecnico_confirmado_por IS DISTINCT FROM OLD.fu_tecnico_confirmado_por OR
 NEW.fu_tecnico_confirmado_telegram_id IS DISTINCT FROM OLD.fu_tecnico_confirmado_telegram_id OR
 NEW.fu_tecnico_confirmado_nome IS DISTINCT FROM OLD.fu_tecnico_confirmado_nome OR
 NEW.fu_tecnico_telegram_chat_id IS DISTINCT FROM OLD.fu_tecnico_telegram_chat_id OR
 NEW.fu_tecnico_telegram_message_id IS DISTINCT FROM OLD.fu_tecnico_telegram_message_id) THEN
 RAISE EXCEPTION 'Confirmação de envio é registrada pelo CRM ou Telegram autorizado.';
 END IF;
 RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.fu_gerencial_proteger_confirmacao()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
 IF auth.uid() IS NOT NULL AND pg_trigger_depth()=1 AND current_user IN ('anon','authenticated') AND (NEW.fu_gerencial_confirmado_em IS DISTINCT FROM OLD.fu_gerencial_confirmado_em OR NEW.fu_gerencial_confirmado_por IS DISTINCT FROM OLD.fu_gerencial_confirmado_por OR NEW.fu_gerencial_confirmado_telegram_id IS DISTINCT FROM OLD.fu_gerencial_confirmado_telegram_id OR NEW.fu_gerencial_confirmado_nome IS DISTINCT FROM OLD.fu_gerencial_confirmado_nome OR NEW.fu_gerencial_telegram_chat_id IS DISTINCT FROM OLD.fu_gerencial_telegram_chat_id OR NEW.fu_gerencial_telegram_message_id IS DISTINCT FROM OLD.fu_gerencial_telegram_message_id) THEN RAISE EXCEPTION 'Confirmação de envio é registrada pelo CRM ou Telegram autorizado.'; END IF; RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.fu_matriculados_proteger()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
 IF TG_OP='DELETE' THEN
  IF OLD.fu_matriculados_matricula_id IS NOT NULL THEN RAISE EXCEPTION 'FU Matriculados possui histórico; não exclua.'; END IF;
  RETURN OLD;
 END IF;
 IF TG_OP='UPDATE' AND OLD.fu_matriculados_matricula_id IS NOT NULL AND (NEW.fu_matriculados_matricula_id IS DISTINCT FROM OLD.fu_matriculados_matricula_id OR NEW.fu_matriculados_lead_id IS DISTINCT FROM OLD.fu_matriculados_lead_id) THEN RAISE EXCEPTION 'Identidade imutável.'; END IF;
 IF NEW.fu_matriculados_matricula_id IS NULL THEN RETURN NEW; END IF;
 IF auth.uid() IS NOT NULL AND pg_trigger_depth()=1 THEN
  IF TG_OP='INSERT' THEN RAISE EXCEPTION 'FU criado somente pela matrícula.'; END IF;
  IF current_user IN ('anon','authenticated') AND ((SELECT jsonb_object_agg(key,value) FROM jsonb_each(to_jsonb(NEW)) WHERE key LIKE 'fu_matriculados_%') IS DISTINCT FROM (SELECT jsonb_object_agg(key,value) FROM jsonb_each(to_jsonb(OLD)) WHERE key LIKE 'fu_matriculados_%') OR NEW.unidade_id IS DISTINCT FROM OLD.unidade_id) THEN RAISE EXCEPTION 'Envio controlado pelo CRM ou Telegram autorizado.'; END IF;
  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status='concluida' AND OLD.fu_matriculados_confirmado_em IS NULL THEN RAISE EXCEPTION 'Confirme o envio antes de concluir o acompanhamento.'; END IF;
 END IF;
 NEW.notificado_24h:=true; NEW.notificado_prazo:=true; NEW.recorrencia:=NULL; NEW.recorrencia_fim:=NULL;
 RETURN NEW;
END $function$;