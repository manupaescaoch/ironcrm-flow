import { beforeAll, describe, expect, test } from 'bun:test';
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';

// Reprodução isolada da regra de comissão (Comercial/Recepção sem valores livres;
// ajuste manual só por admin ou gerente da unidade, com justificativa auditada). Não toca o banco real.
const db = new PGlite();
const comum = '11111111-1111-4111-8111-111111111111';
const admin = '22222222-2222-4222-8222-222222222222';
const gerente = '33333333-3333-4333-8333-333333333333';
const unidadeA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const unidadeB = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

async function como(id: string) {
  await db.exec('RESET ROLE');
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id]);
  await db.query("select set_config('request.jwt.claim.role', 'authenticated', false)");
  await db.exec('SET ROLE authenticated');
}

beforeAll(async () => {
  await db.exec(`
    CREATE ROLE authenticated; CREATE ROLE anon; CREATE ROLE service_role;
    CREATE SCHEMA auth; GRANT USAGE ON SCHEMA auth TO authenticated, anon;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.role', true), '') $$;
    CREATE TYPE public.app_role AS ENUM ('admin','moderator','user','coordenador','gerente');
    CREATE TABLE public.user_roles(user_id uuid, role public.app_role);
    CREATE TABLE public.user_unidades(user_id uuid, unidade_id uuid);
    CREATE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
      SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role) $$;
    CREATE TABLE public.interacoes(id uuid primary key default gen_random_uuid(), unidade_id uuid, fechou_matricula boolean, valor_plano numeric,
      comissao_comercial numeric, comissao_recepcao numeric, comissao_cadastrador numeric);
    GRANT ALL ON public.interacoes TO authenticated;
    INSERT INTO public.user_roles VALUES ('${admin}','admin'), ('${comum}','user'), ('${gerente}','gerente');
    INSERT INTO public.user_unidades VALUES ('${gerente}','${unidadeA}');
  `);
  await db.exec('GRANT SELECT ON public.user_unidades, public.user_roles TO authenticated');
  await db.exec(readFileSync('drizzle/migrations/0072_migration.sql', 'utf8').split('-- Papéis:')[0]);
  await db.exec(readFileSync('drizzle/migrations/0073_comissao_ajuste_manual_auditado.sql', 'utf8'));
});

const ler = async (id: string) =>
  (await db.query<any>('select comissao_comercial::float c, comissao_recepcao::float r, comissao_cadastrador::float k from public.interacoes where id=$1', [id])).rows[0];
const criar = async (unidade = unidadeA) =>
  (await db.query<any>(`insert into public.interacoes(unidade_id, fechou_matricula, valor_plano) values ($1, true, 512) returning id`, [unidade])).rows[0].id as string;
const ajustar = (id: string, just: string) =>
  db.query('select public.ajustar_comissao_manual($1, 20, 12, 20, $2)', [id, just]);

describe('comissão calculada no servidor', () => {
  test('usuário comum não infla: matrícula de 512 vira 3% e 2%', async () => {
    await como(comum);
    const { rows } = await db.query<any>(`insert into public.interacoes(unidade_id, fechou_matricula, valor_plano, comissao_comercial, comissao_recepcao, comissao_cadastrador) values ('${unidadeA}', true, 512, 9999, 9999, 9999) returning id`);
    expect(await ler(rows[0].id)).toEqual({ c: 15.36, r: 10.24, k: 15.36 });
  });
  test('sem matrícula fechada não há comissão', async () => {
    await como(comum);
    const { rows } = await db.query<any>("insert into public.interacoes(fechou_matricula, valor_plano, comissao_comercial) values (false, 512, 50) returning id");
    expect(await ler(rows[0].id)).toEqual({ c: 0, r: 0, k: 0 });
  });
  test('admin editando direto também recebe a regra oficial', async () => {
    await como(admin);
    const id = await criar();
    await db.query('update public.interacoes set comissao_comercial = 5000 where id=$1', [id]);
    expect((await ler(id)).c).toBe(15.36);
  });
  test('admin ajusta com justificativa e fica registrado valor anterior e novo', async () => {
    await como(admin);
    const id = await criar();
    await ajustar(id, 'Acordo comercial aprovado pela direção');
    expect(await ler(id)).toEqual({ c: 20, r: 12, k: 20 });
    const { rows } = await db.query<any>('select papel, anterior, novo, ajustado_por from public.interacoes_comissao_ajustes where interacao_id=$1', [id]);
    expect(rows[0].papel).toBe('admin');
    expect(rows[0].ajustado_por).toBe(admin);
    expect(Number(rows[0].anterior.comissao_comercial)).toBe(15.36);
    expect(Number(rows[0].novo.comissao_comercial)).toBe(20);
  });
  test('gerente ajusta na própria unidade', async () => {
    await como(gerente);
    const id = await criar(unidadeA);
    await ajustar(id, 'Correção autorizada pela gerência');
    expect((await ler(id)).c).toBe(20);
  });
  test('gerente não ajusta outra unidade', async () => {
    await como(gerente);
    const id = await criar(unidadeB);
    await expect(ajustar(id, 'Tentativa fora da unidade')).rejects.toThrow('sem_permissao');
  });
  test('comercial/recepção não ajusta', async () => {
    await como(comum);
    const id = await criar();
    await expect(ajustar(id, 'Quero aumentar minha comissão')).rejects.toThrow('sem_permissao');
  });
  test('ajuste sem justificativa é recusado', async () => {
    await como(admin);
    const id = await criar();
    await expect(ajustar(id, 'curta')).rejects.toThrow('justificativa_obrigatoria');
  });
});
