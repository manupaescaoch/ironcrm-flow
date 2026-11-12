import { assert, assertEquals, assertStringIncludes } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { type BackupIO, CRM_TABLES, exclusionReason, runFullBackup, type TableSpec } from './backupCore.ts';

type Row = Record<string, unknown>;

function makeRows(n: number, prefix: string): Row[] {
  return Array.from({ length: n }, (_, i) => ({ id: `${prefix}-${String(i).padStart(6, '0')}`, n: i }));
}

/** Banco fictício que, como o servidor real, nunca devolve mais de 1.000 linhas por pedido. */
function fakeIO(data: Record<string, Row[]>, opts: { serverCap?: number; corrupt?: string; tables?: string[] | null; onFetch?: (t: string, from: number) => void } = {}) {
  const store = new Map<string, string>();
  const cap = opts.serverCap ?? 1000;
  const io: BackupIO = {
    countRows: (t) => Promise.resolve(data[t]?.length ?? 0),
    fetchPage: (t, _order, from, to) => {
      opts.onFetch?.(t, from);
      const end = Math.min(to + 1, from + cap);
      return Promise.resolve((data[t] ?? []).slice(from, end));
    },
    upload: (p, body) => { store.set(p, body); return Promise.resolve(); },
    download: (p) => {
      const body = store.get(p) ?? '';
      return Promise.resolve(new TextEncoder().encode(p === opts.corrupt ? body + ' ' : body));
    },
    listTables: () => Promise.resolve(opts.tables === undefined ? Object.keys(data) : opts.tables),
  };
  return { io, store };
}

const SMALL: TableSpec[] = [{ name: 'unidades', pk: ['id'] }, { name: 'leads', pk: ['id'] }, { name: 'interacoes', pk: ['id'] }];

Deno.test('exporta todos os 2.567 leads e 3.248 interações apesar do limite de 1.000 por pedido', async () => {
  const data = { unidades: makeRows(3, 'u'), leads: makeRows(2567, 'l'), interacoes: makeRows(3248, 'i') };
  const { io, store } = fakeIO(data);
  const out = await runFullBackup(io, { date: '2026-11-08', runStamp: 'T1', tables: SMALL });
  assertEquals(out.status, 'concluido');
  assertEquals(out.leads.length, 2567);
  assertEquals(out.interacoes.length, 3248);
  assertEquals(out.totalRegistros, 3 + 2567 + 3248);
  const file = JSON.parse(store.get('completo/2026-11-08/T1/tabelas/leads.json')!);
  assertEquals(file.total, 2567);
  assertEquals(file.registros[2566].id, 'l-002566');
  const manifest = JSON.parse(store.get('completo/2026-11-08/T1/MANIFESTO.json')!);
  assertEquals(manifest.status, 'concluido');
  assertEquals(manifest.ordem_restauracao, ['unidades', 'leads', 'interacoes']);
});

Deno.test('tabela com menos linhas exportadas que na origem registra falha', async () => {
  const data = { unidades: makeRows(3, 'u'), leads: makeRows(2567, 'l'), interacoes: makeRows(3248, 'i') };
  const { io, store } = fakeIO(data);
  // Simula leitura truncada em 1.000 (comportamento antigo).
  const truncated: BackupIO = { ...io, fetchPage: (t, o, from, to) => from >= 1000 ? Promise.resolve([]) : io.fetchPage(t, o, from, to) };
  const out = await runFullBackup(truncated, { date: '2026-11-08', runStamp: 'T2', tables: SMALL });
  assertEquals(out.status, 'falhou');
  assertStringIncludes(out.erros.join('|'), 'leads: origem 2567 × exportados 1000');
  assertStringIncludes(out.erros.join('|'), 'interacoes: origem 3248 × exportados 1000');
  assertEquals(JSON.parse(store.get('completo/2026-11-08/T2/MANIFESTO.json')!).status, 'falhou');
});

Deno.test('arquivo gravado diferente do exportado registra falha', async () => {
  const data = { unidades: makeRows(3, 'u'), leads: makeRows(10, 'l'), interacoes: makeRows(10, 'i') };
  const { io } = fakeIO(data, { corrupt: 'completo/2026-11-08/T3/tabelas/leads.json' });
  const out = await runFullBackup(io, { date: '2026-11-08', runStamp: 'T3', tables: SMALL });
  assertEquals(out.status, 'falhou');
  assertStringIncludes(out.erros.join('|'), 'leads: arquivo gravado difere do exportado');
});

Deno.test('tabela nova sem classificação impede sucesso', async () => {
  const data = { unidades: makeRows(1, 'u'), leads: makeRows(1, 'l'), interacoes: makeRows(1, 'i') };
  const { io } = fakeIO(data, { tables: ['unidades', 'leads', 'interacoes', 'tabela_nova', 'folha_x', 'contas_pagar_y', 'app_config'] });
  const out = await runFullBackup(io, { date: '2026-11-08', runStamp: 'T4', tables: SMALL });
  assertEquals(out.status, 'falhou');
  assertEquals(out.erros, ['tabelas sem classificação: tabela_nova']);
});

Deno.test('inserção durante a exportação gera nova tentativa e só conclui com contagens iguais', async () => {
  const data = { unidades: makeRows(1, 'u'), leads: makeRows(1500, 'l'), interacoes: makeRows(1, 'i') };
  let inserted = false;
  const { io } = fakeIO(data, {
    onFetch: (t, from) => { if (t === 'leads' && from === 1000 && !inserted) { inserted = true; data.leads.push({ id: 'l-novo', n: -1 }); } },
  });
  const out = await runFullBackup(io, { date: '2026-11-08', runStamp: 'T5', tables: SMALL });
  assertEquals(out.status, 'concluido');
  const leads = out.tabelas.find((t) => t.tabela === 'leads')!;
  assertEquals(leads.tentativas, 2);
  assertEquals(leads.exportados, 1501);
});

Deno.test('lista do CRM sem repetição, com leads antes de interações e sem módulos restritos', () => {
  const names = CRM_TABLES.map((t) => t.name);
  assertEquals(new Set(names).size, names.length);
  assertEquals(names.length, 87);
  assert(names.indexOf('unidades') < names.indexOf('leads'));
  assert(names.indexOf('leads') < names.indexOf('interacoes'));
  assert(names.indexOf('interacoes') < names.indexOf('tasks'));
  assert(names.every((n) => exclusionReason(n) === null));
  assert(exclusionReason('folha_colaboradores'));
  assert(exclusionReason('contas_pagar'));
  assert(exclusionReason('app_config'));
});
