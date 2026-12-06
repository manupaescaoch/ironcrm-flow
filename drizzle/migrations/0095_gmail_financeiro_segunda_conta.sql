CREATE TABLE public.gmail_financeiro_contas (
  chave text PRIMARY KEY CHECK (chave ~ '^[a-z_]{3,30}$' AND chave <> 'financeiro'),
  email_esperado text NOT NULL,
  secret_nome text NOT NULL CHECK (secret_nome ~ '^GOOGLE_MAIL_API_KEY_[0-9]+$'),
  marcador_obrigatorio text NOT NULL,
  ativo_rotina boolean NOT NULL DEFAULT false,
  email_conta text,
  autenticacao_status text NOT NULL DEFAULT 'pendente',
  autenticacao_verificada_em timestamptz,
  checkpoint_ativa boolean NOT NULL DEFAULT false,
  checkpoint_token text,
  checkpoint_consulta text,
  ultima_sync_em timestamptz,
  homologada_em timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.gmail_financeiro_contas TO service_role;
ALTER TABLE public.gmail_financeiro_contas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Somente servidor" ON public.gmail_financeiro_contas FOR ALL TO service_role USING (true) WITH CHECK (true);
INSERT INTO public.gmail_financeiro_contas (chave, email_esperado, secret_nome, marcador_obrigatorio)
VALUES ('pessoal', 'emanuel.paes@gmail.com', 'GOOGLE_MAIL_API_KEY_1', 'EVO/Financeiro');

ALTER TABLE public.gmail_financeiro_documentos ADD COLUMN IF NOT EXISTS conta_origem text NOT NULL DEFAULT 'financeiro';
ALTER TABLE public.gmail_financeiro_documentos ADD COLUMN IF NOT EXISTS telegram_doc_correspondente uuid;
ALTER TABLE public.gmail_financeiro_mensagens ADD COLUMN IF NOT EXISTS conta_origem text NOT NULL DEFAULT 'financeiro';
ALTER TABLE public.gmail_financeiro_execucoes ADD COLUMN IF NOT EXISTS conta_origem text NOT NULL DEFAULT 'financeiro';

CREATE OR REPLACE FUNCTION public.gmail_financeiro_correspondencia_telegram(_unidade_id uuid, _linha text, _barras text, _chave text)
RETURNS TABLE(telegram_doc_id uuid, conta_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT t.id, t.conta_id FROM public.contas_pagar_telegram_docs t
  WHERE t.unidade_id = _unidade_id AND t.dados IS NOT NULL AND (
    (nullif(regexp_replace(coalesce(_linha,''),'\D','','g'),'') IS NOT NULL AND regexp_replace(coalesce(t.dados->>'linha_digitavel',''),'\D','','g') = regexp_replace(_linha,'\D','','g'))
    OR (length(regexp_replace(coalesce(_barras,''),'\D','','g')) >= 44 AND regexp_replace(coalesce(t.dados->>'codigo_barras',''),'\D','','g') = regexp_replace(_barras,'\D','','g'))
    OR (length(regexp_replace(coalesce(_chave,''),'\D','','g')) = 44 AND regexp_replace(coalesce(t.dados->>'chave_nfe',''),'\D','','g') = regexp_replace(_chave,'\D','','g'))
  )
  ORDER BY t.created_at DESC LIMIT 1
$$;
REVOKE EXECUTE ON FUNCTION public.gmail_financeiro_correspondencia_telegram(uuid, text, text, text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gmail_financeiro_correspondencia_telegram(uuid, text, text, text) TO service_role;