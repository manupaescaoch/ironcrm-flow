-- Automações: troca a checagem de admin pela de administrador geral, preservando o corpo das funções.
DO $mig$
DECLARE
  f text;
  def text;
  novo text;
BEGIN
  FOREACH f IN ARRAY ARRAY[
    'public.admin_list_cron_jobs()',
    'public.admin_toggle_cron_job(bigint, boolean)',
    'public.admin_update_cron_schedule(bigint, text)',
    'public.admin_bulk_update_cronograma(uuid[], jsonb, integer[], integer[], boolean, boolean)',
    'public.admin_list_cronograma_historico(integer)'
  ] LOOP
    def := pg_get_functiondef(f::regprocedure);
    novo := regexp_replace(def, 'public\.has_role\(auth\.uid\(\),\s*''admin''::public\.app_role\)', 'public.seguranca_admin_geral(auth.uid())', 'g');
    IF novo = def THEN
      RAISE EXCEPTION 'checagem de admin nao encontrada em %', f;
    END IF;
    EXECUTE novo;
  END LOOP;
END
$mig$;

-- Integrações (Telegram): somente administrador geral; cada usuário ainda lê o próprio vínculo.
CREATE POLICY admin_geral_integracoes ON public.integracoes AS RESTRICTIVE FOR ALL TO authenticated
  USING (public.seguranca_admin_geral(auth.uid())) WITH CHECK (public.seguranca_admin_geral(auth.uid()));
CREATE POLICY admin_geral_telegram_groups ON public.telegram_groups AS RESTRICTIVE FOR ALL TO authenticated
  USING (public.seguranca_admin_geral(auth.uid())) WITH CHECK (public.seguranca_admin_geral(auth.uid()));
CREATE POLICY admin_geral_telegram_detected_chats ON public.telegram_detected_chats AS RESTRICTIVE FOR ALL TO authenticated
  USING (public.seguranca_admin_geral(auth.uid())) WITH CHECK (public.seguranca_admin_geral(auth.uid()));
CREATE POLICY admin_geral_telegram_message_logs ON public.telegram_message_logs AS RESTRICTIVE FOR ALL TO authenticated
  USING (public.seguranca_admin_geral(auth.uid())) WITH CHECK (public.seguranca_admin_geral(auth.uid()));
CREATE POLICY admin_geral_telegram_funcionarios ON public.telegram_funcionarios AS RESTRICTIVE FOR ALL TO authenticated
  USING (public.seguranca_admin_geral(auth.uid())) WITH CHECK (public.seguranca_admin_geral(auth.uid()));
CREATE POLICY admin_geral_telegram_users ON public.telegram_users AS RESTRICTIVE FOR ALL TO authenticated
  USING (user_id = auth.uid() OR public.seguranca_admin_geral(auth.uid()))
  WITH CHECK (public.seguranca_admin_geral(auth.uid()));

-- Gestão da Rede: lançamentos semanais (tabela exclusiva da página).
CREATE POLICY admin_geral_gestao_lancamentos ON public.gestao_lancamentos_semanais AS RESTRICTIVE FOR ALL TO authenticated
  USING (public.seguranca_admin_geral(auth.uid())) WITH CHECK (public.seguranca_admin_geral(auth.uid()));

-- Backup: arquivos somente para o administrador geral (servidor continua com acesso próprio).
ALTER POLICY "Admins can view backup files" ON storage.objects
  USING (bucket_id = 'backups_crm_iron' AND public.seguranca_admin_geral(auth.uid()));
ALTER POLICY "Admins can delete backup files" ON storage.objects
  USING (bucket_id = 'backups_crm_iron' AND public.seguranca_admin_geral(auth.uid()));
ALTER POLICY "Admins can upload backup files" ON storage.objects
  WITH CHECK (bucket_id = 'backups_crm_iron' AND public.seguranca_admin_geral(auth.uid()));