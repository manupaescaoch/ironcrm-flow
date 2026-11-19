// Registro persistente das chamadas (tabela única integracao_requisicoes).
// Envolve o handler sem mudar resposta, autenticação ou chaves: só observa e grava depois.
// Nunca grava o valor de chaves/tokens, o corpo do pedido ou dados de alunos.

export const INTEGRACAO = 'evochat-crm-indicadores';
const MAX_CORPO = 256 * 1024;
const MODOS = new Set(['indicadores', 'cruzamento']);
const MOTIVOS_400 = new Set(['json_invalido', 'parametros_invalidos', 'periodo_invalido']);

export type Autenticacao = 'autorizada' | 'recusada' | 'nao_configurada' | 'nao_avaliada';
export interface RegistroChamada {
  requisicao_id: string;
  integracao: string;
  recebida_em: string;
  metodo: string;
  token_presente: boolean;
  autenticacao: Autenticacao;
  modo: string | null;
  status_http: number;
  motivo: string | null;
  duracao_ms: number;
}

/** Lê só o campo `modo` do corpo (até 256 KB); qualquer outro valor vira 'outro'. */
export async function modoDoCorpo(req: Request | null): Promise<string | null> {
  if (!req || !req.body) return null;
  const reader = req.body.getReader();
  const partes: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > MAX_CORPO) return null;
      partes.push(value);
    }
  } catch {
    return null;
  } finally {
    reader.cancel().catch(() => {});
  }
  const bytes = new Uint8Array(total);
  let p = 0;
  for (const x of partes) { bytes.set(x, p); p += x.length; }
  try {
    const o = JSON.parse(new TextDecoder().decode(bytes));
    if (!o || typeof o !== 'object' || !('modo' in o)) return null;
    return typeof o.modo === 'string' && MODOS.has(o.modo) ? o.modo : 'outro';
  } catch {
    return null;
  }
}

/** Categoriza pelo código e pelo `error` da própria resposta (mesma ordem de checagens do handler). */
export async function classificar(metodo: string, status: number, tokenPresente: boolean, resposta: Response | null): Promise<{ autenticacao: Autenticacao; motivo: string | null }> {
  if (metodo === 'OPTIONS') return { autenticacao: 'nao_avaliada', motivo: 'preflight' };
  if (status === 503) return { autenticacao: 'nao_configurada', motivo: 'acesso_nao_configurado' };
  if (status === 401) return { autenticacao: 'recusada', motivo: tokenPresente ? 'chave_incorreta' : 'sem_chave' };
  if (status < 400) return { autenticacao: 'autorizada', motivo: null };
  if (status === 405) return { autenticacao: 'autorizada', motivo: 'metodo_nao_permitido' };
  if (status === 429) return { autenticacao: 'autorizada', motivo: 'limite_excedido' };
  if (status >= 500) return { autenticacao: 'autorizada', motivo: 'erro_interno' };
  let erro: unknown = null;
  try { erro = (await resposta?.json())?.error; } catch { /* sem corpo legível */ }
  return { autenticacao: 'autorizada', motivo: typeof erro === 'string' && MOTIVOS_400.has(erro) ? erro : 'outro' };
}

const logFalha = (e: unknown) => console.log(JSON.stringify({ fn: INTEGRACAO, evento: 'registro_falhou', tipo: e instanceof Error ? e.name : 'desconhecido' }));

export function gravarNoBanco(admin: any) {
  return async (r: RegistroChamada) => {
    const { error } = await admin.from('integracao_requisicoes').insert(r);
    if (error) throw new Error(error.code ?? 'insert');
  };
}

/** Mantém a gravação viva depois da resposta, sem atrasar o EVO Chat. */
export function emSegundoPlano(p: Promise<unknown>) {
  const rt = (globalThis as any).EdgeRuntime;
  if (rt?.waitUntil) rt.waitUntil(p); else p.catch(() => {});
}

export async function comRegistro(
  req: Request,
  admin: any,
  handler: (req: Request) => Promise<Response>,
  opcoes: { registrar?: (r: RegistroChamada) => Promise<void>; agendar?: (p: Promise<unknown>) => void } = {},
): Promise<Response> {
  const t0 = performance.now();
  const recebidaEm = new Date();
  const metodo = req.method.toUpperCase().slice(0, 10);
  const valorToken = req.headers.get('x-evo-token');
  const tokenPresente = !!valorToken && valorToken.trim() !== '';
  let copia: Request | null = null;
  try { copia = metodo === 'POST' ? req.clone() : null; } catch { copia = null; }

  const resposta = await handler(req);
  const duracao = Math.max(0, Math.round(performance.now() - t0));
  const copiaResposta = resposta.status >= 400 && resposta.status < 500 ? resposta.clone() : null;

  const registrar = opcoes.registrar ?? gravarNoBanco(admin);
  const tarefa = (async () => {
    try {
      const [modo, cls] = await Promise.all([modoDoCorpo(copia), classificar(metodo, resposta.status, tokenPresente, copiaResposta)]);
      await registrar({
        requisicao_id: crypto.randomUUID(),
        integracao: INTEGRACAO,
        recebida_em: recebidaEm.toISOString(),
        metodo,
        token_presente: tokenPresente,
        autenticacao: cls.autenticacao,
        modo,
        status_http: resposta.status,
        motivo: cls.motivo,
        duracao_ms: duracao,
      });
    } catch (e) {
      logFalha(e);
    }
  })();
  (opcoes.agendar ?? emSegundoPlano)(tarefa);
  return resposta;
}
