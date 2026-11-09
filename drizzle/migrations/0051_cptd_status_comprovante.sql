ALTER TABLE public.contas_pagar_telegram_docs DROP CONSTRAINT cptd_status_check;
ALTER TABLE public.contas_pagar_telegram_docs ADD CONSTRAINT cptd_status_check CHECK (status = ANY (ARRAY[
  'recebido','processando','aguardando_unidade','aguardando_vencimento','criado','vinculado','duplicado',
  'conferencia_manual','erro','ignorado',
  'aguardando_botao','aguardando_unidade_comprovante','sem_correspondencia','sem_dados','baixado','anexado'
]::text[]));