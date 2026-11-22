import { UNIDADES_DIRETAS_OS } from './acompanhamentoDireto.ts';

/** Unregistered preparation: no active function imports this module. */
export const FU_TREINOS_VENCER_ATIVO = false;
export const AGENDAMENTO_TREINOS = { horario: '08:21', fuso: 'America/Recife', cronUTC: '21 11 * * 1' } as const;
const escapar = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const formatar = (s: string) => `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}`;
const dataValida = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(`${s}T12:00:00Z`).toISOString().slice(0, 10) === s;

export function horarioTreinos(agora: Date) {
  const dia = new Intl.DateTimeFormat('en-CA', { timeZone: AGENDAMENTO_TREINOS.fuso, year: 'numeric', month: '2-digit', day: '2-digit' }).format(agora);
  const hora = new Intl.DateTimeFormat('en-GB', { timeZone: AGENDAMENTO_TREINOS.fuso, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(agora);
  const segunda = new Date(`${dia}T12:00:00Z`).getUTCDay() === 1;
  const fim = new Date(`${dia}T12:00:00Z`);
  fim.setUTCDate(fim.getUTCDate() + 6);
  return { inicio: dia, fim: fim.toISOString().slice(0, 10), previsto: segunda && hora === '08:21', ativo: FU_TREINOS_VENCER_ATIVO };
}

export type TreinoVencer = { student_uid: string; registro_uid: string; nome: string | null; professor: string | null; data: string | null };
export type PaginaTreinos = {
  estado: 'ok'; versao: '2.0'; aba: 'treinos'; unidadeId: string; unit_id: string;
  dias: number; referencia: string | null; parcial: boolean;
  a_vencer: { status: 'ok' | 'parcial' | 'indisponivel'; itens: TreinoVencer[]; total: number | string | null; proximoCursor: string | null };
};
export type ContextoTreinos = { unidadeId: string; unidadeNome: string; inicio: string; fim: string; gruposCoordenadoresValidos: number };
export type LeitorTreinosSimulado = (pedido: { aba: 'treinos'; dias: 7; unidade_id: string; cursor: string | null; limite: 100 }) => Promise<PaginaTreinos>;

/** Collects only the existing normalized A vencer / 7 dias contract; never treats partial as a full list. */
export async function coletarTreinosSimulados(ctx: ContextoTreinos, ler: LeitorTreinosSimulado) {
  const unit = UNIDADES_DIRETAS_OS[ctx.unidadeId];
  if (!unit || ctx.gruposCoordenadoresValidos !== 1 || !ctx.unidadeNome.trim()) throw new Error('destinatario_invalido');
  if (!dataValida(ctx.inicio) || !dataValida(ctx.fim) || new Date(`${ctx.inicio}T12:00:00Z`).getUTCDay() !== 1 || Date.parse(ctx.fim) - Date.parse(ctx.inicio) !== 6 * 86400000) throw new Error('periodo_invalido');
  const itens: TreinoVencer[] = [];
  const ids = new Set<string>();
  let cursor: string | null = null;
  let total: number | undefined;
  for (let pagina = 0; pagina < 1000; pagina++) {
    const r = await ler({ aba: 'treinos', dias: 7, unidade_id: ctx.unidadeId, cursor, limite: 100 });
    if (r.estado !== 'ok' || r.versao !== '2.0' || r.aba !== 'treinos' || r.unidadeId !== ctx.unidadeId || r.unit_id !== unit) throw new Error('escopo_invalido');
    if (r.dias !== 7 || r.referencia?.slice(0, 10) !== ctx.inicio || r.parcial || r.a_vencer.status !== 'ok') throw new Error('cobertura_incompleta');
    const l = r.a_vencer;
    const n = typeof l.total === 'string' && /^\d+$/.test(l.total) ? Number(l.total) : l.total;
    if (typeof n !== 'number' || !Number.isSafeInteger(n) || n < 0 || (total !== undefined && n !== total) || !Array.isArray(l.itens) || l.itens.length > 200) throw new Error('total_invalido');
    total = n;
    for (const i of l.itens) {
      if (!i.student_uid.startsWith(`${unit}:`) || !i.student_uid.slice(unit.length + 1) || !i.registro_uid.startsWith(`${unit}:`) || !i.registro_uid.slice(unit.length + 1) || ids.has(i.registro_uid)) throw new Error('identidade_invalida');
      ids.add(i.registro_uid);
      itens.push(i);
    }
    if (itens.length > n) throw new Error('total_invalido');
    if (l.proximoCursor === null) {
      if (itens.length !== n) throw new Error('paginacao_incompleta');
      return itens.filter(i => i.data && dataValida(i.data.slice(0, 10)) && i.data.slice(0, 10) >= ctx.inicio && i.data.slice(0, 10) <= ctx.fim).map(i => {
        if (!i.nome?.trim()) throw new Error('nome_ausente');
        return { ...i, nome: i.nome.trim(), data: i.data?.slice(0, 10) ?? '' };
      }).sort((a, b) => a.data.localeCompare(b.data) || a.registro_uid.localeCompare(b.registro_uid));
    }
    if (!/^\d+$/.test(l.proximoCursor) || Number(l.proximoCursor) > 100000 || Number(l.proximoCursor) <= Number(cursor ?? 0) || l.itens.length === 0) throw new Error('cursor_invalido');
    cursor = l.proximoCursor;
  }
  throw new Error('limite_paginacao');
}

/** Splits on whole student entries, leaving room below Telegram's 4096-character limit. */
export function mensagensTreinos(ctx: ContextoTreinos, itens: readonly TreinoVencer[]) {
  if (itens.length === 0) return [];
  const cabecalho = `<b>FU | COORDENAÇÃO | TREINOS A VENCER</b>\n\n📍 <b>Unidade:</b> ${escapar(ctx.unidadeNome)}\n📅 <b>Período:</b> ${formatar(ctx.inicio)} a ${formatar(ctx.fim)}\n👥 <b>Total:</b> ${itens.length}\n\n<b>TREINOS A VENCER</b>\n\n`;
  const rodape = '\n\n<b>Orientação à coordenação:</b>\nAcompanhar com os professores responsáveis a atualização das prescrições antes do vencimento.';
  const partes: string[] = [];
  let bloco = '';
  for (const [n, i] of itens.entries()) {
    if (!i.nome?.trim() || !i.data || !dataValida(i.data) || i.data < ctx.inicio || i.data > ctx.fim) throw new Error('registro_invalido');
    const entrada = `<b>${n + 1}. ${escapar(i.nome)}</b>\n👤 <b>Professor:</b> ${escapar(i.professor?.trim() || 'Professor não informado')}\n📅 <b>Vencimento:</b> ${formatar(i.data)}\n\n`;
    if (cabecalho.length + rodape.length + entrada.length > 3800) throw new Error('registro_extenso');
    if (cabecalho.length + rodape.length + bloco.length + entrada.length > 3800) { partes.push(bloco); bloco = ''; }
    bloco += entrada;
  }
  if (bloco) partes.push(bloco);
  return partes.map((p, n) => `${cabecalho}<b>Parte ${n + 1}/${partes.length}</b>\n\n${p.trimEnd()}${rodape}`);
}

export type EntregaSimulada = {
  reservar: (chave: string, quantidadePartes: number) => Promise<boolean>;
  enviar: (texto: string, parte: number) => Promise<{ ok: boolean }>;
  registrar: (evento: { chave: string; em: string; destinatario: string; parte: number; resultado: 'entregue' | 'incerto' | 'falha_consulta' | 'sem_elegiveis' }) => Promise<void>;
};
/** Injected simulation only: no provider, DB, credential, scheduler or runtime activation switch. */
export async function simularExecucaoTreinos(agora: Date, ctx: ContextoTreinos, janelaUtilPermitida: boolean, ler: LeitorTreinosSimulado, deps: EntregaSimulada) {
  const horario = horarioTreinos(agora);
  if (!horario.previsto || !janelaUtilPermitida || horario.inicio !== ctx.inicio || horario.fim !== ctx.fim) return 'fora_janela';
  const chave = JSON.stringify(['fu_treinos_vencer', ctx.unidadeId, ctx.inicio]);
  const evento = { chave, em: agora.toISOString(), destinatario: `${ctx.unidadeId}:coordenadores` };
  let textos: string[];
  try { textos = mensagensTreinos(ctx, await coletarTreinosSimulados(ctx, ler)); }
  catch { await deps.registrar({ ...evento, parte: 0, resultado: 'falha_consulta' }); return 'falha_consulta'; }
  if (!textos.length) { await deps.registrar({ ...evento, parte: 0, resultado: 'sem_elegiveis' }); return 'sem_elegiveis'; }
  if (!await deps.reservar(chave, textos.length)) return 'duplicado';
  for (const [n, texto] of textos.entries()) {
    let ok = false;
    try { ok = (await deps.enviar(texto, n + 1)).ok; } catch { /* Uncertain delivery must never trigger an automatic retry. */ }
    await deps.registrar({ ...evento, em: agora.toISOString(), parte: n + 1, resultado: ok ? 'entregue' : 'incerto' });
    if (!ok) return 'incerto';
  }
  return 'entregue';
}