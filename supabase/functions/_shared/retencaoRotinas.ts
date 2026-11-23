import { ETAPAS_RENOVACAO, dataAvisoRenovacao, deslocarDataRenovacao, mensagemRenovacao } from './fuRenovacao.ts';
import { janelaEnvioFu } from './fuJanelaEnvio.ts';
import { recifeTecnicoDia } from './fuTecnicoRules.ts';

/** Pure planners for the four retention routines. No provider, database or scheduler here. */
export const ROTINAS_RETENCAO = ['renovacoes', 'ausentes', 'treinos', 'aniversariantes'] as const;
export type RotinaRetencao = typeof ROTINAS_RETENCAO[number];
export type GrupoRetencao = 'coordenadores' | 'comercial' | 'gerencia';
export const UNIDADES_RETENCAO: Record<string, string> = {
  '00000000-0000-0000-0000-000000000000': 'Setúbal',
  'f3d048da-31d7-48df-b1f1-7e2a809c9a9a': 'Boa Viagem',
  'b4df0ba8-7fa8-4f28-8924-d5ce6a9b50c6': 'Madalena',
};
/** Recife wall-clock schedule each routine is planned for (informative; no cron is registered). */
export const HORARIOS_RETENCAO = {
  renovacoes: { dias: 'seg-sex', hora: '08:00' }, ausentes: { dias: 'seg', hora: '09:00' },
  treinos: { dias: 'seg', hora: '08:21' }, aniversariantes: { dias: 'diário', hora: '14:30' },
} as const;
/** Fail closed before any reservation. No catch-up outside the scheduled minute/date. */
export function autorizarHorarioRetencao(rotina: RotinaRetencao, ativadoEm: string | null, agora: Date) {
  if (!ativadoEm || !/^\d{4}-\d{2}-\d{2}$/.test(ativadoEm) ||
    !Number.isFinite(Date.parse(ativadoEm)) || new Date(ativadoEm).toISOString().slice(0, 10) !== ativadoEm)
    return { permitido: false, motivo: 'ativacao_ausente' };
  if (rotina === 'treinos') return { permitido: false, motivo: 'treinos_nao_homologado' };
  if (hojeRecife(agora) < ativadoEm) return { permitido: false, motivo: 'antes_da_ativacao' };
  const hora = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Recife', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(agora);
  if (hora !== HORARIOS_RETENCAO[rotina].hora) return { permitido: false, motivo: 'fora_do_horario' };
  if (rotina === 'ausentes' && diaSemanaRecife(agora) !== 1) return { permitido: false, motivo: 'somente_segunda' };
  if (rotina === 'renovacoes' && !janelaEnvioFu(agora).permitido) return { permitido: false, motivo: 'fora_da_janela_util' };
  return { permitido: true, motivo: null };
}
export type Aviso = {
  rotina: RotinaRetencao; unidadeId: string; chave: string; etapa: string | null; referencia: string;
  grupo: GrupoRetencao; texto: string; alunoRef: string | null; alunoNome: string | null; botaoEnviado: boolean; link?: string | null;
};
export type Plano = { estado: 'ok' | 'bloqueado' | 'fora_do_dia'; motivo?: string; avisos: Aviso[]; observacoes: string[] };
type Item = { student_uid?: string; registro_uid?: string; nome?: string; data?: string; dias?: number; status?: string; nascimento?: string; professor?: string | null; renovado?: boolean };

const html = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const dataBR = (d: string) => d.split('-').reverse().join('/');
const iso = /^\d{4}-\d{2}-\d{2}$/;
export const hojeRecife = (agora: Date) => recifeTecnicoDia(agora);
export function diaSemanaRecife(agora: Date): number {
  const d = hojeRecife(agora); const [y, m, dd] = d.split('-').map(Number); return new Date(y, m - 1, dd).getDay();
}
const unidadeValida = (u: string) => u in UNIDADES_RETENCAO;
const idsUnicos = (itens: Item[], campo: 'student_uid' | 'registro_uid') => new Set(itens.map(i => i[campo])).size === itens.length && itens.every(i => typeof i[campo] === 'string' && i[campo]!.length > 0);
/** Telegram limit is 4096; split consolidated lists on line boundaries. */
export function dividirTexto(cabecalho: string, linhas: string[], limite = 3800): string[] {
  const partes: string[] = []; let atual = cabecalho;
  for (const l of linhas) { if ((atual + '\n' + l).length > limite) { partes.push(atual); atual = cabecalho + ' (cont.)'; } atual += '\n' + l; }
  partes.push(atual); return partes;
}

/** Renovações: D-30 Coordenador; D-15/D-7/D-1 Recepção; D-3/D+1 Gerente. Only the stage due today; never catches up. */
export function planejarRenovacoes(unidadeId: string, resp: any, agora: Date, ativadoEm: string | null): Plano {
  const obs: string[] = [];
  if (!unidadeValida(unidadeId) || resp?.estado !== 'ok' || resp.unit_id === undefined) return { estado: 'bloqueado', motivo: 'leitura_indisponivel', avisos: [], observacoes: obs };
  if (resp.parcial) return { estado: 'bloqueado', motivo: 'cobertura_parcial', avisos: [], observacoes: obs };
  const janela = janelaEnvioFu(agora), hoje = janela.dia;
  if (!janela.permitido) return { estado: 'fora_do_dia', motivo: 'fora_da_janela_util', avisos: [], observacoes: obs };
  if (resp.referencia !== hoje) return { estado: 'bloqueado', motivo: 'referencia_desatualizada', avisos: [], observacoes: obs };
  const itens: Item[] = resp.itens ?? [];
  if (!idsUnicos(itens, 'registro_uid')) return { estado: 'bloqueado', motivo: 'identidade_duplicada', avisos: [], observacoes: obs };
  obs.push('D+1 indisponível: a fonte lista somente contratos vigentes, sem comprovar vencido sem renovação.');
  if (itens.some(i => i.renovado === undefined)) obs.push('Sem prova explícita de ausência de renovação: contrato vigente não autoriza aviso.');
  const avisos: Aviso[] = [];
  for (const i of itens) {
    if (i.renovado !== false) continue;
    if (i.status !== 'Vigente' || !i.data || !iso.test(i.data) || !i.nome?.trim()) continue;
    for (const e of ETAPAS_RENOVACAO) {
      if (e.id === 'D+1') continue;
      const oficial = deslocarDataRenovacao(i.data, e.dias), data = dataAvisoRenovacao(i.data, e.dias);
      if (data !== hoje || (ativadoEm && oficial < ativadoEm) || data > i.data) continue;
      avisos.push({ rotina: 'renovacoes', unidadeId, etapa: e.id, referencia: hoje, grupo: e.grupo as GrupoRetencao,
        chave: JSON.stringify(['renovacao', unidadeId, i.registro_uid, e.id]), alunoRef: i.registro_uid!, alunoNome: i.nome.trim(), botaoEnviado: false,
        texto: mensagemRenovacao(e.id, { nome: i.nome.trim(), unidade: UNIDADES_RETENCAO[unidadeId], vencimento: i.data, telefone: 'Consultar cadastro no sistema da academia' }) });
    }
  }
  return { estado: 'ok', avisos, observacoes: obs };
}

const semanaDe = (hoje: string) => hoje; // routine only runs on Monday, so the Monday date identifies the week.

/** Ausentes: Monday, consolidated list of students with more than 7 days without check-in, to Comercial. */
export function planejarAusentes(unidadeId: string, resp: any, agora: Date): Plano {
  const obs: string[] = [];
  if (!unidadeValida(unidadeId) || resp?.estado !== 'ok' || !resp.acompanhamento) return { estado: 'bloqueado', motivo: 'leitura_indisponivel', avisos: [], observacoes: obs };
  const hoje = hojeRecife(agora);
  if (diaSemanaRecife(agora) !== 1) return { estado: 'fora_do_dia', motivo: 'somente_segunda', avisos: [], observacoes: obs };
  if (resp.referencia !== hoje) return { estado: 'bloqueado', motivo: 'referencia_desatualizada', avisos: [], observacoes: obs };
  const itens: Item[] = resp.acompanhamento.itens ?? [];
  if (!idsUnicos(itens, 'student_uid')) return { estado: 'bloqueado', motivo: 'identidade_duplicada', avisos: [], observacoes: obs };
  const lista = itens.filter(i => typeof i.dias === 'number' && i.dias > 7 && i.nome?.trim()).sort((a, b) => b.dias! - a.dias!);
  const semCheckin: Item[] = resp.acompanhamento.sem_checkin?.itens ?? [];
  if (resp.parcial) obs.push('Cobertura parcial informada pela fonte.');
  const cab = `<b>ROTINA | AUSENTES +7 DIAS</b>\n\n📍 <b>Unidade:</b> ${UNIDADES_RETENCAO[unidadeId]}\n📅 <b>Referência:</b> ${dataBR(hoje)}\n👥 <b>Alunos:</b> ${lista.length}${semCheckin.length ? ` (+${semCheckin.length} sem registro de acesso)` : ''}${resp.parcial ? '\n⚠️ <b>Cobertura parcial da fonte</b>' : ''}\n`;
  const linhas = lista.length ? lista.map(i => `• ${html(i.nome!.trim())} — ${i.dias} dias sem treinar`) : ['Nenhum aluno ativo com mais de 7 dias sem treinar.'];
  for (const s of semCheckin) if (s.nome?.trim()) linhas.push(`• ${html(s.nome.trim())} — sem registro de acesso`);
  const partes = dividirTexto(cab, linhas);
  return { estado: 'ok', observacoes: obs, avisos: partes.map((texto, n) => ({ rotina: 'ausentes', unidadeId, etapa: null, referencia: hoje, grupo: 'comercial',
    chave: JSON.stringify(['ausentes', unidadeId, semanaDe(hoje), n]), alunoRef: null, alunoNome: null, botaoEnviado: false, texto })) };
}

/** Treinos: Monday, expired plus expiring in 7 days, to Coordenadores. Partial coverage is stated, never filled with zero. */
export function planejarTreinos(unidadeId: string, resp: any, agora: Date): Plano {
  const obs: string[] = [];
  if (!unidadeValida(unidadeId) || resp?.estado !== 'ok' || !resp.vencidos || !resp.a_vencer) return { estado: 'bloqueado', motivo: 'leitura_indisponivel', avisos: [], observacoes: obs };
  const hoje = hojeRecife(agora);
  if (diaSemanaRecife(agora) !== 1) return { estado: 'fora_do_dia', motivo: 'somente_segunda', avisos: [], observacoes: obs };
  if (resp.referencia !== hoje) return { estado: 'bloqueado', motivo: 'referencia_desatualizada', avisos: [], observacoes: obs };
  const venc: Item[] = resp.vencidos.itens ?? [], aV: Item[] = (resp.a_vencer.itens ?? []).filter((i: Item) => typeof i.dias === 'number' && i.dias >= 0 && i.dias <= 7);
  if (!idsUnicos([...venc, ...aV], 'registro_uid')) return { estado: 'bloqueado', motivo: 'identidade_duplicada', avisos: [], observacoes: obs };
  const parcial = resp.parcial === true;
  if (parcial) obs.push('Cobertura parcial: lista limitada aos alunos com prescrição na nova versão; demais não avaliados.');
  if (resp.sem_treino?.status === 'indisponivel') obs.push('Alunos sem prescrição: indisponível na fonte, não contados.');
  const cab = `<b>ROTINA | TREINOS</b>\n\n📍 <b>Unidade:</b> ${UNIDADES_RETENCAO[unidadeId]}\n📅 <b>Referência:</b> ${dataBR(hoje)}\n🔴 <b>Vencidos:</b> ${venc.length}\n🟡 <b>Vencem em 7 dias:</b> ${aV.length}` +
    (parcial ? `\n⚠️ <b>Cobertura parcial:</b> só alunos com treino cadastrado na nova versão. Quem está fora não foi avaliado.` : '') +
    (resp.sem_treino?.status === 'indisponivel' ? `\nℹ️ Alunos sem treino prescrito: informação indisponível.` : '') + '\n';
  const fmt = (i: Item) => `• ${html(i.nome?.trim() ?? '')}${i.professor ? ` (${html(i.professor)})` : ''} — ${i.data && iso.test(i.data) ? dataBR(i.data) : 'data indisponível'}`;
  const linhas = [...(venc.length ? ['<b>Vencidos</b>', ...venc.map(fmt)] : []), ...(aV.length ? ['<b>A vencer (7 dias)</b>', ...aV.map(fmt)] : [])];
  if (!linhas.length) linhas.push('Nenhum treino vencido ou a vencer na cobertura disponível.');
  return { estado: 'ok', observacoes: obs, avisos: dividirTexto(cab, linhas).map((texto, n) => ({ rotina: 'treinos', unidadeId, etapa: null, referencia: hoje, grupo: 'coordenadores',
    chave: JSON.stringify(['treinos', unidadeId, semanaDe(hoje), n]), alunoRef: null, alunoNome: null, botaoEnviado: false, texto })) };
}

/** Aniversariantes: daily, one notice per student to Comercial with Enviado; Abrir only with a trusted phone. */
export function planejarAniversariantes(unidadeId: string, resp: any, agora: Date, telefoneConfiavel: (studentUid: string) => string | null = () => null): Plano {
  const obs: string[] = [];
  if (!unidadeValida(unidadeId) || resp?.estado !== 'ok' || resp.parcial) return { estado: 'bloqueado', motivo: resp?.parcial ? 'cobertura_parcial' : 'leitura_indisponivel', avisos: [], observacoes: obs };
  const hoje = hojeRecife(agora), md = hoje.slice(5);
  const itens: Item[] = resp.itens ?? [];
  if (!idsUnicos(itens, 'student_uid')) return { estado: 'bloqueado', motivo: 'identidade_duplicada', avisos: [], observacoes: obs };
  const avisos: Aviso[] = [];
  for (const i of itens) {
    if (!i.nascimento || !iso.test(i.nascimento) || i.nascimento.slice(5) !== md || !i.nome?.trim()) continue;
    const nome = i.nome.trim(), tel = telefoneConfiavel(i.student_uid!);
    const primeiro = nome.split(/\s+/)[0].toLocaleLowerCase('pt-BR').replace(/^\p{L}/u, c => c.toLocaleUpperCase('pt-BR'));
    const msg = `Feliz aniversário, ${primeiro}! 💙\n\nQue seu novo ciclo seja cheio de saúde, conquistas e bons momentos!\n\nÉ muito bom ter você fazendo parte da EVO. Aproveite seu dia!`;
    avisos.push({ rotina: 'aniversariantes', unidadeId, etapa: null, referencia: hoje, grupo: 'comercial', botaoEnviado: true,
      chave: JSON.stringify(['aniversario', unidadeId, i.student_uid, hoje]), alunoRef: i.student_uid!, alunoNome: nome,
      texto: `<b>FU | ANIVERSÁRIO | HOJE</b>\n\n📍 <b>Unidade:</b> ${UNIDADES_RETENCAO[unidadeId]}\n\n👤 <b>Aluno:</b> ${html(nome)}\n\n👤 <b>Responsável:</b> Comercial\n\n📞 <b>Contato:</b> ${tel ? html(tel) : 'Sem telefone confiável — consultar cadastro'}\n\n<b>Mensagem proposta:</b>\n\n${html(msg)}` , link: tel ? `https://wa.me/${tel}?text=${encodeURIComponent(msg)}` : null });
  }
  if (avisos.length) obs.push('Telefone não fornecido pela fonte: botão Abrir indisponível; apenas Enviado.');
  return { estado: 'ok', avisos, observacoes: obs };
}

export function tecladoAniversarioRetencao(id: string, link: string | null = null) {
  return { inline_keyboard: [[...(link ? [{ text: '💬 Abrir', url: link }] : []), { text: '✅ Enviado', callback_data: `rac:${id}` }]] };
}
