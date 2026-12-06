ALTER TABLE public.gmail_financeiro_config
  ADD COLUMN IF NOT EXISTS centros_custo jsonb NOT NULL DEFAULT '{}'::jsonb;

COMMENT ON COLUMN public.gmail_financeiro_config.centros_custo IS
  'Centro de custo por CNPJ de fornecedor (14 dígitos) definido pelo proprietário. É sugestão para conferência humana, nunca aprovação automática.';

UPDATE public.gmail_financeiro_config
   SET centros_custo = centros_custo || '{"12799249000198":"SISTEMAS"}'::jsonb,
       updated_at = now()
 WHERE id = 1;