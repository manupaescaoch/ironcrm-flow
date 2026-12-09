import { afterEach, beforeEach, expect, test } from 'bun:test';
import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';

const setubal = '00000000-0000-0000-0000-000000000000';
const outra = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const convite = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const usuario = '11111111-1111-4111-8111-111111111111';
const recepcaoTelegram = 555;
let db: PGlite;

beforeEach(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE SCHEMA auth;
    CREATE TABLE auth.users(id uuid,banned_until timestamptz,deleted_at timestamptz,raw_user_meta_data jsonb,email text);
    CREATE TABLE public.user_roles(user_id uuid,role text);
    CREATE TABLE public.user_unidades(user_id uuid,unidade_id uuid);
    CREATE TABLE public.telegram_users(user_id uuid,telegram_user_id bigint,status text);
    CREATE TABLE public.telegram_funcionarios(funcionario_id uuid,telegram_user_id bigint,status text);
    CREATE TABLE public.cronograma_funcionarios(id uuid DEFAULT gen_random_uuid(),user_id uuid,unidade_id uuid,nome text,telefone text,cargo text,setor text,turno text,ativo boolean);
    CREATE TABLE public.telegram_groups(unidade_id uuid,group_type text,status text,telegram_chat_id bigint);
    CREATE TABLE public.unidades(id uuid,nome text);
    CREATE TABLE public.nps_convites(id uuid,unidade_id uuid,status text,telegram_chat_id bigint,telegram_message_id bigint,confirmado_em timestamptz,confirmado_por uuid,confirmado_por_nome text,atualizado_em timestamptz,aluno_nome text);
    CREATE TABLE public.tasks(id uuid); CREATE TABLE public.leads(id uuid); CREATE TABLE public.retencao_execucoes(id uuid);
    CREATE FUNCTION public.has_role(a uuid,r text) RETURNS boolean LANGUAGE sql AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=a AND role=r) $$;
    CREATE FUNCTION public.termo_situacao(a uuid) RETURNS jsonb LANGUAGE sql AS $$ SELECT '{"revogado":false,"bloqueadas":[]}'::jsonb $$;
    INSERT INTO public.unidades VALUES ('${setubal}','EVO SETÚBAL'),('${outra}','EVO OUTRA');
    INSERT INTO public.telegram_groups VALUES ('${setubal}','comercial','conectado',-100),('${outra}','comercial','conectado',-200);
    INSERT INTO public.nps_convites VALUES ('${convite}','${setubal}','disponibilizado',-100,77,NULL,NULL,NULL,NULL,'ALUNO TESTE');
  `);
  const path = process.env.NPS_SQL ?? 'drizzle/migrations/0104_nps_recepcao_compartilhada.sql';
  await db.exec(await readFile(path, 'utf8'));
  await db.exec(await readFile(process.env.GRUPO_SQL ?? 'drizzle/migrations/0106_enviado_integrantes_grupo_comercial.sql', 'utf8'));
  await db.exec(`INSERT INTO public.telegram_funcionarios
    SELECT id,${recepcaoTelegram},'conectado' FROM public.cronograma_funcionarios WHERE nome='RECEPÇÃO';`);
});

afterEach(async () => { await db.close(); });

const confirmar = (telegram = recepcaoTelegram, chat = -100, id = convite) =>
  db.query<{ r: any }>('select public.nps_convite_confirmar($1,$2,$3,77) r', [id, telegram, chat]);

test('Telegram da recepção confirma como RECEPÇÃO sem ganhar usuário no CRM', async () => {
  const { rows } = await confirmar();
  expect(rows[0].r.ok).toBe(true);
  expect(rows[0].r.responsavel).toBe('RECEPÇÃO');
  const salvo = await db.query('select confirmado_por,confirmado_por_nome from public.nps_convites');
  expect(salvo.rows).toEqual([{ confirmado_por: null, confirmado_por_nome: 'RECEPÇÃO' }]);
});

test('confirmação coletiva repetida mantém o horário e o nome originais', async () => {
  const primeiro = (await confirmar()).rows[0].r.confirmado_em;
  const segundo = (await confirmar()).rows[0].r;
  expect(segundo.duplicado).toBe(true);
  expect(segundo.confirmado_em).toBe(primeiro);
  expect(segundo.responsavel).toBe('RECEPÇÃO');
});

test('aviso só é confirmado no grupo e na mensagem originais', async () => {
  expect((await confirmar(recepcaoTelegram, -999)).rows[0].r.erro).toBe('Aviso não reconhecido.');
  expect((await confirmar(556, -999)).rows[0].r.erro).toBe('Aviso não reconhecido.');
});

test('integrante do grupo sem vínculo confirma como EQUIPE COMERCIAL', async () => {
  const r = (await confirmar(556)).rows[0].r;
  expect(r.ok).toBe(true);
  expect(r.responsavel).toBe('EQUIPE COMERCIAL');
  expect((await db.query('select confirmado_por,confirmado_por_nome from public.nps_convites')).rows).toEqual([{ confirmado_por: null, confirmado_por_nome: 'EQUIPE COMERCIAL' }]);
});

test('conta vinculada ao CRM sem acesso à unidade continua bloqueada', async () => {
  await db.exec(`INSERT INTO auth.users VALUES ('${usuario}',NULL,NULL,'{}','x@example.com'); INSERT INTO public.user_roles VALUES ('${usuario}','moderator'); INSERT INTO public.telegram_users VALUES ('${usuario}',123,'conectado');`);
  expect((await confirmar(123)).rows[0].r).toEqual({ ok: false, erro: 'Perfil ou unidade não autorizado.' });
});

test('confirmação individual existente continua funcionando', async () => {
  await db.exec(`
    INSERT INTO auth.users VALUES ('${usuario}',NULL,NULL,'{"nome":"BRUNA"}','bruna@example.com');
    INSERT INTO public.user_roles VALUES ('${usuario}','moderator');
    INSERT INTO public.user_unidades VALUES ('${usuario}','${setubal}');
    INSERT INTO public.telegram_users VALUES ('${usuario}',123,'conectado');
    INSERT INTO public.cronograma_funcionarios(user_id,unidade_id,nome,cargo,setor,ativo) VALUES ('${usuario}','${setubal}','BRUNA','recepcao','recepção',true);
  `);
  const { rows } = await confirmar(123);
  expect(rows[0].r.ok).toBe(true);
  expect(rows[0].r.responsavel).toBe('BRUNA');
  expect((await db.query('select confirmado_por from public.nps_convites')).rows[0].confirmado_por).toBe(usuario);
});

test('clientes não executam a confirmação privilegiada diretamente', async () => {
  const { rows } = await db.query<{ allowed: boolean }>("select has_function_privilege('authenticated','public.nps_convite_confirmar(uuid,bigint,bigint,bigint)','EXECUTE') allowed");
  expect(rows[0].allowed).toBe(false);
});
