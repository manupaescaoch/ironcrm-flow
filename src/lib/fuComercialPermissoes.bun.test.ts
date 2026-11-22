import { afterEach, beforeEach, expect, test } from 'bun:test';
import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';

const unit='b4df0ba8-7fa8-4f28-8924-d5ce6a9b50c6';
const other='f3d048da-31d7-48df-b1f1-7e2a809c9a9a';
const actor='00000000-0000-0000-0000-000000000001';
const fu='00000000-0000-0000-0000-000000000002';
const employee='00000000-0000-0000-0000-000000000003';
let db: PGlite;
beforeEach(async()=>{
 db=new PGlite();
 await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
 CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid,banned_until timestamptz);
 CREATE TABLE public.user_roles(user_id uuid,role text);
 CREATE TABLE public.user_unidades(user_id uuid,unidade_id uuid);
 CREATE TABLE public.telegram_users(user_id uuid,telegram_user_id bigint,status text);
 CREATE TABLE public.telegram_funcionarios(funcionario_id uuid,telegram_user_id bigint,status text);
 CREATE TABLE public.cronograma_funcionarios(id uuid,user_id uuid,unidade_id uuid,ativo boolean,nome text,cargo text,setor text);
 CREATE TABLE public.telegram_groups(unidade_id uuid,group_type text,status text,telegram_chat_id bigint);
 CREATE TABLE public.follow_ups(id uuid,lead_id uuid,unidade_id uuid,tipo text,status text,concluido_em timestamptz,concluido_por text);
 CREATE TABLE public.formulario_envios_log(idempotency_key text,resposta_id uuid,unidade_id uuid,tipo_formulario text,status text,telegram_message_id bigint,destino_grupo_hash text);
 CREATE TABLE public.leads(id uuid,unidade_id uuid,ativo boolean,is_matriculado boolean,pausado_fu boolean,status_funil text);
 CREATE TABLE public.interacoes(id uuid primary key,lead_id uuid,unidade_id uuid,tipo text,descricao text,data_interacao timestamptz,atendido_por text,created_by uuid);
 CREATE FUNCTION public.has_role(a uuid,r text) RETURNS boolean LANGUAGE sql AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=a AND role=r) $$;
 CREATE FUNCTION public.termo_situacao(a uuid) RETURNS jsonb LANGUAGE sql AS $$ SELECT '{"revogado":false,"bloqueadas":[]}'::jsonb $$;
 INSERT INTO auth.users VALUES('${actor}',null);
 INSERT INTO user_roles VALUES('${actor}','moderator');
 INSERT INTO user_unidades VALUES('${actor}','${unit}');
 INSERT INTO telegram_users VALUES('${actor}',123,'conectado');
 INSERT INTO telegram_funcionarios VALUES('${employee}',123,'conectado');
 INSERT INTO cronograma_funcionarios VALUES('${employee}',null,'${unit}',true,'EQUIPE TESTE','recepcao','recepção');
 INSERT INTO telegram_groups VALUES('${unit}','comercial','conectado',-1);
 INSERT INTO follow_ups VALUES('${fu}','${fu}','${unit}','D+7','pendente',null,null);
 INSERT INTO leads VALUES('${fu}','${unit}',true,false,false,'negociacao');
 INSERT INTO formulario_envios_log VALUES('fu-comercial-individual|${unit}|${fu}','${fu}','${unit}','fu_comercial_individual','enviado',7,encode(sha256(convert_to('-1','UTF8')),'hex'));`);
 await db.exec(await readFile('docs/fu-comercial-permissoes-telegram.sql','utf8'));
});
afterEach(async()=>{await db.close();});
const confirm = (u=unit,stage='D+7',tg=123,chat=-1,message=7)=>db.query<{r:any}>(
 'select public.fu_comercial_confirmar_transacional($1::uuid,$2::uuid,$1::uuid,$3::uuid,$4::text,$5::bigint,$6::bigint,$7::bigint) r',[fu,actor,u,stage,tg,chat,message]);
async function denied(){await expect(confirm()).rejects.toThrow();expect((await db.query('select * from interacoes')).rows.length).toBe(0);}
test('recepção ativa com identidade Telegram comum e unidade autorizada confirma com auditoria',async()=>{
 const r=await confirm(); expect(r.rows[0].r.alreadyConfirmed).toBe(false);
 const h=await db.query<{created_by:string,data_interacao:string}>('select created_by,data_interacao from interacoes');
 expect(h.rows[0].created_by).toBe(actor);expect(h.rows[0].data_interacao).toBeTruthy();
});
test('colaborador comercial com identidade CRM explícita também confirma',async()=>{
 await db.exec(`update user_roles set role='user'; update cronograma_funcionarios set user_id='${actor}',cargo=null,setor='comercial';delete from telegram_funcionarios;`);
 expect((await confirm()).rows[0].r.alreadyConfirmed).toBe(false);
});
test('identidade só por nome sem vínculo estável não confirma',async()=>{await db.exec('delete from telegram_funcionarios');await denied();});
test('colaborador inativo não confirma',async()=>{await db.exec('update cronograma_funcionarios set ativo=false');await denied();});
test('papel não comercial não confirma nem ganha acesso administrativo',async()=>{await db.exec("update user_roles set role='gerente'");await denied();});
test('sem vínculo de unidade não confirma',async()=>{await db.exec('delete from user_unidades');await denied();});
test('outra unidade e Setúbal não são autorizadas pela sobrecarga Telegram',async()=>{
 await expect(confirm(other)).rejects.toThrow();await expect(confirm('11111111-1111-1111-1111-111111111111')).rejects.toThrow();
});
test('outras categorias e etapa alterada não confirmam',async()=>{
 await expect(confirm(unit,'M+3')).rejects.toThrow();await expect(confirm(unit,'D+15')).rejects.toThrow();
});
test('mensagem grupo e identidade originais são obrigatórios',async()=>{
 await expect(confirm(unit,'D+7',124)).rejects.toThrow();await expect(confirm(unit,'D+7',123,-2)).rejects.toThrow();await expect(confirm(unit,'D+7',123,-1,8)).rejects.toThrow();
});
test('conta suspensa e PI bloqueado não confirmam',async()=>{
 await db.exec("update auth.users set banned_until=now()+interval '1 day'");await denied();
 await db.exec(`update auth.users set banned_until=null; CREATE OR REPLACE FUNCTION public.termo_situacao(a uuid) RETURNS jsonb LANGUAGE sql AS $$ SELECT '{"revogado":false,"bloqueadas":["${unit}"]}'::jsonb $$;`);await denied();
});
test('vínculo comercial ambíguo não escolhe a primeira pessoa',async()=>{
 await db.exec(`insert into cronograma_funcionarios select '00000000-0000-0000-0000-000000000004', '${actor}',unidade_id,ativo,nome,cargo,setor from cronograma_funcionarios;`);await denied();
});
test('confirmação repetida mantém uma auditoria e o horário original',async()=>{
 const a=(await confirm()).rows[0].r;const b=(await confirm()).rows[0].r;
 expect(b.alreadyConfirmed).toBe(true);expect(b.row.concluido_em).toBe(a.row.concluido_em);
 expect((await db.query('select * from interacoes')).rows.length).toBe(1);
});
test('clientes não podem executar a confirmação privilegiada diretamente',async()=>{
 const r=await db.query<{allowed:boolean}>("select has_function_privilege('authenticated','public.fu_comercial_confirmar_transacional(uuid,uuid,uuid,uuid,text,bigint,bigint,bigint)','EXECUTE') allowed");
 expect(r.rows[0].allowed).toBe(false);
});