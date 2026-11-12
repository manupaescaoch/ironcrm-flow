CREATE TABLE public.user_paginas_permitidas (
  user_id uuid PRIMARY KEY,
  paginas text[] NOT NULL,
  observacao text,
  atualizado_por uuid,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT user_paginas_permitidas_nao_vazio CHECK (cardinality(paginas) > 0),
  CONSTRAINT user_paginas_permitidas_formato CHECK (paginas <@ ARRAY['/crm','/operacao','/dashboard','/kanban','/indicacoes','/tarefas','/escala','/estoque','/comissoes','/equipe','/operacional','/reunioes','/cancelamentos','/nps','/anamneses','/contas-pagar','/dashboard-executivo','/gestao-operacional','/ops','/dashboard-operacional']::text[])
);

GRANT SELECT ON public.user_paginas_permitidas TO authenticated;
GRANT ALL ON public.user_paginas_permitidas TO service_role;

ALTER TABLE public.user_paginas_permitidas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuario le a propria restricao de paginas"
ON public.user_paginas_permitidas FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

COMMENT ON TABLE public.user_paginas_permitidas IS 'Restrição opcional de páginas por usuário. Sem linha = acesso normal pelo perfil. Gerenciada somente pelo servidor.';

INSERT INTO public.user_paginas_permitidas (user_id, paginas, observacao)
VALUES ('7dee4d71-9c69-401b-888f-df3c5ce09106', ARRAY['/crm','/operacao'], 'Liberado somente CRM e Operação a pedido da gestão (12/11/2026)')
ON CONFLICT (user_id) DO UPDATE SET paginas = EXCLUDED.paginas, observacao = EXCLUDED.observacao, updated_at = now();