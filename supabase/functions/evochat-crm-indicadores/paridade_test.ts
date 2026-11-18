// Garante que as regras copiadas para _shared são idênticas às do funil-comercial-resumo.
import { aggregateOperational, type ExperimentalEvent, type AttendanceEvidence } from '../funil-comercial-resumo/operacionais.ts';
import { safeLossReason as originalLoss } from '../funil-comercial-resumo/apresentacao.ts';
import { validDay as vOrig, recifeDay as rOrig } from '../funil-comercial-resumo/regras.ts';
import { attendanceRate, countPresence, recifeDay, safeLossReason, validDay } from '../_shared/comercialRegras.ts';

const eq = (a: unknown, b: unknown, msg: string) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) throw new Error(`${msg}\n${x}\n${y}`); };
const units = new Map([['a', 'A'], ['b', 'B']]);

function rng(seed: number) { return () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }; }
function gerar(seed: number) {
  const r = rng(seed); const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)];
  const events: ExperimentalEvent[] = []; const evidence: AttendanceEvidence[] = [];
  for (let i = 0; i < 40; i++) {
    const e: ExperimentalEvent = {
      id: `e${i % 35}`, lead_id: pick(['l1', 'l2', 'l3', 'l4', null]), unidade_id: pick(['a', 'b', 'x', null]),
      agendou_experimental: r() > 0.1, data_experimental: pick(['2026-10-31', '2026-11-01', '2026-11-02', '2026-11-03', '2026-13-01', null]),
      hora_experimental: pick(['08:00:00', '13:00', '25:00', null]), compareceu: pick([true, false, null]),
      cancelado: r() > 0.85, reagendou: r() > 0.85, leads: r() > 0.5 ? { data_aula_experimental: pick(['2026-11-02T16:00:00Z', '2026-11-05T16:00:00Z', null]) } : null,
    };
    events.push(e);
    if (r() > 0.6) evidence.push({ id: `p${i}`, interacao_id: e.id, lead_id: e.lead_id ?? 'l1', unidade_id: e.unidade_id ?? 'a', data_aula: e.data_experimental ?? '2026-11-02', hora_aula: pick(['08:00', '13:00', 'xx']), status: pick(['respondido', 'enviado']), resultado: pick(['compareceu', 'nao_compareceu', null]), respondido_em: pick(['2026-11-02T17:00:00Z', null]) });
  }
  return { events, evidence };
}

Deno.test('paridade: presença idêntica ao resumo em 300 cenários aleatórios', () => {
  const now = new Date('2026-11-02T17:30:00Z');
  for (let s = 1; s <= 300; s++) {
    const { events, evidence } = gerar(s);
    const orig = aggregateOperational(events, evidence, units, '2026-11-01', '2026-11-03', now);
    const novo = countPresence(events, evidence, new Set(units.keys()), '2026-11-01', '2026-11-03', now);
    const { por_unidade, metadados, ...origTotais } = orig as any;
    eq({ ...novo.total, ...attendanceRate(novo.total) }, origTotais, `totais divergem no cenário ${s}`);
    for (const u of por_unidade) {
      const id = u.unidade === 'unidade_nao_identificada' ? 'unidade_nao_identificada' : [...units].find(([, n]) => n === u.unidade)![0];
      const { unidade, ...c } = u;
      const n = novo.byUnit.get(id)!;
      eq({ ...n, ...attendanceRate(n) }, c, `unidade ${unidade} diverge no cenário ${s}`);
    }
    eq(por_unidade.length, novo.byUnit.size, `quantidade de unidades diverge no cenário ${s}`);
    const motivosOrig = metadados.motivos_revisao;
    const soma = new Map<string, number>();
    for (const m of novo.reasons.values()) for (const [k, q] of m) soma.set(k, (soma.get(k) ?? 0) + q);
    eq([...soma].sort(([a], [b]) => a.localeCompare(b)).map(([motivo, qtd]) => ({ motivo, qtd })), motivosOrig, `motivos divergem no cenário ${s}`);
  }
});

Deno.test('paridade: motivos de perda, datas válidas e dia de Recife', () => {
  for (const v of ['Preço alto', 'preço alto', 'Preço: caro demais', 'texto livre com telefone 8199', '', null, 'Outro', 'NÃO INFORMADO']) eq(safeLossReason(v), originalLoss(v), `motivo ${v}`);
  for (const d of ['2026-02-29', '2028-02-29', '2026-11-31', '2026-11-30', 'x', '2026-1-01']) eq(validDay(d), vOrig(d), `data ${d}`);
  for (const t of ['2026-11-18T02:59:00Z', '2026-11-18T03:00:00Z']) eq(recifeDay(t), rOrig(t), `dia ${t}`);
});
