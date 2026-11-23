import { test, expect, mock } from 'bun:test';
import { z } from 'zod';
import { createRemoteJWKSet, jwtVerify } from 'jose';

// Entire handler exercised with fake auth/DB/network. Never read runtime secrets.
const unit = '00000000-0000-0000-0000-000000000000';
const osUnit = 'fab23884-583b-483a-a40c-fa5161d6f710';
const fixtureKey = 'public-test-fixture-not-a-credential';
let handler: ((req: Request) => Promise<Response>) | undefined;
let enabled = false, validSession = true, banned = false, revokeAfterRead = false;
let calls = 0, sessionChecks = 0;
const outsideUnit = 'be605826-e8ba-485c-b62e-2b5e18642e38';
let osStatus = 200;
const values: Record<string, string> = {
  SUPABASE_URL: 'https://fixture.invalid', SUPABASE_ANON_KEY: 'public-fixture', SUPABASE_SERVICE_ROLE_KEY: 'public-service-fixture',
  EVO_OS_DIRETO_HABILITADO: 'true', EVO_OS_API_KEY: fixtureKey,
};
const ok = (data: unknown) => ({ data, error: null });
const builder = (table: string) => {
  const data = table === 'user_roles' ? [{ role: 'admin' }] : table === 'unidades' ? [{ id: unit }, { id: outsideUnit }] : [];
  const q = {
    select: () => q, eq: () => q,
    maybeSingle: async () => ok(null),
    then: (resolve: (result: unknown) => unknown) => Promise.resolve(ok(data)).then(resolve),
  };
  return q;
};
const client = {
  auth: {
    getUser: async () => ok({ user: { id: 'fixture-user' } }),
    getClaims: async () => ok({ claims: { session_id: 'fixture-session' } }),
    admin: { getUserById: async () => ok({ user: { id: 'fixture-user', ...(banned ? { banned_until: '2999-01-01' } : {}) } }) },
  },
  from: builder,
  rpc: async (name: string) => {
    if (name !== 'acompanhamento_oauth_sessao') return ok([]);
    sessionChecks++;
    return ok(validSession && !(revokeAfterRead && sessionChecks > 1));
  },
};
mock.module('npm:@supabase/supabase-js@2.119.2', () => ({ createClient: () => client }));
mock.module('npm:@supabase/supabase-js@2.119.2/cors', () => ({ corsHeaders: {} }));
mock.module('npm:zod@3.25.76', () => ({ z }));
mock.module('npm:jose@5', () => ({ createRemoteJWKSet, jwtVerify }));

const globals = globalThis as typeof globalThis & { Deno?: unknown };
const originalDeno = globals.Deno;
globals.Deno = {
  env: { get: (name: string) => name === 'EVO_OS_API_KEY_HABILITADO' ? (enabled ? 'true' : '') : values[name] },
  serve: (fn: (req: Request) => Promise<Response>) => { handler = fn; },
};
await import('./index.ts');

test('consumidor completo: inativo/sem sessão bloqueados, piloto desligado, API Key sem ES256 e revogação final', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
    calls++;
    if (osStatus !== 200) return new Response('{}', { status: osStatus });
    const headers = new Headers(init?.headers);
    const body = JSON.parse(String(init?.body));
    expect(headers.get('Authorization') === `Bearer ${fixtureKey}`).toBe(true);
    expect(headers.get('x-crm-user-ref')).toBe(body.crm_user_ref);
    expect(JSON.parse(headers.get('x-crm-unit-ids') ?? 'null')).toEqual([osUnit]);
    return new Response(JSON.stringify({ versao: '2.0', aba: 'aniversariantes', unit_id: osUnit, respondido_em: '2026-11-22T18:44:00Z', status: 'ok', itens: [], total: 0, proximo_cursor: null }));
  }) as typeof fetch;
  const invoke = async (selected = unit) => {
    if (!handler) throw new Error('handler_ausente');
    return handler(new Request('https://fixture.invalid', { method: 'POST', headers: { Authorization: 'Bearer public-session-fixture' }, body: JSON.stringify({ acao: 'ler_direto', unidade_id: selected, aba: 'aniversariantes' }) }));
  };
  try {
    const off = await invoke();
    expect(off.status).toBe(200); expect(await off.json()).toEqual({ estado: 'indisponivel', motivo: 'integracao_desligada' }); expect(calls).toBe(0);
    enabled = true; validSession = false;
    expect((await invoke()).status).toBe(503); expect(calls).toBe(0);
    validSession = true; banned = true;
    expect((await invoke()).status).toBe(503); expect(calls).toBe(0);
    banned = false; sessionChecks = 0;
    const unsupported = await invoke(outsideUnit);
    expect(unsupported.status).toBe(200); expect(await unsupported.json()).toEqual({ estado: 'indisponivel', motivo: 'sem_cobertura' }); expect(calls).toBe(0);
    sessionChecks = 0;
    const success = await invoke();
    expect(success.status).toBe(200); expect(calls).toBe(1); expect(sessionChecks).toBe(2);
    const result = await success.json();
    expect(result.estado).toBe('ok'); expect(result.itens).toEqual([]);
    expect(JSON.stringify(result).includes(fixtureKey)).toBe(false);
    // No ES256 configuration exists in this fake runtime: successful API Key proves no signing requirement.
    revokeAfterRead = true; sessionChecks = 0;
    expect((await invoke()).status).toBe(503); expect(calls).toBe(2); expect(sessionChecks).toBe(2);
    revokeAfterRead = false; sessionChecks = 0; osStatus = 409;
    const noCoverage = await invoke();
    expect(noCoverage.status).toBe(200); expect(await noCoverage.json()).toEqual({ estado: 'indisponivel', motivo: 'sem_cobertura' });
    osStatus = 403;
    expect((await invoke()).status).toBe(403);
  } finally {
    globalThis.fetch = originalFetch;
    globals.Deno = originalDeno;
  }
});