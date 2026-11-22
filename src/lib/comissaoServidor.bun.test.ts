import { beforeAll, describe, expect, test } from 'bun:test';
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';

// Reprodução isolada da proteção de comissão aplicada em 22/11/2026; não toca o banco real.
const db = new PGlite();
const comum = '11111111-1111-4111-8111-111111111111';
const admin = '22222222-2222-4222-8222-222222222222';

async function como(id: string) {
  await db.exec('RESET ROLE');
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id]);
  await db.query("select set_config('request.jwt.claim.role', 'authenticated', false)");
  await db.exec('SET ROLE authenticated');
}

beforeAll(async () => {
  await db.exec(`
    CREATE ROLE authenticated; CREATE ROLE anon;
    CREATE SCHEMA auth; GRANT USAGE ON SCHEMA auth TO authenticated, anon;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.role', true), '') $$;
    CREATE TYPE public.app_role AS ENUM ('admin','moderator','user','coordenador','gerente');
    CREATE TABLE public.user_roles(user_id uuid, role public.app_role);
    CREATE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
      SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role) $$;
    CREATE TABLE public.interacoes(id serial primary key, fechou_matricula boolean, valor_plano numeric,
      comissao_comercial numeric, comissao_recepcao numeric, comissao_cadastrador numeric);
    GRANT ALL ON public.interacoes TO authenticated; GRANT USAGE ON SEQUENCE public.interacoes_id_seq TO authenticated;
    INSERT INTO public.user_roles VALUES ('${admin}','admin'), ('${comum}','user');
  `);
  const sql = readFileSync('drizzle/migrations/0072_migration.sql', 'utf8');
  await db.exec(sql.split('-- Papéis:')[0]);
});

const ler = async (id: number) =>
  (await db.query<any>('select comissao_comercial::float c, comissao_recepcao::float r, comissao_cadastrador::float k from public.interacoes where id=$1', [id])).rows[0];

describe('comissão calculada no servidor', () => {
  test('usuário comum não consegue inflar: matrícula de 512 vira 3% e 2%', async () => {
    await como(comum);
    const { rows } = await db.query<any>("insert into public.interacoes(fechou_matricula, valor_plano, comissao_comercial, comissao_recepcao, comissao_cadastrador) values (true, 512, 9999, 9999, 9999) returning id");
    expect(await ler(rows[0].id)).toEqual({ c: 15.36, r: 10.24, k: 15.36 });
  });
  test('usuário comum sem matrícula fechada não gera comissão', async () => {
    await como(comum);
    const { rows } = await db.query<any>("insert into public.interacoes(fechou_matricula, valor_plano, comissao_comercial, comissao_recepcao, comissao_cadastrador) values (false, 512, 50, 50, 50) returning id");
    expect(await ler(rows[0].id)).toEqual({ c: 0, r: 0, k: 0 });
  });
  test('edição por usuário comum também é recalculada', async () => {
    await como(comum);
    const { rows } = await db.query<any>("insert into public.interacoes(fechou_matricula, valor_plano) values (true, 566.10) returning id");
    await db.query('update public.interacoes set comissao_comercial = 5000 where id=$1', [rows[0].id]);
    expect((await ler(rows[0].id)).c).toBeCloseTo(16.983, 3);
  });
  test('administrador mantém ajuste manual', async () => {
    await como(admin);
    const { rows } = await db.query<any>("insert into public.interacoes(fechou_matricula, valor_plano, comissao_comercial, comissao_recepcao, comissao_cadastrador) values (true, 512, 20, 12, 20) returning id");
    expect(await ler(rows[0].id)).toEqual({ c: 20, r: 12, k: 20 });
  });
});
