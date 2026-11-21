import { beforeAll, afterAll, it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
const db = new PGlite();
const unidade='10000000-0000-4000-8000-000000000001';
const outra='10000000-0000-4000-8000-000000000002';
const indicado='10000000-0000-4000-8000-000000000003';
const indicador='10000000-0000-4000-8000-000000000004';
const uid='10000000-0000-4000-8000-000000000005';
const id='10000000-0000-4000-8000-000000000006';
const evidencia={confirmacao_expressa:true,criterio:'cadastro_aluno',observacao:'CADASTRO CONFERIDO PRESENCIALMENTE'};
const vincular=(e: unknown=evidencia, aluno=indicador)=>db.query('UPDATE interacoes SET indicador_lead_id=$1,indicacao_evidencia=$2::jsonb WHERE id=$3 RETURNING indicacao_evidencia',[aluno,JSON.stringify(e),id]);
beforeAll(async()=>{
  await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
    CREATE FUNCTION public.has_role(u uuid,r text) RETURNS boolean LANGUAGE sql AS $$ SELECT current_setting('test.admin',true)='true' $$;
    CREATE TABLE leads(id uuid PRIMARY KEY, unidade_id uuid,nome text,telefone text,is_matriculado boolean);
    CREATE TABLE user_unidades(user_id uuid,unidade_id uuid);
    CREATE TABLE interacoes(id uuid PRIMARY KEY,lead_id uuid,unidade_id uuid,quem_indicou text,indicador_lead_id uuid,indicacao_vinculada_em timestamptz,indicacao_vinculada_por uuid);
    INSERT INTO leads VALUES('${indicado}','${unidade}','INDICADO','81912345678',true),('${indicador}','${unidade}','INDICADOR','81987654321',true);
    INSERT INTO user_unidades VALUES('${uid}','${unidade}');
    INSERT INTO interacoes(id,lead_id,unidade_id,quem_indicou) VALUES('${id}','${indicado}','${unidade}','NOME LEGADO');
    SELECT set_config('test.uid','${uid}',false),set_config('test.admin','false',false);`);
  await db.exec(readFileSync(new URL('./conciliacao-evidencia.sql',import.meta.url),'utf8'));
},30000);
afterAll(()=>db.close());
it('migração aditiva preserva legado sem inventar evidência',async()=>{
  const r=(await db.query<any>('select quem_indicou,indicador_lead_id,indicacao_evidencia from interacoes')).rows[0];
  expect(r).toEqual({quem_indicou:'NOME LEGADO',indicador_lead_id:null,indicacao_evidencia:null});
});
it('exige confirmação expressa booleana, não string nem seleção sozinha',async()=>{
  for(const e of [null,{}, {...evidencia,confirmacao_expressa:false},{...evidencia,confirmacao_expressa:'true'}]) await expect(vincular(e)).rejects.toThrow('expressamente');
});
it('exige critério e evidência de 10 a 500 caracteres',async()=>{
  for(const e of [{...evidencia,criterio:'nome_igual'}, {...evidencia,observacao:'CURTA'}, {...evidencia,observacao:'A'.repeat(501)}]) await expect(vincular(e)).rejects.toThrow('10 a 500');
});
it('recusa usuário não autenticado',async()=>{
  await db.exec("SELECT set_config('test.uid','',false)");
  try{await expect(vincular()).rejects.toThrow('autenticado');}finally{await db.exec(`SELECT set_config('test.uid','${uid}',false)`);}
});
it('recusa unidade fora do vínculo mesmo com acesso técnico ao banco',async()=>{
  await db.exec('DELETE FROM user_unidades');
  try{await expect(vincular()).rejects.toThrow('Unidade não autorizada');}finally{await db.exec(`INSERT INTO user_unidades VALUES('${uid}','${unidade}')`);}
});
it('não aceita candidato de outra unidade nem autoindicação',async()=>{
  await db.exec(`UPDATE leads SET unidade_id='${outra}' WHERE id='${indicador}'`);
  try{await expect(vincular()).rejects.toThrow('Identidades inválidas');}finally{await db.exec(`UPDATE leads SET unidade_id='${unidade}' WHERE id='${indicador}'`);}
  await expect(vincular(evidencia,indicado)).rejects.toThrow('Identidades inválidas');
});
it('registra usuário/data/identidades/dados mínimos no servidor e ignora valores forjados',async()=>{
  const before=Date.now();
  await vincular({...evidencia,usuario_id:'FORJADO',confirmada_em:'1999-01-01',telefone_final:'1234'});
  const e=(await db.query<any>('select indicacao_evidencia from interacoes')).rows[0].indicacao_evidencia;
  expect(e.usuario_id).toBe(uid); expect(Date.parse(e.confirmada_em)).toBeGreaterThanOrEqual(before-1000);
  expect(e.nome_original).toBe('NOME LEGADO'); expect(e.nome_conferido).toBe('INDICADOR'); expect(e.telefone_final).toBe('4321');
  expect(e.indicador_lead_id).toBe(indicador); expect(e.lead_indicado_id).toBe(indicado); expect(e.unidade_id).toBe(unidade);
  expect(e.observacao).toBe(evidencia.observacao); expect('abc_id' in e).toBe(false); expect('telefone' in e).toBe(false);
});
it('evidência de vínculo confirmado é imutável',async()=>{
  await expect(db.query('UPDATE interacoes SET indicacao_evidencia=NULL WHERE id=$1',[id])).rejects.toThrow('não podem ser alterados');
});
it('não transfere vínculo confirmado para outra unidade ou indicado',async()=>{
  await expect(db.query('UPDATE interacoes SET unidade_id=$1 WHERE id=$2',[outra,id])).rejects.toThrow('não podem ser alterados');
  await expect(db.query('UPDATE interacoes SET lead_id=$1 WHERE id=$2',[indicador,id])).rejects.toThrow('não podem ser alterados');
});