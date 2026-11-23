import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Dedicated local PostgreSQL, no managed PG environment, no network or hosted writes.
const dir = mkdtempSync(join(tmpdir(), 'birthday-rpc-'));
const port = '55439';
const local = ['-h',dir,'-p',port,'-U','lovable','-d','postgres','-X','-q','-A','-t','-v','ON_ERROR_STOP=1'];
const command = (name: string, args: string[]) => execFileSync('setpriv',['--reuid=1000','--regid=1000','--clear-groups',name,...args],{encoding:'utf8',stdio:['pipe','pipe','pipe']});
const sql = (query: string) => execFileSync('psql',[...local,'-c',query],{encoding:'utf8'}).trim();
const rpc = `public.retencao_aniversario_confirmar('00000000-0000-0000-0000-000000000003',123,-456,789)`;
const result = (mutation = '', call = rpc) => JSON.parse(sql(`BEGIN; ${mutation ? mutation + ';' : ''} SELECT ${call}; ROLLBACK;`));
beforeAll(() => {
 execFileSync('chown',['lovable:lovable',dir]);
 command('initdb',['-D',join(dir,'data'),'-A','trust','--no-locale']);
 command('pg_ctl',['-D',join(dir,'data'),'-l',join(dir,'server.log'),'-o',`-k ${dir} -p ${port} -c listen_addresses=''`,'-w','start']);
 sql(readFileSync(join(import.meta.dir,'aniversario-confirmacao-fixture.sql'),'utf8'));
 sql(readFileSync(join(import.meta.dir,'aniversario-confirmacao.sql'),'utf8'));
});
afterAll(() => { try { command('pg_ctl',['-D',join(dir,'data'),'-m','immediate','stop']); } finally { rmSync(dir,{recursive:true,force:true}); } });
describe('RPC de aniversário — PostgreSQL fictício', () => {
 test('recepcionista ativo registra usuário e data no servidor', () => {
  const r = result(); expect(r.ok).toBe(true); expect(r.duplicado).toBe(false);
  expect(r.confirmado_por).toBe('00000000-0000-0000-0000-000000000001');
  expect(Number.isFinite(Date.parse(r.confirmado_em))).toBe(true);
 });
 test('comercial ativo autorizado', () => expect(result("UPDATE cronograma_funcionarios SET cargo='outro',setor='comercial'").ok).toBe(true));
 for (const [nome,unit,os] of [
  ['Boa Viagem','f3d048da-31d7-48df-b1f1-7e2a809c9a9a','26a78d7b-74c5-4685-a472-573ff4d1b235'],
  ['Madalena','b4df0ba8-7fa8-4f28-8924-d5ce6a9b50c6','c2011c2f-5f1a-4231-b649-02eaa8d55805'],
 ]) test(`${nome}: aluno, colaborador e grupo da mesma unidade autorizados`, () => {
  const mutation = ['user_unidades','cronograma_funcionarios','telegram_groups','retencao_execucoes'].map(t=>`UPDATE ${t} SET unidade_id='${unit}'`).join(';') +
   `; UPDATE unidades SET id='${unit}'; UPDATE retencao_execucoes SET aluno_ref='${os}:aluno-ficticio'; UPDATE retencao_execucoes SET chave=jsonb_build_array('aniversario',unidade_id::text,aluno_ref,referencia::text)::text`;
  expect(result(mutation).ok).toBe(true);
 });
 test('moderator da recepção autorizado', () => expect(result("UPDATE user_roles SET role='moderator'").ok).toBe(true));
 test('admin não substitui identidade comercial', () => expect(result("UPDATE user_roles SET role='admin'").ok).toBe(false));
 test('colaborador inativo bloqueado', () => expect(result('UPDATE cronograma_funcionarios SET ativo=false').ok).toBe(false));
 test('coordenador bloqueado', () => expect(result("UPDATE user_roles SET role='coordenador'").ok).toBe(false));
 test('setor não autorizado bloqueado', () => expect(result("UPDATE cronograma_funcionarios SET cargo='treinador',setor='tecnico'").ok).toBe(false));
 test('conta suspensa bloqueada', () => expect(result("UPDATE auth.users SET banned_until='2999-01-01'").ok).toBe(false));
 test('conta apagada bloqueada', () => expect(result('DELETE FROM auth.users').ok).toBe(false));
 test('sem vínculo de unidade bloqueado', () => expect(result('DELETE FROM user_unidades').ok).toBe(false));
 test('Telegram desconectado bloqueado', () => expect(result("UPDATE telegram_users SET status='desconectado'").ok).toBe(false));
 test('Telegram ambíguo bloqueado', () => expect(result('INSERT INTO telegram_users SELECT * FROM telegram_users').ok).toBe(false));
 test('colaborador ambíguo bloqueado', () => expect(result('INSERT INTO cronograma_funcionarios SELECT * FROM cronograma_funcionarios').ok).toBe(false));
 test('PI pendente na unidade bloqueado', () => expect(result(`UPDATE test_pi SET resultado='{"revogado":false,"bloqueadas":["00000000-0000-0000-0000-000000000000"]}'`).ok).toBe(false));
 test('PI revogado bloqueado', () => expect(result(`UPDATE test_pi SET resultado='{"revogado":true,"bloqueadas":[]}'`).ok).toBe(false));
 test('PI ausente não concede acesso', () => expect(result('DELETE FROM test_pi').ok).toBe(false));
 test('grupo errado bloqueado', () => expect(result('',rpc.replace('-456','-457')).ok).toBe(false));
 test('grupo de outra unidade bloqueado', () => expect(result("UPDATE telegram_groups SET unidade_id='00000000-0000-0000-0000-000000000001'").ok).toBe(false));
 test('mensagem original errada bloqueada', () => expect(result('',rpc.replace('789','790')).ok).toBe(false));
 test('aluno de outra unidade bloqueado', () => expect(result("UPDATE retencao_execucoes SET aluno_ref='26a78d7b-74c5-4685-a472-573ff4d1b235:outro'").ok).toBe(false));
 test('identidade da chave adulterada bloqueada', () => expect(result("UPDATE retencao_execucoes SET chave='[]'").ok).toBe(false));
 test('aviso não enviado bloqueado', () => expect(result("UPDATE retencao_execucoes SET status='incerto'").ok).toBe(false));
 test('duplicidade preserva autor e horário originais', () => {
  const r = result(`UPDATE retencao_execucoes SET confirmado_em='2026-11-23T17:30:00Z',confirmado_por='00000000-0000-0000-0000-000000000001'`);
  expect(r.ok).toBe(true); expect(r.duplicado).toBe(true); expect(Date.parse(r.confirmado_em)).toBe(Date.parse('2026-11-23T17:30:00Z'));
 });
 test('recusa não grava confirmação', () => {
  expect(sql(`BEGIN; UPDATE cronograma_funcionarios SET ativo=false; DO $$ BEGIN PERFORM ${rpc}; END $$; SELECT confirmado_em IS NULL AND confirmado_por IS NULL FROM retencao_execucoes; ROLLBACK;`)).toBe('t');
 });
 test('duas confirmações concorrentes gravam uma vez', async () => {
  const run = promisify(execFile);
  const results = await Promise.all([1,2].map(()=>run('psql',[...local,'-c',`SELECT ${rpc}`])));
  const rows = results.map(r=>JSON.parse(r.stdout.trim()));
  expect(rows.filter(r=>r.duplicado===false)).toHaveLength(1);
  expect(rows.filter(r=>r.duplicado===true)).toHaveLength(1);
  expect(rows[0].confirmado_em).toBe(rows[1].confirmado_em);
  sql('UPDATE retencao_execucoes SET confirmado_em=NULL,confirmado_por=NULL');
 });
 test('anon e authenticated não executam RPC; service_role executa', () => {
  for (const role of ['anon','authenticated']) expect(sql(`SELECT has_function_privilege('${role}','public.retencao_aniversario_confirmar(uuid,bigint,bigint,bigint)','EXECUTE')`)).toBe('f');
  expect(sql(`SELECT has_function_privilege('service_role','public.retencao_aniversario_confirmar(uuid,bigint,bigint,bigint)','EXECUTE')`)).toBe('t');
 });
});