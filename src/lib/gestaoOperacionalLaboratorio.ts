import { PGlite } from '@electric-sql/pglite';
import { addDays, addMonths, nextDay } from 'date-fns';
import { parseDateOnly, formatDateLocal } from './brasilia';
import { rotinaAplicaNoDia } from './gestaoOperacionalTeste';

// A disposable PostgreSQL instance: no URL, credentials, production adapters,
// triggers, scheduler, provider, storage or authentication implementation.
export const UNIDADES_LAB = [
  { id: 'lab:setubal', nome: 'SETÚBAL' }, { id: 'lab:boa-viagem', nome: 'BOA VIAGEM' },
  { id: 'lab:madalena', nome: 'MADALENA' }, { id: 'lab:aflitos', nome: 'AFLITOS' },
  { id: 'lab:santa-cruz', nome: 'SANTA CRUZ' },
] as const;
export type OrigemLab = 'tarefa' | 'atividade' | 'rotina';
export interface ItemLab {
  id: string; unidade: string; origem: OrigemLab; titulo: string; responsavel: string;
  prazo: string; frequencia: string; fim: string | null; status: string; arquivada: boolean;
  checklist: Array<{ titulo: string; concluido: boolean }>; evidencias: string[]; anterior: string | null;
}
export interface EventoLab { acao: string; operador: string; instante: string; antes: ItemLab | null; depois: ItemLab }
export type NovoItemLab = Pick<ItemLab, 'unidade' | 'origem' | 'titulo' | 'responsavel' | 'prazo' | 'frequencia'> & { fim?: string | null };

// Candidate mirrors date intervals in useTarefasData; not a certified replacement.
export function proximoPrazoLab(prazo: string, frequencia: string, fim?: string | null): string | null {
  const atual = parseDateOnly(prazo);
  if (!atual || formatDateLocal(atual) !== prazo) return null;
  let proxima: Date | null = null;
  if (frequencia === 'diaria') proxima = addDays(atual, 1);
  else if (frequencia === 'quinzenal') proxima = addDays(atual, 15);
  else if (frequencia === 'mensal') proxima = addMonths(atual, 1);
  else if (frequencia.startsWith('semanal:')) {
    const mapa: Record<string, 0 | 1 | 2 | 3 | 4 | 5 | 6> = { dom: 0, seg: 1, ter: 2, qua: 3, qui: 4, sex: 5, sab: 6 };
    for (const dia of frequencia.slice(8).split(',')) {
      const n = mapa[dia];
      if (n === undefined) continue;
      const candidata = nextDay(atual, n);
      if (!proxima || candidata < proxima) proxima = candidata;
    }
  }
  const valor = proxima ? formatDateLocal(proxima) : null;
  return valor && (!fim || valor <= fim) ? valor : null;
}

export function coberturaRotinaLab(frequencia: string, dia: string) {
  return ['diaria'].includes(frequencia) || frequencia.startsWith('semanal:')
    ? rotinaAplicaNoDia(frequencia, dia) : null;
}

export async function criarLaboratorio(options: { pgliteWasmModule?: WebAssembly.Module; initdbWasmModule?: WebAssembly.Module; fsBundle?: Blob } = {}) {
  const db = await PGlite.create(options); // no dataDir: memory only, discarded on close/reload
  await db.exec(`
    CREATE TABLE lab_itens (id text PRIMARY KEY, unidade text NOT NULL, anterior text UNIQUE, dados jsonb NOT NULL);
    CREATE TABLE lab_historico (seq bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, item_id text NOT NULL, evento jsonb NOT NULL);
    CREATE FUNCTION lab_historico_imutavel() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN RAISE EXCEPTION 'Histórico local imutável'; END; $$;
    CREATE TRIGGER lab_historico_proteger BEFORE UPDATE OR DELETE ON lab_historico
    FOR EACH ROW EXECUTE FUNCTION lab_historico_imutavel();
  `);
  let fechado = false;
  function validarUnidade(unidade: string) {
    if (!UNIDADES_LAB.some(u => u.id === unidade)) throw new Error('Unidade não pertence ao laboratório.');
    if (fechado) throw new Error('Laboratório encerrado.');
  }
  function validarEntrada(i: NovoItemLab) {
    validarUnidade(i.unidade);
    if (!['tarefa', 'atividade', 'rotina'].includes(i.origem)) throw new Error('Origem inválida.');
    if (!i.titulo.trim() || !i.responsavel.trim()) throw new Error('Informe título e responsável fictício.');
    const d = parseDateOnly(i.prazo);
    if (!d || formatDateLocal(d) !== i.prazo) throw new Error('Prazo inválido.');
    if (i.fim) {
      const f = parseDateOnly(i.fim);
      if (!f || formatDateLocal(f) !== i.fim || i.fim < i.prazo) throw new Error('Fim da recorrência inválido.');
    }
    if (!['', 'diaria', 'quinzenal', 'mensal'].includes(i.frequencia) && !/^semanal:(dom|seg|ter|qua|qui|sex|sab)(,(dom|seg|ter|qua|qui|sex|sab))*$/.test(i.frequencia)) throw new Error('Frequência inválida.');
  }
  async function listar(unidade: string) {
    validarUnidade(unidade);
    return (await db.query<{ dados: ItemLab }>('SELECT dados FROM lab_itens WHERE unidade=$1 ORDER BY id', [unidade])).rows.map(r => r.dados);
  }
  async function criar(entrada: NovoItemLab) {
    validarEntrada(entrada);
    const item: ItemLab = { ...entrada, titulo: entrada.titulo.trim().toUpperCase(), responsavel: entrada.responsavel.trim().toUpperCase(), fim: entrada.fim || null,
      id: crypto.randomUUID(), status: 'a_fazer', arquivada: false, checklist: [], evidencias: [], anterior: null };
    await db.transaction(async tx => {
      await tx.query('INSERT INTO lab_itens VALUES ($1,$2,NULL,$3)', [item.id, item.unidade, JSON.stringify(item)]);
      await tx.query('INSERT INTO lab_historico(item_id,evento) VALUES ($1,$2)', [item.id, JSON.stringify({ acao: 'criação', operador: 'TESTADOR LOCAL', instante: new Date().toISOString(), antes: null, depois: item })]);
    });
    return item;
  }
  async function alterar(id: string, unidade: string, acao: string, transform: (i: ItemLab) => ItemLab) {
    validarUnidade(unidade);
    return db.transaction(async tx => {
      const antes = (await tx.query<{ dados: ItemLab }>('SELECT dados FROM lab_itens WHERE id=$1 AND unidade=$2 FOR UPDATE', [id, unidade])).rows[0]?.dados;
      if (!antes) throw new Error('Registro não encontrado nesta unidade local.');
      const depois = transform(structuredClone(antes));
      if (depois.id !== antes.id || depois.unidade !== antes.unidade || depois.origem !== antes.origem) throw new Error('Identidade local não pode ser transferida.');
      validarEntrada(depois);
      if (JSON.stringify(depois) === JSON.stringify(antes)) return antes;
      await tx.query('UPDATE lab_itens SET dados=$1 WHERE id=$2 AND unidade=$3', [JSON.stringify(depois), id, unidade]);
      await tx.query('INSERT INTO lab_historico(item_id,evento) VALUES ($1,$2)', [id, JSON.stringify({ acao, operador: 'TESTADOR LOCAL', instante: new Date().toISOString(), antes, depois })]);
      // Both modal and Kanban commit completion and recurrence in this one transaction.
      if (antes.status !== 'concluida' && depois.status === 'concluida' && depois.origem === 'tarefa' && depois.frequencia) {
        await proximaNaTransacao(tx, depois);
      }
      return depois;
    });
  }
  async function proximaNaTransacao(tx: Pick<PGlite, 'query'>, atual: ItemLab) {
    const existente = (await tx.query<{ dados: ItemLab }>('SELECT dados FROM lab_itens WHERE anterior=$1 AND unidade=$2', [atual.id, atual.unidade])).rows[0]?.dados;
    if (existente) return existente;
    const prazo = proximoPrazoLab(atual.prazo, atual.frequencia, atual.fim);
    if (!prazo) return null;
    const depois: ItemLab = { ...atual, id: crypto.randomUUID(), prazo, status: 'a_fazer', anterior: atual.id,
      checklist: atual.checklist.map(c => ({ ...c, concluido: false })), evidencias: [] };
    await tx.query('INSERT INTO lab_itens VALUES ($1,$2,$3,$4)', [depois.id, atual.unidade, atual.id, JSON.stringify(depois)]);
    // Predecessor is a link, not a before-snapshot belonging to this occurrence.
    await tx.query('INSERT INTO lab_historico(item_id,evento) VALUES ($1,$2)', [depois.id, JSON.stringify({ acao: 'criação de ocorrência local', operador: 'TESTADOR LOCAL', instante: new Date().toISOString(), antes: null, depois })]);
    return depois;
  }
  function mudarStatus(id: string, unidade: string, status: string, updates?: { titulo: string; prazo: string }) {
    if (!['a_fazer', 'em_andamento', 'aguardando', 'concluida'].includes(status)) throw new Error('Status inválido.');
    return alterar(id, unidade, status === 'concluida' ? 'conclusão expressa' : 'alteração de status', i => {
      if (i.arquivada) throw new Error('Restaure a ocorrência antes de alterar seu status.');
      return { ...i, ...updates, status };
    });
  }
  return {
    listar, criar,
    editar: (id: string, unidade: string, titulo: string, prazo: string) => alterar(id, unidade, 'edição', i => ({ ...i, titulo: titulo.toUpperCase(), prazo })),
    salvarModal: (id: string, unidade: string, titulo: string, prazo: string, status: string) => mudarStatus(id, unidade, status, { titulo: titulo.toUpperCase(), prazo }),
    mudarStatus,
    reatribuir: (id: string, unidade: string, responsavel: string) => alterar(id, unidade, 'reatribuição', i => ({ ...i, responsavel: responsavel.toUpperCase() })),
    concluir: (id: string, unidade: string) => mudarStatus(id, unidade, 'concluida'),
    arquivar: (id: string, unidade: string, arquivada: boolean) => alterar(id, unidade, arquivada ? 'arquivamento' : 'restauração', i => ({ ...i, arquivada })),
    checklist: (id: string, unidade: string, checklist: ItemLab['checklist']) => alterar(id, unidade, 'checklist', i => ({ ...i, checklist })),
    evidencia: (id: string, unidade: string, texto: string) => {
      if (!texto.trim()) throw new Error('Informe evidência fictícia.');
      return alterar(id, unidade, 'evidência textual', i => ({ ...i, evidencias: [...i.evidencias, texto.trim().toUpperCase()] }));
    },
    async historico(id: string, unidade: string) {
      validarUnidade(unidade);
      return (await db.query<{ evento: EventoLab }>('SELECT h.evento FROM lab_historico h JOIN lab_itens i ON i.id=h.item_id WHERE i.id=$1 AND i.unidade=$2 ORDER BY h.seq', [id, unidade])).rows.map(r => r.evento);
    },
    async gerarProxima(id: string, unidade: string) {
      validarUnidade(unidade);
      return db.transaction(async tx => {
        const atual = (await tx.query<{ dados: ItemLab }>('SELECT dados FROM lab_itens WHERE id=$1 AND unidade=$2 FOR UPDATE', [id, unidade])).rows[0]?.dados;
        if (!atual || atual.status !== 'concluida' || atual.arquivada || atual.origem !== 'tarefa') throw new Error('Conclua uma tarefa recorrente não arquivada.');
        const depois = await proximaNaTransacao(tx, atual);
        if (!depois) throw new Error('Nenhuma próxima ocorrência comprovada dentro do limite.');
        return depois;
      });
    },
    async encerrar() { fechado = true; await db.close(); },
  };
}
export type LaboratorioOperacional = Awaited<ReturnType<typeof criarLaboratorio>>;