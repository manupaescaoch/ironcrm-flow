import { beforeAll, afterAll, describe, it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
const db = new PGlite();
const unidade = '10000000-0000-4000-8000-000000000001';
const outra = '10000000-0000-4000-8000-000000000009';
const indicador = '10000000-0000-4000-8000-000000000002';
const indicado = '10000000-0000-4000-8000-000000000003';
const interacao = '10000000-0000-4000-8000-000000000004';
const uid = '10000000-0000-4000-8000-000000000005';
let seq = 10;
const evento = () => ({ acao: 'sincronizar_beneficios', versao: 1, sincronizacao_id: `10000000-0000-4000-8000-${String(seq++).padStart(12, '0')}`, unidade_id: unidade, status: 'sucesso', conferido_em: '2026-11-01T10:00:00Z', valido_ate: '2026-11-02T10:00:00Z', resultados: [{ indicador_lead_id: indicador, percentual_vigente: 5, percentual_futuro: 5, indicados: [{ interacao_id: interacao, lead_indicado_id: indicado, status: 'elegivel', percentual: 5 }] }] });
const receber = (e: unknown) => db.query<{ resultado: any }>('select public.indicacoes_receber_conferencia($1::jsonb) as resultado', [JSON.stringify(e)]);
beforeAll(async () => {
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE SCHEMA auth;
    GRANT USAGE ON SCHEMA auth TO authenticated, service_role;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('test.uid', true), '')::uuid $$;
    CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql AS $$ SELECT current_setting('test.role', true) $$;
    CREATE TABLE public.unidades (id uuid PRIMARY KEY, ativo boolean);
    CREATE TABLE public.leads (id uuid PRIMARY KEY, unidade_id uuid);
    CREATE TABLE public.interacoes (id uuid PRIMARY KEY, unidade_id uuid, lead_id uuid, indicador_lead_id uuid, fechou_matricula boolean);
    CREATE TABLE public.user_unidades (user_id uuid, unidade_id uuid);
    GRANT SELECT ON public.user_unidades TO authenticated;
    CREATE FUNCTION public.has_role(u uuid, r text) RETURNS boolean LANGUAGE sql AS $$ SELECT coalesce(current_setting('test.admin', true), '') = 'true' $$;
    CREATE FUNCTION public.termo_unidades_bloqueadas() RETURNS uuid[] LANGUAGE sql AS $$ SELECT coalesce(nullif(current_setting('test.blocked', true), ''), '{}')::uuid[] $$;
    CREATE FUNCTION public.seguranca_bloquear_alteracao() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'protegido' USING ERRCODE = '42501'; END $$;
    INSERT INTO unidades VALUES ('${unidade}',true),('${outra}',true);
    INSERT INTO leads VALUES ('${indicador}','${unidade}'),('${indicado}','${unidade}');
    INSERT INTO interacoes VALUES ('${interacao}','${unidade}','${indicado}','${indicador}',true);
    INSERT INTO user_unidades VALUES ('${uid}','${unidade}');
    SELECT set_config('test.role','service_role',false);
    SELECT set_config('test.uid','${uid}',false);
  `);
  await db.exec(readFileSync(new URL('./recebimento.sql', import.meta.url), 'utf8'));
}, 30000);
afterAll(async () => { await db.close(); });
describe('recebimento atômico isolado — sem produção', () => {
  it('recebe e deduplica retry idêntico; ID não pode trocar conteúdo', async () => {
    const e = evento(); expect((await receber(e)).rows[0].resultado.duplicada).toBe(false);
    expect((await receber(e)).rows[0].resultado.duplicada).toBe(true);
    await expect(receber({ ...e, valido_ate: '2026-11-03T10:00:00Z' })).rejects.toThrow('id_reutilizado');
    expect((await db.query('select * from indicacoes_conferencias')).rows.length).toBe(1);
  });
  it('recusa resultado antigo sem sobrescrever o atual', async () => {
    await expect(receber(evento())).rejects.toThrow('conferencia_antiga');
    expect((await db.query('select * from indicacoes_conferencias')).rows.length).toBe(1);
  });
  it('recusa vínculo de outra unidade', async () => {
    const e = evento(); e.unidade_id = outra; await expect(receber(e)).rejects.toThrow('indicador_invalido');
  });
  it('recusa outra matrícula ou outro aluno indicado', async () => {
    const e = evento(); e.conferido_em = '2026-11-01T11:00:00Z'; e.resultados[0].indicados[0].lead_indicado_id = indicador;
    await expect(receber(e)).rejects.toThrow('vinculo_invalido');
  });
  it('recusa conferência incompleta sem apagar benefícios', async () => {
    const e = evento(); e.conferido_em = '2026-11-01T11:00:00Z'; e.resultados = [];
    await expect(receber(e)).rejects.toThrow('conferencia_incompleta');
    expect((await db.query('select * from indicacoes_conferencias')).rows.length).toBe(1);
  });
  it('registra falha sem substituir sucesso', async () => {
    const e = evento(); const { sincronizacao_id, unidade_id } = e;
    await receber({ acao: e.acao, versao: 1, sincronizacao_id, unidade_id, status: 'falha', motivo: 'abc_indisponivel' });
    const rows = (await db.query<{ status: string; resultados: any[] }>('select status,resultados from indicacoes_conferencias')).rows;
    expect(rows.length).toBe(2); expect(rows.find(r => r.status === 'sucesso')?.resultados[0].percentual_vigente).toBe(5);
  });
  it('nem funcionário nem admin podem gravar ou alterar percentuais', async () => {
    await db.exec(`SET ROLE authenticated; SELECT set_config('test.role','authenticated',false); SELECT set_config('test.admin','true',false);`);
    try {
      await expect(receber(evento())).rejects.toThrow('permission denied');
      await expect(db.exec("UPDATE indicacoes_conferencias SET resultados = '[]'::jsonb")).rejects.toThrow('permission denied');
      await expect(db.exec('DELETE FROM indicacoes_conferencias')).rejects.toThrow('permission denied');
    } finally { await db.exec("RESET ROLE; SELECT set_config('test.role','service_role',false); SELECT set_config('test.admin','false',false);"); }
  });
  it('RLS preserva unidade e bloqueio do termo inclusive para admin', async () => {
    await db.exec('SET ROLE authenticated');
    try {
      expect((await db.query('select * from indicacoes_conferencias')).rows.length).toBe(2);
      await db.exec(`SELECT set_config('test.uid','${outra}',false);`);
      expect((await db.query('select * from indicacoes_conferencias')).rows.length).toBe(0);
      await db.exec(`SELECT set_config('test.admin','true',false); SELECT set_config('test.blocked','{${unidade}}',false);`);
      expect((await db.query('select * from indicacoes_conferencias')).rows.length).toBe(0);
    } finally { await db.exec("RESET ROLE; SELECT set_config('test.blocked','{}',false); SELECT set_config('test.admin','false',false);"); }
  });
  it('histórico não pode ser alterado, apagado ou truncado nem pelo serviço', async () => {
    await expect(db.exec("UPDATE indicacoes_conferencias SET resultados = '[]'")).rejects.toThrow('protegido');
    await expect(db.exec('DELETE FROM indicacoes_conferencias')).rejects.toThrow('protegido');
    await expect(db.exec('TRUNCATE indicacoes_conferencias')).rejects.toThrow('protegido');
  });
});
