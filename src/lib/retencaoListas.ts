/** Pure helpers for the Operação retention lists (NPS, aniversário, renovação, faltante). */
export type TipoRetencao = 'nps' | 'aniversario' | 'renovacao' | 'faltante';
export type ItemRetencao = { ref: string; nome: string; telefone: string | null; detalhe: string; referencia: string; tag?: string; enviadoPor?: string | null };

const primeiro = (nome: string) => {
  const p = nome.trim().split(/\s+/)[0] ?? '';
  return p ? p.charAt(0).toLocaleUpperCase('pt-BR') + p.slice(1).toLocaleLowerCase('pt-BR') : 'aluno';
};

/** Monday (local) of the given date as YYYY-MM-DD: a faltante is contacted once per week. */
export function semanaReferencia(d = new Date()) {
  const m = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  return `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}-${String(m.getDate()).padStart(2, '0')}`;
}

export function telefoneWhatsApp(t: string | null | undefined) {
  const d = (t ?? '').replace(/\D/g, '');
  if (d.length === 10 || d.length === 11) return `55${d}`;
  if ((d.length === 12 || d.length === 13) && d.startsWith('55')) return d;
  return null;
}

export function mensagemRetencao(tipo: TipoRetencao, nome: string, unidade: string, tag?: string) {
  const n = primeiro(nome), u = unidade.replace(/^EVO\s+/i, '');
  if (tipo === 'aniversario') return `Feliz aniversário, ${n}! 💙\n\nQue seu novo ciclo seja cheio de saúde, conquistas e bons momentos!\n\nÉ muito bom ter você fazendo parte da EVO. Aproveite seu dia!`;
  if (tipo === 'renovacao') return `Oi, ${n}! Tudo bem? Aqui é da EVO ${u}.\n\nVi que seu plano está próximo do vencimento e queria saber como tem sido sua experiência com a gente.\n\nPosso te ajudar com a renovação?`;
  if (tipo === 'faltante') return `Oi, ${n}! Tudo bem? Aqui é da EVO ${u}.\n\nSentimos sua falta nos treinos esta semana. Está tudo bem por aí?\n\nSe quiser, posso te ajudar a encaixar um horário.`;
  if (tag === 'Convite') return `Olá, ${n}! Tudo bem? 💙\n\nNa EVO Club, buscamos evoluir todos os dias, e sua opinião é fundamental nesse processo.\n\nQueremos saber como está sendo sua experiência conosco, o que estamos fazendo bem e onde podemos melhorar.\n\nPreparamos uma pesquisa rápida para você responder.\n\n🔗 https://crm.app-evoclub.fit/nps\n\nContamos com sua sinceridade!\n\nSua evolução é o que nos move.\n\nEquipe EVO Club`;
  if (tag === 'Promotor') return `Oi, ${n}! Tudo bem? Aqui é da EVO ${u}.\n\nVi sua avaliação e queria agradecer pela confiança. Ficamos muito felizes!\n\nVocê conhece alguém que também gostaria de viver essa experiência na EVO?`;
  if (tag === 'Passivo') return `Oi, ${n}! Tudo bem? Aqui é da EVO ${u}.\n\nVi sua avaliação e queria entender melhor a sua percepção.\n\nO que poderíamos melhorar para que a sua experiência fosse nota 10?`;
  return `Oi, ${n}. Tudo bem? Aqui é da EVO ${u}.\n\nVi a sua avaliação e percebi que a sua experiência não está acontecendo como deveria. Quero entender o que aconteceu para corrigirmos.\n\nPosso te ligar agora ou existe um horário melhor?`;
}
