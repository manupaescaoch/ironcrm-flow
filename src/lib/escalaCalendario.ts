/** Pure rules for the Escala calendar. No I/O: callers bind unit and permissions. */

export type Funcao = 'treinador' | 'recepcao' | 'servicos_gerais' | 'seguranca';
export const FUNCOES: Funcao[] = ['treinador', 'recepcao', 'servicos_gerais', 'seguranca'];
export const FUNCAO_LABEL: Record<Funcao, string> = {
  treinador: 'Treinador', recepcao: 'Recepção', servicos_gerais: 'Serviços Gerais', seguranca: 'Segurança',
};
export interface Horario { inicio: string; fim: string }
export type Horarios = Record<Funcao, Horario>;
export const HORARIOS_PADRAO_ATUAIS: Horarios = {
  treinador: { inicio: '08:00', fim: '14:00' },
  recepcao: { inicio: '08:00', fim: '12:00' },
  servicos_gerais: { inicio: '10:00', fim: '14:00' },
  seguranca: { inicio: '10:00', fim: '14:00' },
};

export interface RegistroEscala {
  id: string; unidade_id: string; mes: number; ano: number; final_de_semana: string;
  treinador: string | null; recepcao: string | null; servicos_gerais: string | null; seguranca: string | null;
  feriado: boolean; observacoes: string | null; horarios?: unknown;
}
export type Equipe = Record<Funcao, string[]>;

export const equipeVazia = (): Equipe => ({ treinador: [], recepcao: [], servicos_gerais: [], seguranca: [] });

export function normalizarNome(nome: string) {
  return nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
}

/** Legacy free-text fields keep every name; only explicit separators split. */
export function separarNomes(texto: string | null | undefined): string[] {
  if (!texto) return [];
  return texto.split(/[\/,;\n]+/).map(s => s.trim()).filter(Boolean);
}
export const juntarNomes = (nomes: string[]) => (nomes.length ? nomes.join(' / ') : null);

export function equipeDoRegistro(r: RegistroEscala): Equipe {
  return {
    treinador: separarNomes(r.treinador), recepcao: separarNomes(r.recepcao),
    servicos_gerais: separarNomes(r.servicos_gerais), seguranca: separarNomes(r.seguranca),
  };
}

/** Days of month referenced by a legacy final_de_semana text ("03 e 04", "SÁB 10"). */
export function diasDoRegistro(texto: string, ano: number, mes: number): number[] {
  const ultimo = new Date(ano, mes, 0).getDate();
  const dias = (texto.match(/\d{1,2}/g) || []).map(Number).filter(d => d >= 1 && d <= ultimo);
  return Array.from(new Set(dias)).sort((a, b) => a - b);
}

export const isoData = (ano: number, mes: number, dia: number) =>
  `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;

export function partesIso(iso: string) {
  const [a, m, d] = iso.split('-').map(Number);
  return { ano: a, mes: m, dia: d };
}

export interface Ocupacao { registro: RegistroEscala; agrupado: boolean }

export function mapaDoMes(registros: RegistroEscala[], ano: number, mes: number): Map<string, Ocupacao[]> {
  const mapa = new Map<string, Ocupacao[]>();
  for (const r of registros) {
    if (r.ano !== ano || r.mes !== mes) continue;
    const dias = diasDoRegistro(r.final_de_semana, ano, mes);
    for (const d of dias) {
      const k = isoData(ano, mes, d);
      mapa.set(k, [...(mapa.get(k) || []), { registro: r, agrupado: dias.length > 1 }]);
    }
  }
  return mapa;
}

export function diasDaSemana(ano: number, mes: number, diaSemana: number): string[] {
  const out: string[] = [];
  const ultimo = new Date(ano, mes, 0).getDate();
  for (let d = 1; d <= ultimo; d++) if (new Date(ano, mes - 1, d).getDay() === diaSemana) out.push(isoData(ano, mes, d));
  return out;
}

export function horariosDoRegistro(r: Pick<RegistroEscala, 'horarios'> | null, padrao: Horarios): Horarios {
  const h = (r?.horarios && typeof r.horarios === 'object' ? r.horarios : {}) as Partial<Record<Funcao, Partial<Horario>>>;
  const out = { ...padrao };
  for (const f of FUNCOES) {
    const o = h[f];
    if (o?.inicio && o?.fim) out[f] = { inicio: o.inicio, fim: o.fim };
  }
  return out;
}

export const sobrepoe = (a: Horario, b: Horario) => a.inicio < b.fim && b.inicio < a.fim;
export const horarioValido = (h: Horario) => /^\d{2}:\d{2}$/.test(h.inicio) && /^\d{2}:\d{2}$/.test(h.fim) && h.inicio < h.fim;

export interface Conflito { data: string; nome: string; motivo: string }

/** Same person twice on one date: duplicate in a role, or overlapping hours across roles. */
export function conflitosDaEquipe(data: string, equipe: Equipe, horarios: Horarios): Conflito[] {
  const out: Conflito[] = [];
  const vistos = new Map<string, Funcao[]>();
  for (const f of FUNCOES) {
    const nomesFuncao = new Set<string>();
    for (const nome of equipe[f]) {
      const n = normalizarNome(nome);
      if (nomesFuncao.has(n)) { out.push({ data, nome, motivo: `repetido em ${FUNCAO_LABEL[f]}` }); continue; }
      nomesFuncao.add(n);
      for (const outra of vistos.get(n) || []) {
        if (sobrepoe(horarios[outra], horarios[f])) {
          out.push({ data, nome, motivo: `choque de horário entre ${FUNCAO_LABEL[outra]} e ${FUNCAO_LABEL[f]}` });
        }
      }
      vistos.set(n, [...(vistos.get(n) || []), f]);
    }
  }
  return out;
}

export type StatusAlvo = 'novo' | 'sobrescrever' | 'bloqueado';
export interface AlvoLote { data: string; status: StatusAlvo; registroId?: string; motivo?: string; conflitos: Conflito[] }

/** Plan a batch: never silently overwrite; grouped legacy rows are never split. */
export function planejarLote(datas: string[], equipe: Equipe, horarios: Horarios, mapa: Map<string, Ocupacao[]>): AlvoLote[] {
  return [...datas].sort().map(data => {
    const conflitos = conflitosDaEquipe(data, equipe, horarios);
    const ocup = mapa.get(data) || [];
    if (ocup.some(o => o.agrupado)) {
      return { data, status: 'bloqueado', motivo: 'data faz parte de um registro agrupado antigo; edite-o na tabela anual', conflitos };
    }
    if (ocup.length > 1) return { data, status: 'bloqueado', motivo: 'data já tem mais de um registro; revise na tabela anual', conflitos };
    if (ocup.length === 1) return { data, status: 'sobrescrever', registroId: ocup[0].registro.id, conflitos };
    return { data, status: 'novo', conflitos };
  });
}

export const temEquipe = (e: Equipe) => FUNCOES.some(f => e[f].length > 0);

/** Real shift count per person (each referenced day counts once). */
export function contagemPlantoes(registros: RegistroEscala[]): Map<string, number> {
  const c = new Map<string, number>();
  for (const r of registros) {
    const dias = Math.max(1, diasDoRegistro(r.final_de_semana, r.ano, r.mes).length);
    const eq = equipeDoRegistro(r);
    const pessoas = new Set(FUNCOES.flatMap(f => eq[f].map(normalizarNome)));
    for (const p of pessoas) c.set(p, (c.get(p) || 0) + dias);
  }
  return c;
}

/** Suggestion only: eligible = active staff of the role; fewest shifts first, then name. */
export function sugerirRodizio(elegiveis: string[], contagem: Map<string, number>, quantidade: number, excluir: string[] = []): string[] {
  const fora = new Set(excluir.map(normalizarNome));
  return [...new Set(elegiveis)]
    .filter(n => !fora.has(normalizarNome(n)))
    .sort((a, b) => (contagem.get(normalizarNome(a)) || 0) - (contagem.get(normalizarNome(b)) || 0) || a.localeCompare(b, 'pt-BR'))
    .slice(0, Math.max(0, quantidade));
}

export function substituirNome(lista: string[], antigo: string, novo: string): string[] {
  const alvo = normalizarNome(antigo);
  const jaTem = lista.some(n => normalizarNome(n) === normalizarNome(novo));
  return lista.flatMap(n => (normalizarNome(n) === alvo ? (jaTem ? [] : [novo]) : [n]));
}

/** Cadastro role mapping; returns null when the cadastro has no matching role. */
export function funcaoDoCadastro(setor: string | null, cargo: string | null): Funcao | null {
  const s = normalizarNome(setor || ''); const c = normalizarNome(cargo || '');
  if (s.startsWith('RECEP') || c === 'RECEPCAO') return 'recepcao';
  if (s === 'TREINADOR' || c === 'TREINADOR' || c === 'ESTAGIARIO_LIDER' || s.startsWith('ESTAGIARIO')) return 'treinador';
  if (s.includes('SERVICO') || s.includes('LIMPEZA') || c.includes('SERVICO')) return 'servicos_gerais';
  if (s.includes('SEGURAN') || c.includes('SEGURAN')) return 'seguranca';
  return null;
}

export interface Indicadores { alvo: number; preenchidas: number; pendentes: number; colaboradores: number; conflitos: number }

export function indicadoresDoMes(registros: RegistroEscala[], ano: number, mes: number, feriados: string[], padrao: Horarios): Indicadores {
  const mapa = mapaDoMes(registros, ano, mes);
  const prefixo = isoData(ano, mes, 1).slice(0, 8);
  const alvo = new Set([...diasDaSemana(ano, mes, 6), ...diasDaSemana(ano, mes, 0), ...feriados.filter(f => f.startsWith(prefixo))]);
  let preenchidas = 0;
  for (const d of alvo) if ((mapa.get(d) || []).some(o => temEquipe(equipeDoRegistro(o.registro)))) preenchidas++;
  const pessoas = new Set<string>();
  let conflitos = 0;
  for (const [data, ocup] of mapa) {
    const eq = equipeVazia();
    for (const o of ocup) {
      const e = equipeDoRegistro(o.registro);
      for (const f of FUNCOES) { eq[f].push(...e[f]); e[f].forEach(n => pessoas.add(normalizarNome(n))); }
    }
    conflitos += conflitosDaEquipe(data, eq, horariosDoRegistro(ocup.length === 1 ? ocup[0].registro : null, padrao)).length;
  }
  return { alvo: alvo.size, preenchidas, pendentes: alvo.size - preenchidas, colaboradores: pessoas.size, conflitos };
}
