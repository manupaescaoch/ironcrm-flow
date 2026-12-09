import { afterEach, beforeEach, expect, test } from 'bun:test';
import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';

const setubal = '00000000-0000-0000-0000-000000000000';
const outra = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const tarefa = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const lead = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const matricula = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const usuario = '11111111-1111-4111-8111-111111111111';
const recepcao = 555;
let db: PGlite;

beforeEach(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE TABLE public.user_roles(user_id uuid,role text);
    CREATE TABLE public.user_unidades(user_id uuid,unidade_id uuid);
    CREATE TABLE public.telegram_users(user_id uuid,telegram_user_id bigint,status text,telegram_first_name text,telegram_last_name text);
    CREATE TABLE public.telegram_funcionarios(funcionario_id uuid,telegram_user_id bigint,status text);
    CREATE TABLE public.cronograma_funcionarios(id uuid DEFAULT gen_random_uuid(),user_id uuid,unidade_id uuid,nome text,cargo text,setor text,ativo boolean);
    CREATE TABLE public.telegram_groups(unidade_id uuid,group_type text,status text,telegram_chat_id bigint);
    CREATE TABLE public.unidades(id uuid,nome text);
    CREATE TABLE public.leads(id uuid,nome text,ativo boolean,is_matriculado boolean,unidade_id uuid);
    CREATE TABLE public.interacoes(id uuid,fechou_matricula boolean,cancelado boolean,boas_vindas_enviada_em timestamptz);
    CREATE TABLE public.tasks(id uuid,unidade_id uuid,status text,fu_matriculados_matricula_id uuid,fu_matriculados_lead_id uuid,fu_matriculados_etapa text,fu_matriculados_chat_id bigint,fu_matriculados_message_id bigint,fu_matriculados_confirmado_em timestamptz,fu_matriculados_confirmado_por uuid,fu_matriculados_confirmado_nome text);
    CREATE TABLE public.task_history(task_id uuid,user_id uuid,user_name text NOT NULL,campo text,valor_anterior text,valor_novo text);
    CREATE TABLE public.retencao_execucoes(id uuid); CREATE TABLE public.nps_convites(id uuid);
    CREATE FUNCTION public.has_role(a uuid,r text) RETURNS boolean LANGUAGE sql AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=a AND role=r) $$;
    CREATE FUNCTION public.fu_confirmador_liberado(a uuid,u uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT a IS NOT NULL $$;
    INSERT INTO public.unidades VALUES ('${setubal}','EVO SETÚBAL'),('${outra}','EVO OUTRA');
    INSERT INTO public.telegram_groups VALUES ('${setubal}','comercial','conectado',-100),('${outra}','comercial','conectado',-200);
    INSERT INTO public.leads VALUES ('${lead}','MONICA TESTE',true,true,'${setubal}');
    INSERT INTO public.interacoes VALUES ('${matricula}',true,false,NULL);
    INSERT INTO public.tasks VALUES ('${tarefa}','${setubal}','pendente','${matricula}','${lead}','BV',-100,77,NULL,NULL,NULL);
    INSERT INTO public.cronograma_funcionarios(unidade_id,nome,cargo,setor,ativo) VALUES ('${setubal}','RECEPÇÃO',NULL,'recepcao_compartilhada',true);
    INSERT INTO public.telegram_funcionarios SELECT id,${recepcao},'conectado' FROM public.cronograma_funcionarios;
  `);
  const path = process.env.GRUPO_SQL ?? 'drizzle/migrations/0106_enviado_integrantes_grupo_comercial.sql';
  await db.exec(await readFile(path, 'utf8'));
});

afterEach(async () => { await db.close(); });

const confirmar = (telegram = recepcao, chat = -100) =>
  db.query<{ r: any }>('select public.fu_matriculados_confirmar_envio($1,$2,$3,77) r', [tarefa, telegram, chat]);
const NEGADO = 'Vincule seu Telegram a um usuário autorizado da unidade.';

test('Telegram da recepção confirma boas-vindas como RECEPÇÃO, sem usuário do CRM', async () => {
  const r = (await confirmar()).rows[0].r;
  expect(r.ok).toBe(true);
  expect(r.responsavel).toBe('RECEPÇÃO');
  const t = await db.query('select fu_matriculados_confirmado_por p,fu_matriculados_confirmado_nome n,status from public.tasks');
  expect(t.rows).toEqual([{ p: null, n: 'RECEPÇÃO', status: 'pendente' }]);
  expect((await db.query('select user_id,user_name from public.task_history')).rows).toEqual([{ user_id: null, user_name: 'RECEPÇÃO' }]);
});

test('segundo clique não duplica a confirmação', async () => {
  const a = (await confirmar()).rows[0].r;
  const b = (await confirmar()).rows[0].r;
  expect(b.duplicado).toBe(true);
  expect(b.confirmado_em).toBe(a.confirmado_em);
  expect((await db.query('select count(*)::int c from public.task_history')).rows[0].c).toBe(1);
});

test('recepção de Setúbal não confirma outra unidade nem aviso de outro grupo', async () => {
  expect((await confirmar(recepcao, -999)).rows[0].r.ok).toBe(false);
  await db.exec(`update public.tasks set unidade_id='${outra}',fu_matriculados_chat_id=-200; update public.leads set unidade_id='${outra}'`);
  expect((await confirmar(recepcao, -100)).rows[0].r.ok).toBe(false);
});

test('integrante do grupo sem vínculo confirma como EQUIPE COMERCIAL no aviso original', async () => {
  expect((await confirmar(556, -999)).rows[0].r.ok).toBe(false);
  const r = (await confirmar(556)).rows[0].r;
  expect(r.ok).toBe(true);
  expect(r.responsavel).toBe('EQUIPE COMERCIAL');
  expect((await db.query('select fu_matriculados_confirmado_por p from public.tasks')).rows[0].p).toBeNull();
});

test('conta vinculada ao CRM sem acesso à unidade continua bloqueada', async () => {
  await db.exec(`INSERT INTO public.telegram_users VALUES ('${usuario}',123,'conectado','X',NULL); INSERT INTO public.user_roles VALUES ('${usuario}','user');`);
  expect((await confirmar(123)).rows[0].r).toEqual({ ok: false, erro: NEGADO });
});

test('confirmação individual continua registrando a pessoa', async () => {
  await db.exec(`
    INSERT INTO public.user_roles VALUES ('${usuario}','user');
    INSERT INTO public.user_unidades VALUES ('${usuario}','${setubal}');
    INSERT INTO public.telegram_users VALUES ('${usuario}',123,'conectado','Bruna',NULL);
    INSERT INTO public.cronograma_funcionarios(user_id,unidade_id,nome,cargo,setor,ativo) VALUES ('${usuario}','${setubal}','BRUNA','recepcao','comercial',true);
  `);
  const r = (await confirmar(123)).rows[0].r;
  expect(r.ok).toBe(true);
  expect(r.responsavel).toBe('BRUNA');
  expect((await db.query('select fu_matriculados_confirmado_por p from public.tasks')).rows[0].p).toBe(usuario);
});

test('clientes não executam a confirmação diretamente', async () => {
  const { rows } = await db.query<{ a: boolean }>("select has_function_privilege('authenticated','public.fu_matriculados_confirmar_envio(uuid,bigint,bigint,bigint)','EXECUTE') a");
  expect(rows[0].a).toBe(false);
});
