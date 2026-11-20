ALTER TABLE public.integracoes
  ADD COLUMN IF NOT EXISTS verificado_em timestamptz,
  ADD COLUMN IF NOT EXISTS tentativa_em timestamptz,
  ADD COLUMN IF NOT EXISTS falhas_seguidas integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS reservada_ate timestamptz;

UPDATE public.integracoes SET verificado_em = updated_at WHERE verificado_em IS NULL;

COMMENT ON COLUMN public.integracoes.verificado_em IS 'Quando o status foi confirmado pela última vez junto ao provedor (retrato válido).';
COMMENT ON COLUMN public.integracoes.tentativa_em IS 'Última tentativa de consulta ao provedor, com ou sem sucesso.';
COMMENT ON COLUMN public.integracoes.falhas_seguidas IS 'Consultas seguidas sem resposta ou com o provedor indisponível; define a espera progressiva.';
COMMENT ON COLUMN public.integracoes.reservada_ate IS 'Uma verificação está em andamento até este horário; evita consultas simultâneas.';

CREATE OR REPLACE FUNCTION public.gestao_operacional_contagens(
  _unidade_ids uuid[],
  _sem_ini date, _sem_fim date, _ant_ini date, _ant_fim date,
  _sem_ini_ts timestamptz, _sem_fim_ts timestamptz, _ant_ini_ts timestamptz, _ant_fim_ts timestamptz,
  _mes_ini date, _mes_fim date, _mes_ant_ini date, _mes_ant_fim date,
  _mes_ini_ts timestamptz, _mes_fim_ts timestamptz,
  _fu_limite timestamptz
)
RETURNS TABLE (
  unidade_id uuid,
  matriculas_semana integer,
  matriculas_semana_anterior integer,
  cancelamentos_semana integer,
  cancelamentos_semana_anterior integer,
  experimentais_semana integer,
  comparecimentos_semana integer,
  experimentais_semana_anterior integer,
  comparecimentos_semana_anterior integer,
  follow_ups_pendentes integer,
  follow_ups_atrasados integer,
  receita_mes numeric,
  receita_mes_anterior numeric,
  matriculas_mes integer,
  cancelamentos_mes integer,
  investimento_mes numeric
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT
    u.id,
    (SELECT count(*) FROM public.interacoes i WHERE i.unidade_id = u.id AND i.fechou_matricula = true AND i.data_fechamento >= _sem_ini AND i.data_fechamento <= _sem_fim)::int,
    (SELECT count(*) FROM public.interacoes i WHERE i.unidade_id = u.id AND i.fechou_matricula = true AND i.data_fechamento >= _ant_ini AND i.data_fechamento <= _ant_fim)::int,
    (SELECT count(*) FROM public.leads l WHERE l.unidade_id = u.id AND l.is_matriculado = true AND l.ativo = false AND l.updated_at >= _sem_ini_ts AND l.updated_at <= _sem_fim_ts)::int,
    (SELECT count(*) FROM public.leads l WHERE l.unidade_id = u.id AND l.is_matriculado = true AND l.ativo = false AND l.updated_at >= _ant_ini_ts AND l.updated_at <= _ant_fim_ts)::int,
    (SELECT count(*) FROM public.interacoes i WHERE i.unidade_id = u.id AND i.agendou_experimental = true AND i.data_experimental >= _sem_ini AND i.data_experimental <= _sem_fim)::int,
    (SELECT count(*) FROM public.interacoes i WHERE i.unidade_id = u.id AND i.agendou_experimental = true AND i.data_experimental >= _sem_ini AND i.data_experimental <= _sem_fim AND i.compareceu = true)::int,
    (SELECT count(*) FROM public.interacoes i WHERE i.unidade_id = u.id AND i.agendou_experimental = true AND i.data_experimental >= _ant_ini AND i.data_experimental <= _ant_fim)::int,
    (SELECT count(*) FROM public.interacoes i WHERE i.unidade_id = u.id AND i.agendou_experimental = true AND i.data_experimental >= _ant_ini AND i.data_experimental <= _ant_fim AND i.compareceu = true)::int,
    (SELECT count(*) FROM public.follow_ups f WHERE f.unidade_id = u.id AND f.status = 'pendente')::int,
    (SELECT count(*) FROM public.follow_ups f WHERE f.unidade_id = u.id AND f.status = 'pendente' AND f.data_prevista <= _fu_limite)::int,
    (SELECT coalesce(sum(coalesce(i.valor_plano, 0)), 0) FROM public.interacoes i WHERE i.unidade_id = u.id AND i.fechou_matricula = true AND i.data_fechamento >= _mes_ini AND i.data_fechamento <= _mes_fim),
    (SELECT coalesce(sum(coalesce(i.valor_plano, 0)), 0) FROM public.interacoes i WHERE i.unidade_id = u.id AND i.fechou_matricula = true AND i.data_fechamento >= _mes_ant_ini AND i.data_fechamento <= _mes_ant_fim),
    (SELECT count(*) FROM public.interacoes i WHERE i.unidade_id = u.id AND i.fechou_matricula = true AND i.data_fechamento >= _mes_ini AND i.data_fechamento <= _mes_fim)::int,
    (SELECT count(*) FROM public.leads l WHERE l.unidade_id = u.id AND l.is_matriculado = true AND l.ativo = false AND l.updated_at >= _mes_ini_ts AND l.updated_at <= _mes_fim_ts)::int,
    (SELECT coalesce(sum(coalesce(m.valor, 0)), 0) FROM public.investimentos_marketing m WHERE m.unidade_id = u.id AND m.data_inicio <= _mes_fim AND m.data_fim >= _mes_ini)
  FROM unnest(_unidade_ids) AS u(id);
$$;

COMMENT ON FUNCTION public.gestao_operacional_contagens IS 'Gestão Operacional: mesmas contagens das leituras por unidade, numa chamada só. SECURITY INVOKER: valem as regras de acesso de quem chama.';

REVOKE ALL ON FUNCTION public.gestao_operacional_contagens(uuid[], date, date, date, date, timestamptz, timestamptz, timestamptz, timestamptz, date, date, date, date, timestamptz, timestamptz, timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gestao_operacional_contagens(uuid[], date, date, date, date, timestamptz, timestamptz, timestamptz, timestamptz, date, date, date, date, timestamptz, timestamptz, timestamptz) TO authenticated, service_role;