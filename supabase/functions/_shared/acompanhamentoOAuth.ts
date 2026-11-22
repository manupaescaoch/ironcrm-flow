/** Hosted server protocol. Never imported by the browser; activation is separately gated. */
export const CALLBACK = 'https://ironclub-app.com/oauth/evo-os/callback';
export const LEITORES_ATIVOS = false;
const TTL = 10 * 60 * 1000;
const encoder = new TextEncoder();
const b64 = (v: Uint8Array) => btoa(String.fromCharCode(...v));
const bytes = (v: string) => Uint8Array.from(atob(v), c => c.charCodeAt(0));
const aleatorio = () => b64(crypto.getRandomValues(new Uint8Array(32))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
export async function hash(v: string) {
  return b64(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(v)))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}
export async function cifrar(v: unknown, chave: CryptoKey, contexto: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const corpo = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: encoder.encode(contexto) }, chave, encoder.encode(JSON.stringify(v)));
  return `${b64(iv)}.${b64(new Uint8Array(corpo))}`;
}
export async function decifrar(v: string, chave: CryptoKey, contexto: string): Promise<unknown> {
  const [iv, corpo, extra] = v.split('.');
  if (!iv || !corpo || extra) throw new Error('autorizacao_invalida');
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(iv), additionalData: encoder.encode(contexto) }, chave, bytes(corpo))));
}
export type Sessao = { usuario: string; sessao: string; unidades: string[]; permitido: boolean };
export type Config = {
  habilitado: boolean; cliente: string; issuer: string; authorize: string; token: string;
  registration: string; revocation: string | null; scopes: string[]; scopesHomologados: boolean;
};
export type Pendente = { hash: string; usuario: string; sessao: string; unidade: string; expira: number; segredo: string };
export type Tokens = { access_token: string; refresh_token?: string; token_type: string; expires_in: number; scope: string };
export type DireitosOS = { usuario: string; unidade: string; ativo: boolean; permitido: boolean; instinct: boolean };
export type Deps = {
  config: Config; chave: CryptoKey; agora: () => number;
  sessao: () => Promise<Sessao | null>;
  inserir: (p: Pendente) => Promise<void>;
  // Must atomically consume only unexpired pending state matching ALL fields.
  consumir: (hash: string, usuario: string, sessao: string, agora: number) => Promise<Pendente | null>;
  trocar: (pedido: URLSearchParams, destino: string) => Promise<Tokens>;
  direitos: (accessToken: string, usuarioCRM: string, unidadeCRM: string) => Promise<DireitosOS | null>;
  salvar: (grant: { usuario: string; usuarioOS: string; unidade: string; unidadeOS: string; cifra: string; expira: number }) => Promise<void>;
};
export function validarConfig(c: Config) {
  if (!c.habilitado || !c.cliente || !c.scopesHomologados || !c.scopes.length ||
    new Set(c.scopes).size !== c.scopes.length || c.scopes.some(s => !/^[a-zA-Z0-9:._/-]+$/.test(s) || /financ|payment|billing|write|admin|\*/i.test(s))) throw new Error('configuracao_pendente');
  const issuer = new URL(c.issuer);
  if (issuer.protocol !== 'https:' || issuer.username || issuer.password) throw new Error('configuracao_pendente');
  for (const raw of [c.authorize, c.token, c.registration, ...(c.revocation ? [c.revocation] : [])]) {
    const url = new URL(raw);
    if (url.origin !== issuer.origin || url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) throw new Error('configuracao_pendente');
  }
}
export function cadastroAutomatico(c: Config) {
  validarConfig({ ...c, cliente: c.cliente || 'pendente' });
  return { client_name: 'EVO CRM — Acompanhamento de Alunos', redirect_uris: [CALLBACK],
    grant_types: ['authorization_code'], response_types: ['code'], token_endpoint_auth_method: 'none', scope: c.scopes.join(' ') };
}
const contexto = (usuario: string, unidade: string) => `evo-os:v1:${usuario}:${unidade}`;
async function sessaoValida(d: Deps, unidade?: string) {
  const s = await d.sessao();
  if (!s?.usuario || !s.sessao || !s.permitido || (unidade && !s.unidades.includes(unidade))) throw new Error('sessao_invalida');
  return s;
}
export async function iniciar(unidade: string, d: Deps) {
  validarConfig(d.config);
  const s = await sessaoValida(d, unidade);
  const state = aleatorio(), verifier = aleatorio();
  await d.inserir({ hash: await hash(state), usuario: s.usuario, sessao: s.sessao, unidade, expira: d.agora() + TTL,
    segredo: await cifrar({ verifier }, d.chave, contexto(s.usuario, unidade)) });
  const url = new URL(d.config.authorize);
  url.search = new URLSearchParams({ client_id: d.config.cliente, redirect_uri: CALLBACK, response_type: 'code',
    scope: d.config.scopes.join(' '), state, code_challenge: await hash(verifier), code_challenge_method: 'S256' }).toString();
  return { authorize_url: url.toString() }; // Authorization URL contains state/challenge, never tokens/verifier.
}
export async function receber(body: unknown, d: Deps): Promise<{ estado: 'autorizado' | 'recusado'; leitoresAtivos: false }> {
  validarConfig(d.config);
  if (!body || typeof body !== 'object') throw new Error('retorno_invalido');
  const b = body as Record<string, unknown>;
  if (Object.keys(b).some(k => !['state', 'code', 'error'].includes(k)) || typeof b.state !== 'string' || !/^[\w-]{43}$/.test(b.state) ||
    (!!b.code === !!b.error) || (b.code && (typeof b.code !== 'string' || b.code.length > 4096)) || (b.error && b.error !== 'access_denied')) throw new Error('retorno_invalido');
  const s = await sessaoValida(d);
  const p = await d.consumir(await hash(b.state), s.usuario, s.sessao, d.agora());
  if (!p || p.usuario !== s.usuario || p.sessao !== s.sessao || p.expira <= d.agora() || !s.unidades.includes(p.unidade)) throw new Error('state_invalido');
  if (b.error) return { estado: 'recusado', leitoresAtivos: false };
  const secret = await decifrar(p.segredo, d.chave, contexto(s.usuario, p.unidade));
  if (!secret || typeof secret !== 'object' || !('verifier' in secret) || typeof secret.verifier !== 'string') throw new Error('state_invalido');
  const t = await d.trocar(new URLSearchParams({ grant_type: 'authorization_code', client_id: d.config.cliente,
    redirect_uri: CALLBACK, code: String(b.code), code_verifier: secret.verifier }), d.config.token);
  const scopes = typeof t.scope === 'string' ? t.scope.split(' ').filter(Boolean) : [];
  if (typeof t.access_token !== 'string' || typeof t.token_type !== 'string' || t.token_type.toLowerCase() !== 'bearer' || !Number.isFinite(t.expires_in) || t.expires_in <= 0 ||
    !scopes.length || scopes.some(v => !d.config.scopes.includes(v)) || d.config.scopes.some(v => !scopes.includes(v))) throw new Error('concessao_invalida');
  const os = await d.direitos(t.access_token, s.usuario, p.unidade);
  if (!os?.usuario || !os.unidade || !os.ativo || !os.permitido || os.instinct) throw new Error('vinculo_pendente');
  // Recheck current CRM session and units after remote operations, before persistence.
  const atual = await sessaoValida(d, p.unidade);
  if (atual.usuario !== s.usuario || atual.sessao !== s.sessao) throw new Error('sessao_invalida');
  await d.salvar({ usuario: s.usuario, usuarioOS: os.usuario, unidade: p.unidade, unidadeOS: os.unidade,
    cifra: await cifrar(t, d.chave, contexto(s.usuario, p.unidade)), expira: d.agora() + t.expires_in * 1000 });
  return { estado: 'autorizado', leitoresAtivos: false };
}