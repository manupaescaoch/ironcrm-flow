CREATE TABLE public.integracao_requisicoes (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  requisicao_id uuid NOT NULL UNIQUE,
  integracao text NOT NULL CHECK (char_length(integracao) BETWEEN 1 AND 60),
  recebida_em timestamptz NOT NULL,
  metodo text NOT NULL CHECK (char_length(metodo) BETWEEN 1 AND 10),
  token_presente boolean NOT NULL,
  autenticacao text NOT NULL CHECK (autenticacao IN ('autorizada', 'recusada', 'nao_configurada', 'nao_avaliada')),
  modo text CHECK (modo IS NULL OR char_length(modo) <= 40),
  status_http smallint NOT NULL CHECK (status_http BETWEEN 100 AND 599),
  motivo text CHECK (motivo IS NULL OR char_length(motivo) <= 60),
  duracao_ms integer NOT NULL CHECK (duracao_ms >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.integracao_requisicoes IS
  'Registro único das chamadas e sincronizações de integrações externas (por integracao). Nunca guarda chaves, tokens, corpo ou dados de alunos. Retenção de 90 dias. Somente administradores leem; somente o servidor grava.';

CREATE INDEX integracao_requisicoes_integracao_recebida_idx ON public.integracao_requisicoes (integracao, recebida_em DESC);
CREATE INDEX integracao_requisicoes_recebida_idx ON public.integracao_requisicoes (recebida_em);

GRANT SELECT ON public.integracao_requisicoes TO authenticated;
GRANT ALL ON public.integracao_requisicoes TO service_role;

ALTER TABLE public.integracao_requisicoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Somente administradores leem registros de integracoes"
ON public.integracao_requisicoes FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role));