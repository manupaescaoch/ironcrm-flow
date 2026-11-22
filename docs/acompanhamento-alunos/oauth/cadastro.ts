import { CALLBACK, cadastroAutomatico, cifrar, type Config } from './protocolo';

/** DCR on the existing OS issuer only; no remote call until prerequisites are proven. */
export async function registrarCliente(c: Config, d: {
  callbackComprovado: boolean; chave: CryptoKey;
  existente: () => Promise<string | null>;
  reservar: () => Promise<boolean>;
  registrar: (destino: string, body: unknown) => Promise<unknown>;
  salvar: (clientId: string, cifra: string) => Promise<void>;
}) {
  const body = cadastroAutomatico(c);
  if (!d.callbackComprovado) throw new Error('callback_nao_hospedado');
  const existente = await d.existente();
  if (existente) return { estado: 'existente' as const };
  // Durable exclusive reservation. Ambiguous transport errors stay blocked: no blind retry.
  if (!await d.reservar()) throw new Error('cadastro_em_revisao');
  const raw = await d.registrar(c.registration, body);
  if (!raw || typeof raw !== 'object') throw new Error('cadastro_invalido');
  const r = raw as Record<string, unknown>;
  if (typeof r.client_id !== 'string' || !r.client_id || r.token_endpoint_auth_method !== 'none' ||
    !Array.isArray(r.redirect_uris) || r.redirect_uris.length !== 1 || r.redirect_uris[0] !== CALLBACK ||
    r.scope !== c.scopes.join(' ') || r.client_secret) throw new Error('cadastro_invalido');
  await d.salvar(r.client_id, await cifrar(r, d.chave, 'evo-os:cliente:v1'));
  return { estado: 'cadastrado' as const }; // Never relay registration token or credentials.
}