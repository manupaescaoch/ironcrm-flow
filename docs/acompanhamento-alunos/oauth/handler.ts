import { iniciar, receber, type Deps } from './protocolo';

/** Candidate HTTP boundary. The host adapter must validate CRM JWT/session and supply persisted rights. */
export function criarHandler(construir: (bearer: string) => Promise<Deps>) {
  return async (req: Request): Promise<Response> => {
    const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': 'https://ironclub-app.com', 'Vary': 'Origin',
      'Access-Control-Allow-Headers': 'authorization, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Referrer-Policy': 'no-referrer' };
    const responder = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers });
    if (req.headers.get('Origin') !== 'https://ironclub-app.com') return responder(403, { estado: 'bloqueado' });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (req.method !== 'POST') return responder(405, { estado: 'bloqueado' });
    const bearer = req.headers.get('Authorization');
    if (!bearer?.startsWith('Bearer ')) return responder(401, { estado: 'sessao_invalida' });
    if (!req.headers.get('Content-Type')?.startsWith('application/json')) return responder(400, { estado: 'retorno_invalido' });
    try {
      const text = await req.text();
      if (text.length > 8192) return responder(400, { estado: 'retorno_invalido' });
      const body = JSON.parse(text);
      const deps = await construir(bearer);
      const path = new URL(req.url).pathname;
      if (path.endsWith('/iniciar')) {
        if (!body || Object.keys(body).length !== 1 || typeof body.unidade !== 'string') return responder(400, { estado: 'retorno_invalido' });
        return responder(200, await iniciar(body.unidade, deps));
      }
      if (path.endsWith('/retorno')) return responder(200, await receber(body, deps));
      return responder(404, { estado: 'bloqueado' });
    } catch {
      // No upstream body, authorization code, token, JWT, or internal destination in responses/logs.
      return responder(400, { estado: 'autorizacao_nao_concluida', leitoresAtivos: false });
    }
  };
}