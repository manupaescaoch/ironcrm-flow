import { beforeEach, afterEach, describe, expect, it } from 'bun:test';
import { PGlite } from '@electric-sql/pglite';
let db: PGlite;
const unit = '00000000-0000-0000-0000-000000000000', recep = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
beforeEach(async () => {
  db = new PGlite();
  await db.exec(`CREATE ROLE authenticated; CREATE ROLE anon; CREATE ROLE service_role;
    CREATE SCHEMA auth; CREATE TABLE auth.atual(uid uuid); INSERT INTO auth.atual VALUES('${recep}');
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS 'SELECT uid FROM auth.atual LIMIT 1';
    CREATE TABLE unidades(id uuid,ativo boolean); INSERT INTO unidades VALUES('${unit}',true);
    CREATE TABLE user_roles(user_id uuid,role text); INSERT INTO user_roles VALUES('${recep}','user');
    CREATE TABLE user_unidades(user_id uuid,unidade_id uuid); INSERT INTO user_unidades VALUES('${recep}','${unit}');
    CREATE TABLE user_paginas_permitidas(user_id uuid,paginas text[]);
    CREATE TABLE bloqueadas(unidade_id uuid);
    CREATE FUNCTION termo_unidades_bloqueadas() RETURNS uuid[] LANGUAGE sql AS 'SELECT coalesce(array_agg(unidade_id), ARRAY[]::uuid[]) FROM bloqueadas';
    CREATE FUNCTION user_has_unidade_access(u uuid,v uuid) RETURNS boolean LANGUAGE sql AS 'SELECT EXISTS(SELECT 1 FROM user_unidades WHERE user_id=u AND unidade_id=v) OR EXISTS(SELECT 1 FROM user_roles WHERE user_id=u AND role=''admin'')';
    CREATE TABLE evo_alunos_espelho(unidade_id uuid,evo_id bigint,nome text,status text,sincronizado_em timestamptz,telefones text[]);
    INSERT INTO evo_alunos_espelho VALUES('${unit}',1,'ALUNO','Active',now(),ARRAY['privado']);
    CREATE FUNCTION indicacoes_registro_imutavel() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'registro_imutavel'; END; $$;`);
  await db.exec(await Bun.file('drizzle/migrations/0100_indicacoes_fase5_busca_historico.sql').text());
});
afterEach(async () => { await db.close(); });
const ler = () => db.query('SELECT * FROM indicacoes_cadastro($1)', [unit]);
const gravar = (mes = '2026-12', resultado = '{}') => db.query('SELECT indicacoes_simulacao_registrar($1,$2,1,\'v1\',\'{}\'::jsonb,$3::jsonb,\'Conferência manual\') id', [unit, mes, resultado]);
describe('Fase 5: busca mínima e histórico preparado, banco descartável', () => {
  it('recepção vinculada lê só código/nome/status/sincronização', async () => { const r = (await ler()).rows[0]; expect(Object.keys(r)).toEqual(['evo_id', 'nome', 'status', 'sincronizado_em']); expect(r.nome).toBe('ALUNO'); });
  it('sem papel ou vínculo a busca falha', async () => { await db.exec('DELETE FROM user_roles'); await expect(ler()).rejects.toThrow('unidade_nao_autorizada'); await db.exec(`INSERT INTO user_roles VALUES('${recep}','user'); DELETE FROM user_unidades`); await expect(ler()).rejects.toThrow('unidade_nao_autorizada'); });
  it('unidade inativa, sessão bloqueada e restrição de página são respeitadas', async () => {
    await db.exec('UPDATE unidades SET ativo=false'); await expect(ler()).rejects.toThrow();
    await db.exec(`UPDATE unidades SET ativo=true; INSERT INTO bloqueadas VALUES('${unit}')`); await expect(ler()).rejects.toThrow();
    await db.exec(`DELETE FROM bloqueadas; INSERT INTO user_paginas_permitidas VALUES('${recep}',ARRAY['/crm'])`); await expect(ler()).rejects.toThrow();
  });
  it('mesmo admin não busca outra unidade e página acima do limite é rejeitada', async () => { await db.exec(`INSERT INTO user_roles VALUES('${recep}','admin')`); await expect(db.query('SELECT * FROM indicacoes_cadastro($1)', ['bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'])).rejects.toThrow(); await expect(db.query('SELECT * FROM indicacoes_cadastro($1,0,1000)', [unit])).rejects.toThrow('paginacao_invalida'); });
  it('mesma evidência não duplica e alteração preserva revisão anterior', async () => { const a = (await gravar()).rows[0]; expect((await gravar()).rows[0]).toEqual(a); await gravar('2026-12', '{"pendente":"pagamento"}'); expect((await db.query('SELECT count(*)::int n FROM indicacoes_beneficios_revalidacoes')).rows[0]).toEqual({ n: 2 }); await gravar('2027-01'); expect((await db.query('SELECT count(*)::int n FROM indicacoes_beneficios_revalidacoes')).rows[0]).toEqual({ n: 3 }); });
  it('histórico não pode ser editado/apagado ou registrar concessão real', async () => { await gravar(); await expect(db.exec('DELETE FROM indicacoes_beneficios_revalidacoes')).rejects.toThrow('registro_imutavel'); await expect(db.exec('UPDATE indicacoes_beneficios_revalidacoes SET simulacao=false')).rejects.toThrow('registro_imutavel'); await expect(gravar('2026-13')).rejects.toThrow('simulacao_invalida'); });
  it('usuário comum e anônimo não gravam simulações', async () => { await db.exec('SET ROLE authenticated'); await expect(gravar()).rejects.toThrow('permission denied'); await db.exec('RESET ROLE; SET ROLE anon'); await expect(ler()).rejects.toThrow('permission denied'); });
});