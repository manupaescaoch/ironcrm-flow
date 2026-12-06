ALTER TABLE public.gmail_financeiro_config
  ADD COLUMN operacao_assistida_iniciada_em timestamptz,
  ADD COLUMN operacao_assistida_ate timestamptz;