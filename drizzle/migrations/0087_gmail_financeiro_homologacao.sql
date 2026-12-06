CREATE TABLE public.gmail_financeiro_config (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  unidade_id uuid NOT NULL REFERENCES public.unidades(id),
  marcador text,
  consulta text NOT NULL DEFAULT 'has:attachment (boleto OR fatura OR cobrança OR "nota fiscal" OR vencimento OR "segunda via" OR mensalidade OR danfe OR nfs-e OR "documento fiscal")',
  modo text NOT NULL DEFAULT 'homologacao' CHECK (modo = 'homologacao'),
  ativo boolean NOT NULL DEFAULT false,
  horarios text[] NOT NULL DEFAULT ARRAY['06:00','12:00','18:00'],
  ultima_sync_em timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid
);
CREATE TABLE public.gmail_financeiro_documentos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id text NOT NULL,
  anexo_id text NOT NULL DEFAULT '',
  sha256 text,
  remetente text, assunto text, recebido_em timestamptz,
  nome_arquivo text, mime text,
  status text NOT NULL,
  motivo text,
  dados jsonb,
  metodo_extracao text,
  unidade_id uuid REFERENCES public.unidades(id),
  conta_correspondente uuid,
  link_email text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (message_id, anexo_id)
);
CREATE INDEX ON public.gmail_financeiro_documentos (sha256);
CREATE TABLE public.gmail_financeiro_execucoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  origem text NOT NULL,
  status text NOT NULL DEFAULT 'executando',
  iniciado_em timestamptz NOT NULL DEFAULT now(),
  finalizado_em timestamptz,
  emails int NOT NULL DEFAULT 0,
  documentos int NOT NULL DEFAULT 0,
  chamadas_ia int NOT NULL DEFAULT 0,
  erro text
);
CREATE UNIQUE INDEX gmail_fin_exec_uma_por_vez ON public.gmail_financeiro_execucoes ((true)) WHERE status = 'executando';
GRANT SELECT ON public.gmail_financeiro_config, public.gmail_financeiro_documentos, public.gmail_financeiro_execucoes TO authenticated;
GRANT ALL ON public.gmail_financeiro_config, public.gmail_financeiro_documentos, public.gmail_financeiro_execucoes TO service_role;
ALTER TABLE public.gmail_financeiro_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gmail_financeiro_documentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gmail_financeiro_execucoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin geral le" ON public.gmail_financeiro_config FOR SELECT TO authenticated USING (public.seguranca_admin_geral(auth.uid()));
CREATE POLICY "admin geral le" ON public.gmail_financeiro_documentos FOR SELECT TO authenticated USING (public.seguranca_admin_geral(auth.uid()));
CREATE POLICY "admin geral le" ON public.gmail_financeiro_execucoes FOR SELECT TO authenticated USING (public.seguranca_admin_geral(auth.uid()));
INSERT INTO public.gmail_financeiro_config (id, unidade_id) VALUES (1, '00000000-0000-0000-0000-000000000000');