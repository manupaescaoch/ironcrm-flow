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