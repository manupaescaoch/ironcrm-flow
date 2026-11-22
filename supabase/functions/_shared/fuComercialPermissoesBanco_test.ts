// Isolated in-memory database: validates the Telegram commercial confirmation permissions
// without touching real data or sending messages.
import { PGlite } from 'npm:@electric-sql/pglite@0.5.17';
const SQL_PATH = Deno.env.get('FCC_SQL') ?? new URL('../../../drizzle/migrations/0071_fu_comercial_confirmacao_perfil_crm.sql', import.meta.url).pathname;
const BV = 'f3d048da-31d7-48df-b1f1-7e2a809c9a9a', MAD = 'b4df0ba8-7fa8-4f28-8924-d5ce6a9b50c6', SET = '00000000-0000-0000-0000-000000000000';
const CHAT: Record<string, number> = { [BV]: -100, [MAD]: -200, [SET]: -300 };
const STUB = `
create schema auth; create table auth.users(id uuid primary key, banned_until timestamptz, raw_user_meta_data jsonb default '{}');
create type app_role as enum('admin','moderator','user','coordenador','gerente');
create table user_roles(user_id uuid, role app_role);
create function has_role(u uuid, r app_role) returns boolean language sql as $$ select exists(select 1 from user_roles where user_id=u and role=r) $$;
create table user_unidades(user_id uuid, unidade_id uuid);
create table telegram_users(user_id uuid, telegram_user_id bigint, status text);
create table cronograma_funcionarios(id uuid primary key default gen_random_uuid(), unidade_id uuid, nome text, ativo boolean, cargo text, setor text, user_id uuid);
create table telegram_funcionarios(funcionario_id uuid, telegram_user_id bigint, status text);
create table termo_stub(uid uuid primary key, revogado boolean, bloqueadas jsonb);
create function termo_situacao(_uid uuid) returns jsonb language sql as $$ select coalesce((select jsonb_build_object('revogado',revogado,'bloqueadas',bloqueadas) from termo_stub where uid=_uid), '{"revogado":false,"bloqueadas":[]}'::jsonb) $$;
create table telegram_groups(unidade_id uuid, group_type text, status text, telegram_chat_id bigint);
create table follow_ups(id uuid primary key, lead_id uuid, unidade_id uuid, tipo text, status text, concluido_em timestamptz, concluido_por text);
create table formulario_envios_log(idempotency_key text, resposta_id uuid, unidade_id uuid, tipo_formulario text, status text, telegram_message_id bigint, destino_grupo_hash text);
create table leads(id uuid primary key, unidade_id uuid, ativo boolean, is_matriculado boolean, pausado_fu boolean, status_funil text);
create table interacoes(id uuid primary key, lead_id uuid, unidade_id uuid, tipo text, descricao text, data_interacao timestamptz, atendido_por text, created_by uuid);
create role anon; create role authenticated; create role service_role;
insert into telegram_groups values('${BV}','comercial','conectado',${CHAT[BV]}),('${MAD}','comercial','conectado',${CHAT[MAD]}),('${SET}','comercial','conectado',${CHAT[SET]});`;

let n = 0;
const uid = () => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`;
async function setup() {
  const db = new PGlite();
  await db.exec(STUB);
  await db.exec(await Deno.readTextFile(SQL_PATH));
  return db;
}
async function pessoa(db: PGlite, o: { unidade: string; roles: string[]; tg?: number | null; nome?: string; banned?: boolean }) {
  const id = uid();
  await db.query(`insert into auth.users values($1,$2,$3)`, [id, o.banned ? '2999-01-01' : null, JSON.stringify({ full_name: o.nome ?? 'Pessoa Teste' })]);
  for (const r of o.roles) await db.query(`insert into user_roles values($1,$2)`, [id, r]);
  await db.query(`insert into user_unidades values($1,$2)`, [id, o.unidade]);
  if (o.tg) await db.query(`insert into telegram_users values($1,$2,'conectado')`, [id, o.tg]);
  return id;
}
async function aviso(db: PGlite, unidade: string, tipo = 'D+7', message = 7) {
  const fu = uid(), lead = uid();
  await db.query(`insert into leads values($1,$2,true,false,false,'novo')`, [lead, unidade]);
  await db.query(`insert into follow_ups values($1,$2,$3,$4,'pendente',null,null)`, [fu, lead, unidade, tipo]);
  await db.query(`insert into formulario_envios_log values($1,$2,$3,'fu_comercial_individual','enviado',$4,encode(sha256(convert_to($5::text,'UTF8')),'hex'))`,
    [`fu-comercial-individual|${unidade}|${fu}`, fu, unidade, message, String(CHAT[unidade])]);
  return { fu, lead, unidade, tipo };
}
async function confirmar(db: PGlite, a: { fu: string; lead: string; unidade: string; tipo: string }, actor: string, tg: number, o: { chat?: number; message?: number; unidade?: string } = {}) {
  const r = await db.query<{ r: any }>(`select public.fu_comercial_confirmar_transacional($1,$2,$3,$4,$5,$6,$7,$8) r`,
    [a.fu, actor, a.lead, o.unidade ?? a.unidade, a.tipo, tg, o.chat ?? CHAT[o.unidade ?? a.unidade], o.message ?? 7]);
  return r.rows[0].r;
}
async function recusa(p: Promise<unknown>, motivo: string) {
  try { await p; } catch { return; }
  throw new Error(`Deveria recusar: ${motivo}`);
}

Deno.test('Recepção de Boa Viagem com perfil, unidade e Telegram do CRM confirma, sem cadastro de funcionário', async () => {
  const db = await setup();
  const actor = await pessoa(db, { unidade: BV, roles: ['moderator'], tg: 11, nome: 'Ana Recepção' });
  const a = await aviso(db, BV);
  const r = await confirmar(db, a, actor, 11);
  if (r.alreadyConfirmed !== false || r.row.status !== 'concluido' || r.row.concluido_por !== 'ANA RECEPÇÃO') throw new Error(JSON.stringify(r));
  const h = await db.query<{ created_by: string; atendido_por: string }>(`select created_by, atendido_por from interacoes where lead_id=$1`, [a.lead]);
  if (h.rows.length !== 1 || h.rows[0].created_by !== actor) throw new Error('Auditoria sem o usuário que confirmou');
});
Deno.test('Comercial de Madalena vinculado ao funcionário pelo Telegram confirma e registra o nome do cadastro', async () => {
  const db = await setup();
  const actor = await pessoa(db, { unidade: MAD, roles: ['user'], tg: 22 });
  const { rows } = await db.query<{ id: string }>(`insert into cronograma_funcionarios(unidade_id,nome,ativo,cargo,setor) values($1,'MARIA COMERCIAL',true,'recepcao','recepção') returning id`, [MAD]);
  await db.query(`insert into telegram_funcionarios values($1,22,'conectado')`, [rows[0].id]);
  const r = await confirmar(db, await aviso(db, MAD), actor, 22);
  if (r.row.concluido_por !== 'MARIA COMERCIAL') throw new Error(JSON.stringify(r));
});
Deno.test('Segundo clique não duplica confirmação nem histórico', async () => {
  const db = await setup();
  const actor = await pessoa(db, { unidade: BV, roles: ['moderator'], tg: 33 });
  const a = await aviso(db, BV);
  const first = await confirmar(db, a, actor, 33);
  const second = await confirmar(db, a, actor, 33);
  const h = await db.query(`select 1 from interacoes where lead_id=$1`, [a.lead]);
  if (second.alreadyConfirmed !== true || second.row.concluido_em !== first.row.concluido_em || h.rows.length !== 1) throw new Error('Duplicou');
});
Deno.test('Recusas: sem Telegram, outra unidade, Setúbal, admin, gerente, coordenador, inativo, termo, suspenso, mensagem, grupo e etapa', async () => {
  const db = await setup();
  const ok = await pessoa(db, { unidade: BV, roles: ['moderator'], tg: 40 });
  await recusa(confirmar(db, await aviso(db, BV), ok, 999), 'Telegram não vinculado');
  await recusa(confirmar(db, await aviso(db, MAD), ok, 40), 'outra unidade');
  const set = await pessoa(db, { unidade: SET, roles: ['user'], tg: 41 });
  await recusa(confirmar(db, await aviso(db, SET), set, 41), 'Setúbal fora deste caminho');
  for (const [role, tg] of [['admin', 42], ['gerente', 43], ['coordenador', 44]] as const) {
    const p = await pessoa(db, { unidade: BV, roles: [role], tg });
    await recusa(confirmar(db, await aviso(db, BV), p, tg), `papel ${role}`);
  }
  const inativo = await pessoa(db, { unidade: BV, roles: ['moderator'], tg: 45 });
  await db.query(`insert into cronograma_funcionarios(unidade_id,nome,ativo,cargo,setor,user_id) values($1,'X',false,'recepcao','recepção',$2)`, [BV, inativo]);
  await recusa(confirmar(db, await aviso(db, BV), inativo, 45), 'funcionário inativo');
  const termo = await pessoa(db, { unidade: BV, roles: ['moderator'], tg: 46 });
  await db.query(`insert into termo_stub values($1,false,$2)`, [termo, JSON.stringify([BV])]);
  await recusa(confirmar(db, await aviso(db, BV), termo, 46), 'termo pendente');
  const ban = await pessoa(db, { unidade: BV, roles: ['moderator'], tg: 47, banned: true });
  await recusa(confirmar(db, await aviso(db, BV), ban, 47), 'suspenso');
  await recusa(confirmar(db, await aviso(db, BV), ok, 40, { message: 8 }), 'mensagem diferente');
  await recusa(confirmar(db, await aviso(db, BV), ok, 40, { chat: CHAT[MAD] }), 'grupo diferente');
  await recusa(confirmar(db, await aviso(db, BV, 'D+30'), ok, 40), 'etapa fora do FU Comercial');
  const pend = await db.query(`select 1 from follow_ups where status='concluido'`);
  if (pend.rows.length !== 0) throw new Error('Alguma recusa concluiu o FU');
});
