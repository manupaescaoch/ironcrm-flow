import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';

// Reprodução descartável das permissões reais do acompanhamento NPS; nunca toca o banco hospedado.
const db = new PGlite();
const admin = '11111111-1111-4111-8111-111111111111';
const gerente = '22222222-2222-4222-8222-222222222222';
const coordenador = '33333333-3333-4333-8333-333333333333';
const comum = '44444444-4444-4444-8444-444444444444';
const setubal = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const outra = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

async function como(id: string) {
  await db.exec('RESET ROLE');
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id]);
  await db.exec('SET ROLE authenticated');
}

beforeAll(async () => {
  await db.exec(`
    CREATE ROLE authenticated;
    CREATE SCHEMA auth;
    GRANT USAGE ON SCHEMA auth TO authenticated;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
      SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    CREATE TYPE public.app_role AS ENUM ('admin','moderator','user','coordenador','gerente');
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
    CREATE TABLE public.nps_respostas(
      id integer PRIMARY KEY,
      unidade_id uuid,
      status text,
      acao_corretiva text,
      prazo date,
      nota_nps integer,
      comentario text
    );
    GRANT SELECT ON public.nps_respostas TO authenticated;
    ALTER TABLE public.nps_respostas ENABLE ROW LEVEL SECURITY;
    INSERT INTO public.user_roles VALUES
      ('${admin}','admin'), ('${gerente}','gerente'),
      ('${coordenador}','coordenador'), ('${comum}','user');
    INSERT INTO public.user_unidades VALUES
      ('${gerente}','${setubal}'), ('${coordenador}','${setubal}'), ('${comum}','${setubal}');
    INSERT INTO public.nps_respostas VALUES
      (1,'${setubal}','novo',NULL,NULL,2,'ORIGINAL SETÚBAL'),
      (2,'${outra}','novo',NULL,NULL,3,'ORIGINAL OUTRA');
  `);
  await db.exec(readFileSync('drizzle/migrations/0103_permitir_gerente_tratar_nps_da_unidade.sql', 'utf8'));
}, 30000);

afterAll(async () => { await db.close(); });

describe('acompanhamento NPS por papel e unidade', () => {
  test('gerente salva status, ação corretiva e prazo somente na própria unidade', async () => {
    await como(gerente);
    const { rows } = await db.query(
      "update public.nps_respostas set status='em_contato', acao_corretiva='RETORNO AO ALUNO', prazo='2026-12-10' where id=1 returning status,acao_corretiva,prazo::text",
    );
    expect(rows).toEqual([{ status: 'em_contato', acao_corretiva: 'RETORNO AO ALUNO', prazo: '2026-12-10' }]);
    expect((await db.query('select id from public.nps_respostas order by id')).rows).toEqual([{ id: 1 }]);
  });

  test('gerente não lê nem altera resposta de outra unidade', async () => {
    await como(gerente);
    expect((await db.query("update public.nps_respostas set status='concluido' where id=2 returning id")).rows).toEqual([]);
    await db.exec('RESET ROLE');
    expect((await db.query('select status,comentario from public.nps_respostas where id=2')).rows).toEqual([
      { status: 'novo', comentario: 'ORIGINAL OUTRA' },
    ]);
  });

  test('a permissão de acompanhamento não permite alterar nota, comentário ou unidade', async () => {
    await como(gerente);
    await expect(db.query('update public.nps_respostas set nota_nps=10 where id=1')).rejects.toThrow('permission denied');
    await expect(db.query("update public.nps_respostas set comentario='ALTERADO' where id=1")).rejects.toThrow('permission denied');
    await expect(db.query(`update public.nps_respostas set unidade_id='${outra}' where id=1`)).rejects.toThrow('permission denied');
  });

  test('coordenador e admin preservam o acesso previsto; usuário comum não entra', async () => {
    await como(coordenador);
    expect((await db.query("update public.nps_respostas set status='concluido' where id=1 returning id")).rows).toEqual([{ id: 1 }]);
    await como(admin);
    expect((await db.query('select id from public.nps_respostas order by id')).rows).toEqual([{ id: 1 }, { id: 2 }]);
    await como(comum);
    expect((await db.query('select id from public.nps_respostas')).rows).toEqual([]);
    expect((await db.query("update public.nps_respostas set status='concluido' where id=1 returning id")).rows).toEqual([]);
  });
});
