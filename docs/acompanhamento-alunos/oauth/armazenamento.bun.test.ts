import { test, expect } from 'bun:test';
import { PGlite } from '@electric-sql/pglite';

async function banco() {
  const db = new PGlite();
  await db.exec('create role anon; create role authenticated; create role service_role;');
  await db.exec(await Bun.file(new URL('./armazenamento-candidato.sql', import.meta.url)).text());
  return db;
}
const u = '11111111-1111-4111-8111-111111111111';
const s = '22222222-2222-4222-8222-222222222222';
const unit = '33333333-3333-4333-8333-333333333333';
test('estados e tokens não permitem acesso authenticated/anon', async () => {
  const db = await banco();
  try {
    for (const table of ['acompanhamento_oauth_estados', 'acompanhamento_oauth_concessoes', 'acompanhamento_oauth_cliente']) {
      for (const role of ['anon', 'authenticated']) {
        const r = await db.query<{ permitido: boolean }>(`select has_table_privilege($1, $2, 'SELECT') as permitido`, [role, `public.${table}`]);
        expect(r.rows[0]?.permitido).toBe(false);
      }
    }
  } finally { await db.close(); }
});
test('consumo SQL atômico aceita somente uma ocorrência', async () => {
  const db = await banco();
  try {
    await db.query('insert into public.acompanhamento_oauth_estados(hash,usuario,sessao,unidade,expira,segredo) values ($1,$2,$3,$4,now()+interval \'10 minutes\',$5)', ['hash-test', u, s, unit, 'synthetic-cipher']);
    const r = await db.query('select * from public.acompanhamento_oauth_consumir($1,$2,$3)', ['hash-test', u, s]);
    const again = await db.query('select * from public.acompanhamento_oauth_consumir($1,$2,$3)', ['hash-test', u, s]);
    expect(r.rows.length).toBe(1); expect(again.rows.length).toBe(0);
  } finally { await db.close(); }
});
test('sessão divergente e expiração SQL não consomem state', async () => {
  const db = await banco();
  try {
    await db.query('insert into public.acompanhamento_oauth_estados(hash,usuario,sessao,unidade,expira,segredo) values ($1,$2,$3,$4,now()-interval \'1 second\',$5)', ['hash-test', u, s, unit, 'synthetic-cipher']);
    const expired = await db.query('select * from public.acompanhamento_oauth_consumir($1,$2,$3)', ['hash-test', u, s]);
    expect(expired.rows.length).toBe(0);
    await db.exec("update public.acompanhamento_oauth_estados set expira = now()+interval '10 minutes'");
    const wrong = await db.query('select * from public.acompanhamento_oauth_consumir($1,$2,$3)', ['hash-test', u, unit]);
    expect(wrong.rows.length).toBe(0);
  } finally { await db.close(); }
});