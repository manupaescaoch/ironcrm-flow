import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { PGlite } from '@electric-sql/pglite';

const UNIDADE = '11111111-1111-1111-1111-111111111111';
const OUTRA = '22222222-2222-2222-2222-222222222222';
const DESPESA = '33333333-3333-3333-3333-333333333333';
const RECEITA = '44444444-4444-4444-4444-444444444444';
const INATIVA = '55555555-5555-5555-5555-555555555555';
const EXTERNA = '66666666-6666-6666-6666-666666666666';
let db: PGlite;

beforeEach(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE TABLE public.contas_pagar (
      id serial PRIMARY KEY, unidade_id uuid NOT NULL, categoria text,
      categoria_oficial_id uuid, categoria_oficial_nome text, categoria_oficial_tipo text
    );
    CREATE TABLE public.evo_os_financeiro_config (
      unidade_id uuid PRIMARY KEY, ativo boolean NOT NULL, status text NOT NULL, ultima_sincronizacao timestamptz
    );
    CREATE TABLE public.evo_os_categorias_cache (
      unidade_id uuid NOT NULL, categoria_id uuid NOT NULL, nome text NOT NULL,
      tipo text NOT NULL, ativa boolean
    );
    INSERT INTO public.evo_os_financeiro_config VALUES
      ('${UNIDADE}', true, 'conectado', now()),
      ('${OUTRA}', true, 'conectado', now());
    INSERT INTO public.evo_os_categorias_cache VALUES
      ('${UNIDADE}', '${DESPESA}', 'Sistemas e softwares', 'expense', true),
      ('${UNIDADE}', '${RECEITA}', 'Receitas', 'income', true),
      ('${UNIDADE}', '${INATIVA}', 'Antiga', 'expense', false),
      ('${OUTRA}', '${EXTERNA}', 'Outra unidade', 'expense', true);
  `);
  await db.exec(await Bun.file('drizzle/migrations/0096_expirar_catalogo_oficial_24h.sql').text());
  const triggerSql = await Bun.file('drizzle/migrations/0097_validar_despesa_oficial_ativa.sql').text();
  await db.exec(triggerSql.split('REVOKE EXECUTE')[0]);
  await db.exec(`CREATE TRIGGER contas_pagar_categoria_oficial BEFORE INSERT OR UPDATE OF categoria_oficial_id, unidade_id
    ON public.contas_pagar FOR EACH ROW EXECUTE FUNCTION public.contas_pagar_validar_categoria_oficial();`);
});
afterEach(async () => { await db.close(); });

const inserir = (unidade = UNIDADE, categoria = DESPESA) => db.query(
  'INSERT INTO public.contas_pagar(unidade_id,categoria_oficial_id) VALUES ($1,$2) RETURNING *', [unidade, categoria],
);

describe('persistência oficial de Contas a Pagar', () => {
  it('grava UUID e nome canônico de despesa ativa', async () => {
    const r = await inserir();
    expect((r.rows[0] as any).categoria_oficial_id).toBe(DESPESA);
    expect((r.rows[0] as any).categoria_oficial_nome).toBe('Sistemas e softwares');
    expect((r.rows[0] as any).categoria).toBe('Sistemas e softwares');
    expect((r.rows[0] as any).categoria_oficial_tipo).toBe('expense');
  });
  it('rejeita receita, categoria inativa e categoria de outra unidade', async () => {
    await expect(inserir(UNIDADE, RECEITA)).rejects.toThrow('categoria_oficial_invalida');
    await expect(inserir(UNIDADE, INATIVA)).rejects.toThrow('categoria_oficial_invalida');
    await expect(inserir(UNIDADE, EXTERNA)).rejects.toThrow('categoria_oficial_invalida');
  });
  it('mantém cache temporário por 24 horas e bloqueia após 25 horas', async () => {
    await db.exec(`UPDATE public.evo_os_financeiro_config SET status='desatualizado', ultima_sincronizacao=now()-interval '23 hours' WHERE unidade_id='${UNIDADE}'`);
    expect((await inserir()).rows.length).toBe(1);
    await db.exec(`UPDATE public.evo_os_financeiro_config SET ultima_sincronizacao=now()-interval '25 hours' WHERE unidade_id='${UNIDADE}'`);
    await expect(inserir()).rejects.toThrow('catalogo_oficial_indisponivel');
  });
  it('bloqueia revogação confirmada mesmo com cache recente', async () => {
    await db.exec(`UPDATE public.evo_os_financeiro_config SET status='bloqueado' WHERE unidade_id='${UNIDADE}'`);
    await expect(inserir()).rejects.toThrow('catalogo_oficial_indisponivel');
  });
  it('preserva histórico e permite edição sem trocar a categoria oficial', async () => {
    const r = await inserir();
    const id = (r.rows[0] as any).id;
    await db.exec(`UPDATE public.evo_os_financeiro_config SET status='bloqueado', ultima_sincronizacao=now()-interval '25 hours' WHERE unidade_id='${UNIDADE}'`);
    const atualizado = await db.query('UPDATE public.contas_pagar SET categoria=$1 WHERE id=$2 RETURNING categoria_oficial_nome,categoria_oficial_tipo', ['HISTÓRICO', id]);
    expect(atualizado.rows[0]).toEqual({ categoria_oficial_nome: 'Sistemas e softwares', categoria_oficial_tipo: 'expense' });
  });
});
