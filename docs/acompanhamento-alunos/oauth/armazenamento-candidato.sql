-- Candidate ONLY: intentionally outside migration history. No live application.
create table public.acompanhamento_oauth_estados (
  hash text primary key,
  usuario uuid not null,
  sessao uuid not null,
  unidade uuid not null,
  expira timestamptz not null,
  segredo text not null,
  consumido_em timestamptz
);
revoke all on public.acompanhamento_oauth_estados from anon, authenticated;
grant all on public.acompanhamento_oauth_estados to service_role;
alter table public.acompanhamento_oauth_estados enable row level security;
create policy servico on public.acompanhamento_oauth_estados for all to service_role using (true) with check (true);

create table public.acompanhamento_oauth_concessoes (
  usuario uuid not null,
  unidade uuid not null,
  usuario_os uuid not null,
  unidade_os uuid not null,
  cifra text not null,
  expira timestamptz not null,
  revogada_em timestamptz,
  primary key (usuario, unidade)
);
revoke all on public.acompanhamento_oauth_concessoes from anon, authenticated;
grant all on public.acompanhamento_oauth_concessoes to service_role;
alter table public.acompanhamento_oauth_concessoes enable row level security;
create policy servico on public.acompanhamento_oauth_concessoes for all to service_role using (true) with check (true);

create table public.acompanhamento_oauth_cliente (
  singleton boolean primary key default true check (singleton),
  client_id text not null,
  registro_cifrado text not null
);
revoke all on public.acompanhamento_oauth_cliente from anon, authenticated;
grant all on public.acompanhamento_oauth_cliente to service_role;
alter table public.acompanhamento_oauth_cliente enable row level security;
create policy servico on public.acompanhamento_oauth_cliente for all to service_role using (true) with check (true);

create function public.acompanhamento_oauth_consumir(p_hash text, p_usuario uuid, p_sessao uuid)
returns setof public.acompanhamento_oauth_estados
language sql security definer set search_path = public
as $$
  update public.acompanhamento_oauth_estados
  set consumido_em = clock_timestamp()
  where hash = p_hash and usuario = p_usuario and sessao = p_sessao
    and consumido_em is null and expira > clock_timestamp()
  returning *;
$$;
revoke all on function public.acompanhamento_oauth_consumir(text, uuid, uuid) from public, anon, authenticated;
grant execute on function public.acompanhamento_oauth_consumir(text, uuid, uuid) to service_role;