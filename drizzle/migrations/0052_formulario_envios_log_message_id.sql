ALTER TABLE public.formulario_envios_log ADD COLUMN IF NOT EXISTS telegram_message_id bigint;
ALTER TABLE public.formulario_envios_log DROP CONSTRAINT formulario_envios_log_status_check;
ALTER TABLE public.formulario_envios_log ADD CONSTRAINT formulario_envios_log_status_check CHECK (status = ANY (ARRAY['enviado','duplicado','rate_limited','erro','sem_grupo','pendente','enviando']::text[]));
ALTER TABLE public.formulario_envios_log DROP CONSTRAINT formulario_envios_log_origem_check;
ALTER TABLE public.formulario_envios_log ADD CONSTRAINT formulario_envios_log_origem_check CHECK (origem = ANY (ARRAY['crm_auth','public_form','internal_test','admin_resend']::text[]));