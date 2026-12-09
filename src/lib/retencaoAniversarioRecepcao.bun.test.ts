import { afterEach, beforeEach, expect, test } from 'bun:test';
import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';

const setubal = '00000000-0000-0000-0000-000000000000';
const os = 'fab23884-583b-483a-a40c-fa5161d6f710';
const aviso = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const usuario = '11111111-1111-4111-8111-111111111111';
const recepcao = 555;
let db: PGlite;

beforeEach(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE SCHEMA auth;
    CREATE TABLE auth.users(id uuid,banned_until timestamptz,deleted_at timestamptz);
    CREATE TABLE public.user_roles(user_id uuid,role text);
    CREATE TABLE public.user_unidades(user_id uuid,unidade_id uuid);
    CREATE TABLE public.telegram_users(user_id uuid,telegram_user_id bigint,status text);
    CREATE TABLE public.telegram_funcionarios(funcionario_id uuid,telegram_user_id bigint,status text);
    CREATE TABLE public.cronograma_funcionarios(id uuid DEFAULT gen_random_uuid(),user_id uuid,unidade_id uuid,nome text,cargo text,setor text,ativo boolean);
    CREATE TABLE public.telegram_groups(unidade_id uuid,group_type text,status text,telegram_chat_id bigint);
    CREATE TABLE public.unidades(id uuid,nome text);
    CREATE TABLE public.retencao_execucoes(id uuid,rotina text,unidade_id uuid,chave text,referencia date,status text,aluno_ref text,aluno_nome text,telegram_chat_id bigint,telegram_message_id bigint,confirmado_em timestamptz,confirmado_por uuid,atualizado_em timestamptz);
    CREATE TABLE public.tasks(id uuid); CREATE TABLE public.leads(id uuid); CREATE TABLE public.nps_convites(id uuid);
    CREATE FUNCTION public.has_role(a uuid,r text) RETURNS boolean LANGUAGE sql AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=a AND role=r) $$;
    CREATE FUNCTION public.termo_situacao(a uuid) RETURNS jsonb LANGUAGE sql AS $$ SELECT '{"revogado":false,"bloqueadas":[]}'::jsonb $$;
    INSERT INTO public.unidades VALUES ('${setubal}','EVO SETÚBAL');
    INSERT INTO public.telegram_groups VALUES ('${setubal}','comercial','conectado',-100);
    INSERT INTO public.retencao_execucoes VALUES ('${aviso}','aniversariantes','${setubal}',
      jsonb_build_array('aniversario','${setubal}','${os}:42','2099-01-01')::text,'2099-01-01','enviado','${os}:42','ALUNO TESTE',-100,77,NULL,NULL,NULL);
    INSERT INTO public.cronograma_funcionarios(unidade_id,nome,cargo,setor,ativo) VALUES ('${setubal}','RECEPÇÃO',NULL,'recepcao_compartilhada',true);
    INSERT INTO public.telegram_funcionarios SELECT id,${recepcao},'conectado' FROM public.cronograma_funcionarios;
  `);
  const path = process.env.GRUPO_SQL ?? 'drizzle/migrations/0106_enviado_integrantes_grupo_comercial.sql';
  await db.exec(await readFile(path, 'utf8'));
});

afterEach(async () => { await db.close(); });

const confirmar = (telegram = recepcao, chat = -100) =>
  db.query<{ r: any }>('select public.retencao_aniversario_confirmar($1,$2,$3,77) r', [aviso, telegram, chat]);

test('Telegram da recepção confirma aniversário como RECEPÇÃO, sem usuário do CRM', async () => {
  const r = (await confirmar()).rows[0].r;
  expect(r.ok).toBe(true);
  expect(r.responsavel).toBe('RECEPÇÃO');
  const salvo = await db.query('select confirmado_por p, confirmado_em is not null c from public.retencao_execucoes');
  expect(salvo.rows).toEqual([{ p: null, c: true }]);
});

test('segundo clique mantém o horário original', async () => {
  const a = (await confirmar()).rows[0].r;
  const b = (await confirmar()).rows[0].r;
  expect(b.duplicado).toBe(true);
  expect(b.confirmado_em).toBe(a.confirmado_em);
});

test('integrante do grupo sem vínculo confirma como EQUIPE COMERCIAL no aviso original', async () => {
  expect((await confirmar(556, -999)).rows[0].r.ok).toBe(false);
  const r = (await confirmar(556)).rows[0].r;
  expect(r.ok).toBe(true);
  expect(r.responsavel).toBe('EQUIPE COMERCIAL');
});

test('conta vinculada ao CRM sem acesso à unidade continua bloqueada', async () => {
  await db.exec(`INSERT INTO auth.users VALUES ('${usuario}',NULL,NULL); INSERT INTO public.telegram_users VALUES ('${usuario}',123,'conectado'); INSERT INTO public.user_roles VALUES ('${usuario}','moderator');`);
  expect((await confirmar(123)).rows[0].r).toEqual({ ok: false, erro: 'Perfil ou unidade não autorizado.' });
  expect((await db.query('select confirmado_em from public.retencao_execucoes')).rows[0].confirmado_em).toBeNull();
});

test('confirmação individual continua registrando a pessoa', async () => {
  await db.exec(`
    INSERT INTO auth.users VALUES ('${usuario}',NULL,NULL);
    INSERT INTO public.user_roles VALUES ('${usuario}','moderator');
    INSERT INTO public.user_unidades VALUES ('${usuario}','${setubal}');
    INSERT INTO public.telegram_users VALUES ('${usuario}',123,'conectado');
    INSERT INTO public.cronograma_funcionarios(user_id,unidade_id,nome,cargo,setor,ativo) VALUES ('${usuario}','${setubal}','BRUNA','recepcao','comercial',true);
  `);
  const r = (await confirmar(123)).rows[0].r;
  expect(r.ok).toBe(true);
  expect(r.responsavel).toBe('BRUNA');
  expect(r.confirmado_por).toBe(usuario);
});

test('clientes não executam a confirmação diretamente', async () => {
  const { rows } = await db.query<{ a: boolean }>("select has_function_privilege('authenticated','public.retencao_aniversario_confirmar(uuid,bigint,bigint,bigint)','EXECUTE') a");
  expect(rows[0].a).toBe(false);
});
