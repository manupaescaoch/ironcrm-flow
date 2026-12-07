import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { PGlite } from '@electric-sql/pglite';
import { readdirSync } from 'node:fs';

const SETUBAL = '00000000-0000-0000-0000-000000000000';
const RECEP = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const GER = 'dddddddd-dddd-dddd-dddd-dddddddddddd';
const INTER = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
const MIG = process.env.F51_MIG ?? `drizzle/migrations/${readdirSync('drizzle/migrations').find(f => f.includes('indicacoes_fila_gerencia'))}`;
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
    INSERT INTO public.user_unidades VALUES ('${RECEP}', '${SETUBAL}'), ('${GER}', '${SETUBAL}');
    INSERT INTO public.user_roles VALUES ('${GER}', 'gerente');
    INSERT INTO public.interacoes VALUES ('${INTER}', '${SETUBAL}', 'SILVIO GUSTAVO');
    INSERT INTO public.evo_alunos_espelho VALUES ('${SETUBAL}', 1, 'SILVIO A'), ('${SETUBAL}', 2, 'SILVIO B'), ('${SETUBAL}', 3, 'ANA'), ('${SETUBAL}', 4, 'BRUNO');
  `);
  const base = await Bun.file('drizzle/migrations/0099_indicacoes_registro_fase4_tabelas.sql').text();
  await db.exec(base.split('REVOKE ALL ON FUNCTION public.indicacao_registrar')[0]);
  await db.exec(await Bun.file(MIG).text());
  await como(GER);
});
afterEach(async () => { await db.close(); });

const como = (u: string) => db.exec(`DELETE FROM auth.atual; INSERT INTO auth.atual VALUES ('${u}')`);
const reg = (acao: string, indicado: number, indicador: number | null, x: { inter?: string; motivo?: string; subst?: string } = {}) =>
  db.query('SELECT public.indicacao_registrar($1,$2,$3,$4,$5,NULL,NULL,NULL,$6,$7) AS id',
    [SETUBAL, acao, indicado, indicador, x.inter ?? null, x.motivo ?? null, x.subst ?? null]).then(r => (r.rows[0] as any).id as string);

describe('Fase 5.1 — fila de regularização pela gerência', () => {
  it('recepção não confirma, corrige nem rejeita registros antigos', async () => {
    await como(RECEP);
    await expect(reg('confirmar', 4, 1, { inter: INTER })).rejects.toThrow('somente_gerencia');
    await expect(reg('rejeitar', 4, 1, { inter: INTER, motivo: 'NÃO CONFERE' })).rejects.toThrow('somente_gerencia');
    await reg('registrar', 3, 1); // cadastro da recepção continua igual
  });
  it('confirmação exige os dois códigos', async () => {
    await expect(reg('confirmar', 4, null, { inter: INTER })).rejects.toThrow('indicador_obrigatorio');
  });
  it('correção cria novo registro vigente, preserva o anterior e exige motivo', async () => {
    const a = await reg('confirmar', 4, 1, { inter: INTER });
    await expect(reg('corrigir', 4, 2, { subst: a })).rejects.toThrow('motivo_obrigatorio');
    await expect(reg('corrigir', 4, 1, { subst: a, motivo: 'MESMO VALOR' })).rejects.toThrow('correcao_sem_alteracao');
    const b = await reg('corrigir', 4, 2, { subst: a, motivo: 'HOMÔNIMO ERRADO' });
    const rs = (await db.query('SELECT id, indicador_abc_id::int i, substitui_registro_id s, nome_original, interacao_id FROM public.indicacoes_registro ORDER BY registrado_em, id')).rows as any[];
    expect(rs).toHaveLength(2);
    const novo = rs.find(r => r.id === b);
    expect(novo.s).toBe(a); expect(novo.i).toBe(2); expect(novo.nome_original).toBe('SILVIO GUSTAVO'); expect(novo.interacao_id).toBe(INTER);
    await expect(reg('corrigir', 4, 1, { subst: a, motivo: 'OUTRA VEZ' })).rejects.toThrow('registro_ja_corrigido');
    expect((await db.query("SELECT acao FROM public.indicacoes_registro_historico ORDER BY criado_em")).rows.map((r: any) => r.acao)).toContain('corrigir');
  });
  it('indicado vigente continua único, mas a correção libera o código antigo', async () => {
    const a = await reg('confirmar', 4, 1, { inter: INTER });
    await como(RECEP);
    await expect(reg('registrar', 4, 2)).rejects.toThrow('indicado_ja_possui_indicador');
    await como(GER);
    await reg('corrigir', 3, 1, { subst: a, motivo: 'INDICADO ERRADO' });
    await como(RECEP);
    await reg('registrar', 4, 2);
    await expect(reg('registrar', 3, 2)).rejects.toThrow('indicado_ja_possui_indicador');
  });
  it('rejeitados não podem ser corrigidos e nada é confirmado sem chamada explícita', async () => {
    const r = await reg('rejeitar', 4, 1, { inter: INTER, motivo: 'NÃO CONFERE' });
    await expect(reg('corrigir', 4, 2, { subst: r, motivo: 'TENTATIVA' })).rejects.toThrow('registro_a_corrigir_invalido');
    expect((await db.query("SELECT count(*)::int n FROM public.indicacoes_registro WHERE status='confirmada'")).rows[0]).toEqual({ n: 0 });
  });
});
