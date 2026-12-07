import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { PGlite } from '@electric-sql/pglite';

const SETUBAL = '00000000-0000-0000-0000-000000000000';
const BV = 'f3d048da-31d7-48df-b1f1-7e2a809c9a9a';
const RECEP = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const ESTRANHO = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
const INTER = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
let db: PGlite;

beforeEach(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE ROLE authenticated; CREATE ROLE service_role; CREATE ROLE anon;
    CREATE SCHEMA auth; CREATE TABLE auth.atual(uid uuid);
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS 'SELECT uid FROM auth.atual LIMIT 1';
    CREATE TABLE public.user_unidades(user_id uuid, unidade_id uuid);
    CREATE TABLE public.user_roles(user_id uuid, role text);
    CREATE FUNCTION public.has_role(u uuid, r text) RETURNS boolean LANGUAGE sql AS 'SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=u AND role=r)';
    CREATE TABLE public.leads(id uuid PRIMARY KEY, unidade_id uuid);
    CREATE TABLE public.interacoes(id uuid PRIMARY KEY, unidade_id uuid, quem_indicou text);
    CREATE TABLE public.evo_alunos_espelho(unidade_id uuid, evo_id bigint, nome text);
    INSERT INTO public.user_unidades VALUES ('${RECEP}', '${SETUBAL}'), ('${ESTRANHO}', '${BV}');
    INSERT INTO public.interacoes VALUES ('${INTER}', '${SETUBAL}', 'SILVIO GUSTAVO');
    INSERT INTO public.evo_alunos_espelho VALUES ('${SETUBAL}', 1, 'SILVIO GUSTAVO MIRANDA RIBEIRO'),
      ('${SETUBAL}', 2, 'SILVIO GUSTAVO RIBEIRO JUNIOR'), ('${SETUBAL}', 3, 'ANA INDICADA'), ('${SETUBAL}', 4, 'BRUNO INDICADO'), ('${BV}', 9, 'OUTRA UNIDADE');
  `);
  const sql = await Bun.file('drizzle/migrations/0099_indicacoes_registro_fase4_tabelas.sql').text();
  await db.exec(sql.split('REVOKE ALL ON FUNCTION public.indicacao_registrar')[0]);
  await comoUsuario(RECEP);
});
afterEach(async () => { await db.close(); });

const comoUsuario = (u: string) => db.exec(`DELETE FROM auth.atual; INSERT INTO auth.atual VALUES ('${u}')`);
const reg = (acao: string, indicado: number, indicador: number | null, extra: { unidade?: string; inter?: string | null; motivo?: string; origem?: string } = {}) =>
  db.query('SELECT public.indicacao_registrar($1,$2,$3,$4,$5,NULL,$6,NULL,$7) AS id',
    [extra.unidade ?? SETUBAL, acao, indicado, indicador, extra.inter ?? null, extra.origem ?? null, extra.motivo ?? null]);

describe('registro de indicações (Fase 4)', () => {
  it('recepção registra com IDs ABC, usuário e horário', async () => {
    await reg('registrar', 3, 1, { origem: 'INDICAÇÃO' });
    const r = (await db.query('SELECT * FROM public.indicacoes_registro')).rows[0] as any;
    expect(r.status).toBe('confirmada'); expect(r.origem_registro).toBe('recepcao');
    expect(String(r.indicador_abc_id)).toBe('1'); expect(r.indicado_nome).toBe('ANA INDICADA');
    expect(r.registrado_por).toBe(RECEP); expect(r.registrado_em).toBeTruthy();
    expect((await db.query('SELECT count(*)::int n FROM public.indicacoes_registro_historico')).rows[0]).toEqual({ n: 1 });
  });
  it('bloqueia autoindicação, ID inexistente e ID de outra unidade', async () => {
    await expect(reg('registrar', 3, 3)).rejects.toThrow('autoindicacao');
    await expect(reg('registrar', 3, 999)).rejects.toThrow('indicador_nao_localizado');
    await expect(reg('registrar', 3, 9)).rejects.toThrow('indicador_nao_localizado');
  });
  it('bloqueia duplicidade do indicado', async () => {
    await reg('registrar', 3, 1);
    await expect(reg('registrar', 3, 2)).rejects.toThrow('indicado_ja_possui_indicador');
  });
  it('fica restrito a Setúbal e a usuários da unidade', async () => {
    await expect(reg('registrar', 9, 9, { unidade: BV })).rejects.toThrow('unidade_fora_da_homologacao');
    await comoUsuario(ESTRANHO);
    await expect(reg('registrar', 3, 1)).rejects.toThrow('unidade_nao_autorizada');
  });
  it('regularização: rejeitar exige motivo, depois confirmar o homônimo correto preserva o texto original', async () => {
    await expect(reg('rejeitar', 4, 1, { inter: INTER })).rejects.toThrow('motivo_obrigatorio');
    await reg('rejeitar', 4, 1, { inter: INTER, motivo: 'É o filho, não o pai' });
    await reg('confirmar', 4, 2, { inter: INTER });
    const rs = (await db.query("SELECT status, indicador_nome, nome_original FROM public.indicacoes_registro ORDER BY status")).rows as any[];
    expect(rs.map(r => r.status)).toEqual(['confirmada', 'rejeitada']);
    expect(rs[0].indicador_nome).toBe('SILVIO GUSTAVO RIBEIRO JUNIOR'); expect(rs[0].nome_original).toBe('SILVIO GUSTAVO');
    await expect(reg('confirmar', 3, 1, { inter: INTER })).rejects.toThrow('indicacao_ja_confirmada');
    expect((await db.query('SELECT quem_indicou FROM public.interacoes')).rows[0]).toEqual({ quem_indicou: 'SILVIO GUSTAVO' });
  });
  it('registros e histórico são imutáveis', async () => {
    await reg('registrar', 3, 1);
    await expect(db.exec('UPDATE public.indicacoes_registro SET indicador_abc_id = 2')).rejects.toThrow('registro_imutavel');
    await expect(db.exec('DELETE FROM public.indicacoes_registro_historico')).rejects.toThrow('registro_imutavel');
  });
});
