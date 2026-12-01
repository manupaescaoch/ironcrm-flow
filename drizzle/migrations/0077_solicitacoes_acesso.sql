CREATE TABLE public.solicitacoes_acesso (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  email text NOT NULL,
  telefone text,
  unidade_id uuid REFERENCES public.unidades(id),
  cargo text,
  status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','aprovada','recusada')),
  decidido_por uuid,
  decidido_em timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX solicitacoes_acesso_email_pendente ON public.solicitacoes_acesso (lower(email)) WHERE status = 'pendente';
GRANT SELECT, UPDATE ON public.solicitacoes_acesso TO authenticated;
GRANT ALL ON public.solicitacoes_acesso TO service_role;
ALTER TABLE public.solicitacoes_acesso ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin geral vê solicitações" ON public.solicitacoes_acesso FOR SELECT TO authenticated USING (public.seguranca_admin_geral(auth.uid()));
CREATE POLICY "Admin geral decide solicitações" ON public.solicitacoes_acesso FOR UPDATE TO authenticated USING (public.seguranca_admin_geral(auth.uid())) WITH CHECK (public.seguranca_admin_geral(auth.uid()));