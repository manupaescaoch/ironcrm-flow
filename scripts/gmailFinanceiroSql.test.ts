import { test, expect } from 'bun:test';
import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';

test('V3 correspondência local: nota sem vencimento exige mesma mensagem, fornecedor e valor; linha repetida é duplicada', async () => {
  const db = new PGlite();
  try {
    await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
      CREATE TABLE public.gmail_financeiro_documentos (id uuid PRIMARY KEY, unidade_id uuid, message_id text, anexo_id text, dados jsonb, status text, created_at timestamptz DEFAULT now());`);
    await db.exec(await readFile('drizzle/migrations/0090_gmail_auditoria_vinculo_nota_sem_vencimento.sql', 'utf8'));
    const unidade = '00000000-0000-0000-0000-000000000001';
    await db.query(`INSERT INTO gmail_financeiro_documentos (id,unidade_id,message_id,anexo_id,dados,status) VALUES ($1,$2,'mensagem','boleto',$3,'simulado')`,
      ['00000000-0000-0000-0000-000000000002', unidade, JSON.stringify({ tipo_documento: 'boleto', cpf_cnpj: '12799249000198', valor: 75.47, data_vencimento: '2026-12-16', linha_digitavel: '48190000030000515059490917860141116620000007547' })]);
    const consulta = async (message: string, fornecedor: string, valor: number, linha: string | null = null) => db.query<{ tipo: string }>(
      `SELECT tipo FROM gmail_financeiro_correspondencia_auditoria($1,$2,'nota',$3,$4,NULL,'479868',$5,NULL)`, [unidade, message, fornecedor, valor, linha]);
    expect((await consulta('mensagem', '12799249000198', 75.47)).rows[0]?.tipo).toBe('vinculo');
    expect((await consulta('outra-mensagem', '12799249000198', 75.47)).rows).toHaveLength(0);
    expect((await consulta('mensagem', 'outro-fornecedor', 75.47)).rows).toHaveLength(0);
    expect((await consulta('mensagem', '12799249000198', 80)).rows).toHaveLength(0);
    expect((await consulta('outra-mensagem', '12799249000198', 75.47, '48190000030000515059490917860141116620000007547')).rows[0]?.tipo).toBe('duplicado');
  } finally { await db.close(); }
});

test('V4 trava real do PostgreSQL local impede duas execuções e libera após interrupção; upsert não duplica auditoria', async () => {
  const db = new PGlite();
  try {
    await db.exec(`CREATE TABLE gmail_financeiro_execucoes (id serial primary key, status text DEFAULT 'executando');
      CREATE TABLE gmail_financeiro_documentos (id serial primary key, message_id text, anexo_id text, UNIQUE(message_id,anexo_id));`);
    const migration = await readFile('drizzle/migrations/0087_gmail_financeiro_homologacao.sql', 'utf8');
    const indice = migration.match(/CREATE UNIQUE INDEX gmail_fin_exec_uma_por_vez[^;]+;/)?.[0];
    expect(indice).toBeDefined();
    if (!indice) throw new Error('Índice de concorrência não encontrado');
    await db.exec(indice);
    const tentativas = await Promise.allSettled([db.query('INSERT INTO gmail_financeiro_execucoes DEFAULT VALUES'), db.query('INSERT INTO gmail_financeiro_execucoes DEFAULT VALUES')]);
    expect(tentativas.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(tentativas.filter((r) => r.status === 'rejected')).toHaveLength(1);
    await db.exec(`UPDATE gmail_financeiro_execucoes SET status='interrompida'; INSERT INTO gmail_financeiro_execucoes DEFAULT VALUES;`);
    for (let i = 0; i < 2; i++) await db.query(`INSERT INTO gmail_financeiro_documentos(message_id,anexo_id) VALUES ('mesma','boleto') ON CONFLICT(message_id,anexo_id) DO UPDATE SET message_id=excluded.message_id`);
    expect((await db.query<{ n: number }>('SELECT count(*)::int n FROM gmail_financeiro_documentos')).rows[0]?.n).toBe(1);
  } finally { await db.close(); }
});

test('V4 centro de custo do proprietário: migração aditiva grava o valor por CNPJ e reexecução não perde outras definições', async () => {
  const db = new PGlite();
  try {
    await db.exec(`CREATE TABLE public.unidades (id uuid PRIMARY KEY);
      CREATE TABLE public.gmail_financeiro_config (id int PRIMARY KEY CHECK (id=1), unidade_id uuid REFERENCES public.unidades(id), updated_at timestamptz NOT NULL DEFAULT now());
      INSERT INTO public.unidades VALUES ('00000000-0000-0000-0000-000000000000');
      INSERT INTO public.gmail_financeiro_config (id, unidade_id) VALUES (1, '00000000-0000-0000-0000-000000000000');`);
    const sql = await readFile('drizzle/migrations/0091_gmail_financeiro_centro_custo_sistemas.sql', 'utf8');
    await db.exec(sql);
    const apos = await db.query<{ centros_custo: Record<string, string> }>('SELECT centros_custo FROM gmail_financeiro_config WHERE id=1');
    expect(apos.rows[0]?.centros_custo).toEqual({ '12799249000198': 'SISTEMAS' });
    await db.exec(`UPDATE gmail_financeiro_config SET centros_custo = centros_custo || '{"11111111111111":"MARKETING"}'::jsonb WHERE id=1;`);
    await db.exec(sql);
    const reexec = await db.query<{ centros_custo: Record<string, string> }>('SELECT centros_custo FROM gmail_financeiro_config WHERE id=1');
    expect(reexec.rows[0]?.centros_custo).toEqual({ '11111111111111': 'MARKETING', '12799249000198': 'SISTEMAS' });
  } finally { await db.close(); }
});