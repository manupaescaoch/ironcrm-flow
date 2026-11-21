import { beforeAll, afterAll, it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
const db=new PGlite();
const id='10000000-0000-4000-8000-000000000001';
const indicador='10000000-0000-4000-8000-000000000002';
const indicado='10000000-0000-4000-8000-000000000003';
beforeAll(async()=>{
  await db.exec(`CREATE SCHEMA auth; CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT NULL::uuid $$;
    CREATE TABLE leads(id uuid PRIMARY KEY,unidade_id uuid);
    CREATE TABLE interacoes(id uuid PRIMARY KEY,lead_id uuid,unidade_id uuid,quem_indicou text,indicador_lead_id uuid,indicacao_vinculada_em timestamptz,indicacao_vinculada_por uuid);
    INSERT INTO interacoes VALUES('${id}','${indicado}',NULL,'ORIGEM PRESERVADA','${indicador}','2026-11-21T15:26:00Z',NULL);`);
  await db.exec(readFileSync(new URL('./protecoes-legadas.fixture.sql',import.meta.url),'utf8'));
},30000);
afterAll(()=>db.close());
it('função instalada recusa trocar indicador consolidado',async()=>{
  await expect(db.query('UPDATE interacoes SET indicador_lead_id=$1 WHERE id=$2',[indicado,id])).rejects.toThrow('não pode ser alterada');
  expect((await db.query<any>('SELECT indicador_lead_id FROM interacoes WHERE id=$1',[id])).rows[0].indicador_lead_id).toBe(indicador);
});
it('função instalada recusa apagar indicação consolidada',async()=>{
  await expect(db.query('DELETE FROM interacoes WHERE id=$1',[id])).rejects.toThrow('não pode ser excluída');
  expect((await db.query('SELECT id FROM interacoes WHERE id=$1',[id])).rows.length).toBe(1);
});
it('função instalada recusa apagar texto original ou desassociar consolidado',async()=>{
  await expect(db.query('UPDATE interacoes SET quem_indicou=NULL WHERE id=$1',[id])).rejects.toThrow('não pode ser alterada');
  await expect(db.query('UPDATE interacoes SET indicador_lead_id=NULL WHERE id=$1',[id])).rejects.toThrow('não pode ser alterada');
});