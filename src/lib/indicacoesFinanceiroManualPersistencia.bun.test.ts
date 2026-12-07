import { beforeAll, afterAll, it, expect, describe } from 'bun:test';
import { PGlite } from '@electric-sql/pglite';
let db: PGlite;
const U='00000000-0000-0000-0000-000000000000', G='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', R='bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', E='cccccccc-cccc-cccc-cccc-cccccccccccc', I='dddddddd-dddd-dddd-dddd-dddddddddddd';
const meses=()=>[{competencia:'2026-01',devidoCentavos:100,pagoCentavos:100,referencia:'OFICIAL',integralOficial:true},{competencia:'2026-02',devidoCentavos:100,pagoCentavos:100,referencia:'OFICIAL2',integralOficial:true}];
const como=async(u:string)=>{await db.exec('RESET ROLE'); await db.query('UPDATE auth.atual SET uid=$1',[u]); await db.exec('SET ROLE authenticated');};
const revisar=(m=meses(),anterior:string|null=null,abc=3,contrato='42',ref='CONTRATO')=>db.query<any>('SELECT public.indicacoes_financeiro_revisar($1,$2,$3,$4,true,$5::jsonb,$6) id',[I,abc,contrato,ref,JSON.stringify(m),anterior]).then(r=>r.rows[0].id as string);
beforeAll(async()=>{
 db=new PGlite(); await db.exec(`
 CREATE ROLE authenticated; CREATE ROLE anon; CREATE ROLE service_role;
 CREATE SCHEMA auth; CREATE TABLE auth.atual(uid uuid); INSERT INTO auth.atual VALUES('${G}');
 CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS 'SELECT uid FROM auth.atual LIMIT 1';
 GRANT USAGE ON SCHEMA auth TO authenticated; GRANT SELECT ON auth.atual TO authenticated;
 CREATE TABLE user_roles(user_id uuid,role text); CREATE TABLE user_unidades(user_id uuid,unidade_id uuid);
 CREATE FUNCTION public.has_role(u uuid,r text) RETURNS boolean LANGUAGE sql SECURITY DEFINER AS 'SELECT EXISTS(SELECT 1 FROM user_roles WHERE user_id=u AND role=r)';
 INSERT INTO user_roles VALUES('${G}','gerente'),('${R}','moderator'),('${E}','gerente'); INSERT INTO user_unidades VALUES('${G}','${U}'),('${R}','${U}'),('${E}','eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee');
 CREATE TABLE public.indicacoes_registro(id uuid PRIMARY KEY,unidade_id uuid,indicado_abc_id bigint,indicador_abc_id bigint,status text,substitui_registro_id uuid);
 INSERT INTO indicacoes_registro VALUES('${I}','${U}',3,1,'confirmada',NULL);
 CREATE TABLE public.indicacoes_registro_historico(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),registro_id uuid,unidade_id uuid,acao text,dados jsonb,usuario_id uuid,criado_em timestamptz DEFAULT clock_timestamp());
 GRANT SELECT ON public.indicacoes_registro_historico TO authenticated; GRANT ALL ON public.indicacoes_registro_historico TO service_role;
 ALTER TABLE public.indicacoes_registro_historico ENABLE ROW LEVEL SECURITY;
 CREATE POLICY legado ON public.indicacoes_registro_historico FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM user_unidades WHERE user_id=auth.uid() AND unidade_id=indicacoes_registro_historico.unidade_id));
 GRANT SELECT ON user_unidades TO authenticated;
 CREATE FUNCTION public.imutavel() RETURNS trigger LANGUAGE plpgsql AS $$BEGIN RAISE EXCEPTION 'registro_imutavel'; END$$;
 CREATE TRIGGER imutavel BEFORE UPDATE OR DELETE ON indicacoes_registro_historico FOR EACH ROW EXECUTE FUNCTION public.imutavel();
 `); await db.exec(await Bun.file('docs/indicacoes/candidatos/fase7-financeiro-manual.sql').text()); await como(G);
});
afterAll(async()=>await db.close());
describe('Fase 7 — persistência descartável, sem banco compartilhado',()=>{
 let primeiro:string,segundo:string;
 it('recusa recepção, gerente de outra unidade e usuário não autenticado',async()=>{
  for(const u of [R,E]){await como(u); await expect(revisar()).rejects.toThrow('gerencia_unidade_obrigatoria');}
  await db.exec('RESET ROLE; UPDATE auth.atual SET uid=NULL; SET ROLE authenticated'); await expect(revisar()).rejects.toThrow('gerencia_unidade_obrigatoria'); await como(G);
 });
 it('valida identidade e contrato, sem inferência por nome',async()=>{await expect(revisar(meses(),null,4)).rejects.toThrow('identidade_invalida'); await expect(revisar(meses(),null,3,'')).rejects.toThrow('contrato_referencia_obrigatorios');});
 it('guarda responsável/hora, duas competências e nenhuma elegibilidade final',async()=>{
  primeiro=await revisar(); const h=(await db.query<any>('SELECT * FROM indicacoes_registro_historico WHERE id=$1',[primeiro])).rows[0]; expect(h.usuario_id).toBe(G); expect(h.criado_em).toBeTruthy(); expect(h.dados.estado).toBe('evidencia_manual_validada'); expect(h.dados.elegibilidadeFinal).toBe(false); expect(h.dados.beneficioSimulado).toBeNull();
 });
 it('repetição não duplica revisão',async()=>{expect(await revisar()).toBe(primeiro);expect((await db.query<any>('SELECT count(*)::int n FROM indicacoes_registro_historico')).rows[0].n).toBe(1);});
 it('revisão exige versão anterior e mantém o original imutável',async()=>{const m=meses();m[1].integralOficial=false;await expect(revisar(m)).rejects.toThrow('revisao_desatualizada');segundo=await revisar(m,primeiro); const h=(await db.query<any>('SELECT dados FROM indicacoes_registro_historico WHERE id=$1',[segundo])).rows[0];expect(h.dados.anterior).toBe(primeiro);expect(h.dados.estado).toBe('conferencia_financeira_pendente');expect((await db.query<any>('SELECT count(*)::int n FROM indicacoes_registro_historico')).rows[0].n).toBe(2);});
 it('RLS oculta detalhe financeiro da recepção, status não retorna valores',async()=>{await como(R);expect((await db.query('SELECT * FROM indicacoes_registro_historico')).rows).toHaveLength(0);const r=(await db.query<any>('SELECT * FROM indicacoes_financeiro_status($1)',[U])).rows[0];expect(Object.keys(r).sort()).toEqual(['estado','registro_id']);expect(r.estado).toBe('conferencia_financeira_pendente');await expect(revisar()).rejects.toThrow('gerencia_unidade_obrigatoria');await como(G);});
 it('sem escrita direta e revisão imutável mesmo para o dono do banco',async()=>{await expect(db.exec("INSERT INTO indicacoes_registro_historico(acao) VALUES('financeiro_manual')")).rejects.toThrow('permission denied');await db.exec('RESET ROLE');await expect(db.exec("UPDATE indicacoes_registro_historico SET acao='X'")).rejects.toThrow('registro_imutavel');await expect(db.exec('DELETE FROM indicacoes_registro_historico')).rejects.toThrow('registro_imutavel');await como(G);});
 it('competências repetidas não validam dois pagamentos e um mês aguarda segundo',async()=>{const m=meses();m[1].competencia=m[0].competencia;const a=await revisar(m,segundo);expect((await db.query<any>('SELECT dados FROM indicacoes_registro_historico WHERE id=$1',[a])).rows[0].dados.estado).toBe('conferencia_financeira_pendente');const b=await revisar(meses().slice(0,1),a);expect((await db.query<any>('SELECT dados FROM indicacoes_registro_historico WHERE id=$1',[b])).rows[0].dados.estado).toBe('segundo_pagamento_pendente');});
 it('status recusa outra unidade e indicação substituída não aceita revisão',async()=>{await expect(db.query('SELECT * FROM indicacoes_financeiro_status($1)',['eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee'])).rejects.toThrow('unidade_nao_autorizada');await db.exec('RESET ROLE');await db.query('INSERT INTO indicacoes_registro VALUES(gen_random_uuid(),$1,3,2,\'confirmada\',$2)',[U,I]);await como(G);await expect(revisar()).rejects.toThrow('registro_substituido');});
});
