ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS cep text NULL;
ALTER TABLE public.leads ADD CONSTRAINT leads_cep_formato CHECK (cep IS NULL OR cep ~ '^[0-9]{8}$');
COMMENT ON COLUMN public.leads.cep IS 'CEP opcional do lead, somente 8 dígitos, para análise geográfica';