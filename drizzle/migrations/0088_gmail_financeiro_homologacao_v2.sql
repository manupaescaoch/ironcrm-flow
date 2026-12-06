ALTER TABLE public.gmail_financeiro_config
  ADD COLUMN email_conta text,
  ADD COLUMN autenticacao_status text NOT NULL DEFAULT 'nao_verificada',
  ADD COLUMN autenticacao_verificada_em timestamptz,
  ADD COLUMN limite_emails integer NOT NULL DEFAULT 250 CHECK (limite_emails BETWEEN 1 AND 2000),
  ADD COLUMN limite_paginas integer NOT NULL DEFAULT 25 CHECK (limite_paginas BETWEEN 1 AND 100),
  ADD COLUMN tamanho_pagina integer NOT NULL DEFAULT 100 CHECK (tamanho_pagina BETWEEN 1 AND 500),
  ADD COLUMN dominios_links text[] NOT NULL DEFAULT ARRAY['w12.com.br','abcevo.com.br','evo.com.br'],
  ADD COLUMN checkpoint_ativa boolean NOT NULL DEFAULT false,
  ADD COLUMN checkpoint_token text,
  ADD COLUMN checkpoint_consulta text,
  ADD COLUMN checkpoint_iniciada_em timestamptz,
  ADD COLUMN ultima_history_id text;

ALTER TABLE public.gmail_financeiro_execucoes
  ADD COLUMN paginas integer NOT NULL DEFAULT 0,
  ADD COLUMN emails_encontrados integer NOT NULL DEFAULT 0,
  ADD COLUMN documentos_link integer NOT NULL DEFAULT 0,
  ADD COLUMN duplicidades integer NOT NULL DEFAULT 0,
  ADD COLUMN pendencias integer NOT NULL DEFAULT 0,
  ADD COLUMN duracao_ms integer NOT NULL DEFAULT 0,
  ADD COLUMN limite_emails integer NOT NULL DEFAULT 0,
  ADD COLUMN total_estimado integer,
  ADD COLUMN cursor_token text;

ALTER TABLE public.gmail_financeiro_documentos
  ADD COLUMN origem text NOT NULL DEFAULT 'anexo' CHECK (origem IN ('anexo','link')),
  ADD COLUMN url_origem text,
  ADD COLUMN execucao_id uuid REFERENCES public.gmail_financeiro_execucoes(id);

CREATE TABLE public.gmail_financeiro_mensagens (
  message_id text PRIMARY KEY,
  status text NOT NULL CHECK (status IN ('processada','erro','aguardando')),
  tentativas integer NOT NULL DEFAULT 0,
  erro text,
  proxima_tentativa_em timestamptz,
  processado_em timestamptz,
  history_id text,
  execucao_id uuid REFERENCES public.gmail_financeiro_execucoes(id),
  atualizado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX gmail_fin_mensagens_retentativa ON public.gmail_financeiro_mensagens (status, proxima_tentativa_em) WHERE status = 'erro';
GRANT SELECT ON public.gmail_financeiro_mensagens TO authenticated;
GRANT ALL ON public.gmail_financeiro_mensagens TO service_role;
ALTER TABLE public.gmail_financeiro_mensagens ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin geral le mensagens gmail" ON public.gmail_financeiro_mensagens FOR SELECT TO authenticated USING (public.seguranca_admin_geral(auth.uid()));

CREATE INDEX gmail_fin_contas_linha_normalizada ON public.contas_pagar (unidade_id, regexp_replace(linha_digitavel, '\D', '', 'g')) WHERE linha_digitavel IS NOT NULL;
CREATE INDEX gmail_fin_contas_barras_normalizado ON public.contas_pagar (unidade_id, regexp_replace(codigo_barras, '\D', '', 'g')) WHERE codigo_barras IS NOT NULL;
CREATE INDEX gmail_fin_contas_chave_nfe ON public.contas_pagar (unidade_id, chave_nfe) WHERE chave_nfe IS NOT NULL;
CREATE INDEX gmail_fin_contas_fornecedor_numero ON public.contas_pagar (unidade_id, regexp_replace(fornecedor_documento, '\D', '', 'g'), numero_fatura) WHERE fornecedor_documento IS NOT NULL;
CREATE INDEX gmail_fin_contas_fornecedor_valor ON public.contas_pagar (unidade_id, regexp_replace(fornecedor_documento, '\D', '', 'g'), valor, data_vencimento) WHERE fornecedor_documento IS NOT NULL;

CREATE OR REPLACE FUNCTION public.gmail_financeiro_correspondencia(
  _unidade_id uuid,
  _linha text DEFAULT NULL,
  _barras text DEFAULT NULL,
  _chave text DEFAULT NULL,
  _fornecedor text DEFAULT NULL,
  _numero text DEFAULT NULL,
  _valor numeric DEFAULT NULL,
  _vencimento date DEFAULT NULL
) RETURNS TABLE(tipo text, conta_id uuid, divergente boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  _linha_n text := regexp_replace(coalesce(_linha, ''), '\D', '', 'g');
  _barras_n text := regexp_replace(coalesce(_barras, ''), '\D', '', 'g');
  _chave_n text := regexp_replace(coalesce(_chave, ''), '\D', '', 'g');
  _fornecedor_n text := regexp_replace(coalesce(_fornecedor, ''), '\D', '', 'g');
  _numero_n text := nullif(btrim(coalesce(_numero, '')), '');
BEGIN
  IF _linha_n <> '' THEN
    RETURN QUERY SELECT 'duplicado', c.id, false FROM public.contas_pagar c
      WHERE c.unidade_id = _unidade_id AND regexp_replace(coalesce(c.linha_digitavel, ''), '\D', '', 'g') = _linha_n
      ORDER BY c.created_at DESC NULLS LAST, c.id LIMIT 1;
    IF FOUND THEN RETURN; END IF;
  END IF;
  IF length(_barras_n) >= 44 THEN
    RETURN QUERY SELECT 'duplicado', c.id, false FROM public.contas_pagar c
      WHERE c.unidade_id = _unidade_id AND regexp_replace(coalesce(c.codigo_barras, ''), '\D', '', 'g') = _barras_n
      ORDER BY c.created_at DESC NULLS LAST, c.id LIMIT 1;
    IF FOUND THEN RETURN; END IF;
  END IF;
  IF length(_chave_n) = 44 THEN
    RETURN QUERY SELECT 'duplicado', c.id, false FROM public.contas_pagar c
      WHERE c.unidade_id = _unidade_id AND regexp_replace(coalesce(c.chave_nfe, ''), '\D', '', 'g') = _chave_n
      ORDER BY c.created_at DESC NULLS LAST, c.id LIMIT 1;
    IF FOUND THEN RETURN; END IF;
  END IF;
  IF _fornecedor_n <> '' THEN
    RETURN QUERY
      SELECT 'vinculo', c.id, (_valor IS NOT NULL AND abs(c.valor - _valor) > 0.01)
      FROM public.contas_pagar c
      WHERE c.unidade_id = _unidade_id
        AND regexp_replace(coalesce(c.fornecedor_documento, ''), '\D', '', 'g') = _fornecedor_n
        AND (
          (_numero_n IS NOT NULL AND nullif(btrim(c.numero_fatura), '') = _numero_n)
          OR (
            _valor IS NOT NULL AND abs(c.valor - _valor) <= 0.01
            AND (
              (_vencimento IS NOT NULL AND c.data_vencimento = _vencimento)
              OR ((_linha_n <> '' OR length(_barras_n) >= 44) AND nullif(c.linha_digitavel, '') IS NULL AND nullif(c.codigo_barras, '') IS NULL)
              OR (_linha_n = '' AND length(_barras_n) < 44 AND nullif(c.chave_nfe, '') IS NULL AND nullif(c.numero_fatura, '') IS NULL)
            )
          )
        )
      ORDER BY CASE WHEN _numero_n IS NOT NULL AND nullif(btrim(c.numero_fatura), '') = _numero_n THEN 0 ELSE 1 END,
        c.created_at DESC NULLS LAST, c.id
      LIMIT 1;
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.gmail_financeiro_correspondencia(uuid,text,text,text,text,text,numeric,date) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gmail_financeiro_correspondencia(uuid,text,text,text,text,text,numeric,date) TO service_role;

UPDATE public.gmail_financeiro_config
SET consulta = '(boleto OR fatura OR cobrança OR "nota fiscal" OR vencimento OR "segunda via" OR mensalidade OR danfe OR nfs-e OR "documento fiscal" OR W12 OR EVO)'
WHERE id = 1 AND consulta LIKE 'has:attachment %';