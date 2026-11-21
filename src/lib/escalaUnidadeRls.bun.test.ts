import { beforeAll, afterAll, describe, expect, test } from 'bun:test';
import { PGlite } from '@electric-sql/pglite';

// Isolated PostgreSQL reproduction of the live Escala unit policies audited on 21/11/2026.
// This never creates users, changes grants or writes schedules in the hosted database.
const db = new PGlite();
const pessoa = '11111111-1111-4111-8111-111111111111';
const admin = '22222222-2222-4222-8222-222222222222';
const bv = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const md = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const st = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

async function como(id: string) {
  await db.exec('RESET ROLE');
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id]);
  await db.exec('SET ROLE authenticated');
}

beforeAll(async () => {
  await db.exec(`
    CREATE ROLE authenticated;
    CREATE ROLE anon;
    CREATE SCHEMA auth;
    GRANT USAGE ON SCHEMA auth TO authenticated, anon;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
      SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    CREATE TYPE public.app_role AS ENUM ('admin','user');
    CREATE TABLE public.user_roles(user_id uuid, role public.app_role);
    CREATE TABLE public.user_unidades(user_id uuid, unidade_id uuid);
    CREATE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean
      LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
      SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role)
    $$;
    CREATE FUNCTION public.get_user_unidades(_user_id uuid) RETURNS SETOF uuid
      LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
      SELECT uu.unidade_id FROM public.user_unidades uu WHERE uu.user_id=_user_id AND (
        _user_id=auth.uid() OR EXISTS(SELECT 1 FROM public.user_roles a WHERE a.user_id=auth.uid() AND a.role='admin')
      )
    $$;
    CREATE FUNCTION public.user_has_unidade_access(_user_id uuid, _unidade_id uuid) RETURNS boolean
      LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
      SELECT (_user_id=auth.uid() OR EXISTS(SELECT 1 FROM public.user_roles a WHERE a.user_id=auth.uid() AND a.role='admin'))
      AND (EXISTS(SELECT 1 FROM public.user_unidades WHERE user_id=_user_id AND unidade_id=_unidade_id)
      OR EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role='admin'))
    $$;
    CREATE TABLE public.escala(id integer PRIMARY KEY, unidade_id uuid NOT NULL, observacoes text);
    GRANT SELECT,INSERT,UPDATE,DELETE ON public.escala TO authenticated;
    GRANT SELECT ON public.escala TO anon;
    ALTER TABLE public.escala ENABLE ROW LEVEL SECURITY;
    CREATE POLICY select_escala_by_unidade ON public.escala FOR SELECT USING (
      auth.uid() IS NOT NULL AND (has_role(auth.uid(),'admin'::app_role)
      OR unidade_id IN (SELECT get_user_unidades(auth.uid())))
    );
    CREATE POLICY insert_escala_by_unidade ON public.escala FOR INSERT TO authenticated WITH CHECK (
      auth.uid() IS NOT NULL AND (has_role(auth.uid(),'admin'::app_role) OR user_has_unidade_access(auth.uid(),unidade_id))
    );
    CREATE POLICY update_escala_by_unidade ON public.escala FOR UPDATE TO authenticated USING (
      auth.uid() IS NOT NULL AND (has_role(auth.uid(),'admin'::app_role) OR user_has_unidade_access(auth.uid(),unidade_id))
    ) WITH CHECK (
      auth.uid() IS NOT NULL AND (has_role(auth.uid(),'admin'::app_role) OR user_has_unidade_access(auth.uid(),unidade_id))
    );
    CREATE POLICY delete_escala_by_unidade ON public.escala FOR DELETE TO authenticated USING (
      auth.uid() IS NOT NULL AND (has_role(auth.uid(),'admin'::app_role) OR user_has_unidade_access(auth.uid(),unidade_id))
    );
    INSERT INTO public.user_roles VALUES ('${pessoa}','user'),('${admin}','admin');
    INSERT INTO public.user_unidades VALUES ('${pessoa}','${bv}');
    INSERT INTO public.escala VALUES (1,'${bv}','BV'),(2,'${md}','MD'),(3,'${st}','ST');
  `);
}, 30000);

afterAll(async () => { await db.close(); });

describe('RLS da Escala — reprodução local das políticas vigentes', () => {
  test('consulta direta sem filtro só permite a unidade vinculada', async () => {
    await como(pessoa);
    const r = await db.query('select id,unidade_id from public.escala order by id');
    expect(r.rows).toEqual([{ id: 1, unidade_id: bv }]);
  });
  test('UUID estrangeiro na requisição não permite leitura', async () => {
    await como(pessoa);
    expect((await db.query('select id from public.escala where unidade_id=$1', [md])).rows).toEqual([]);
    expect((await db.query('select id from public.escala where unidade_id=$1', [st])).rows).toEqual([]);
  });
  test('requisição direta não atualiza nem apaga escala estrangeira', async () => {
    await como(pessoa);
    expect((await db.query("update public.escala set observacoes='NÃO DEVE GRAVAR' where id=2 returning id")).rows).toEqual([]);
    expect((await db.query('delete from public.escala where id=3 returning id')).rows).toEqual([]);
    await como(admin);
    expect((await db.query('select id,observacoes from public.escala where id in (2,3) order by id')).rows).toEqual([
      { id: 2, observacoes: 'MD' }, { id: 3, observacoes: 'ST' },
    ]);
  });
  test('não cadastra em unidade sem acesso', async () => {
    await como(pessoa);
    await expect(db.query('insert into public.escala values (4,$1,$2)', [md, 'TESTE LOCAL'])).rejects.toThrow('row-level security');
  });
  test('não transfere vínculo da unidade permitida para outra', async () => {
    await como(pessoa);
    await expect(db.query('update public.escala set unidade_id=$1 where id=1', [st])).rejects.toThrow('row-level security');
    expect((await db.query('select unidade_id from public.escala where id=1')).rows).toEqual([{ unidade_id: bv }]);
  });
  test('admin mantém acesso autorizado às três unidades', async () => {
    await como(admin);
    expect((await db.query('select unidade_id from public.escala order by id')).rows).toEqual([
      { unidade_id: bv }, { unidade_id: md }, { unidade_id: st },
    ]);
  });
  test('sem sessão não expõe registros', async () => {
    await db.exec('RESET ROLE');
    await db.query("select set_config('request.jwt.claim.sub','',false)");
    await db.exec('SET ROLE anon');
    expect((await db.query('select id from public.escala')).rows).toEqual([]);
  });
});