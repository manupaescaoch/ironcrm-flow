// Shared authorization helper for automation/cron edge functions.
// The only accepted automation credential is the server-only value in app_config
// ('cron_secret'), the same one pg_cron schedules send via public.get_cron_secret().
// Rotating that value revokes the previous one everywhere. Fails closed when unavailable.

import { createClient } from 'npm:@supabase/supabase-js@2';

export interface AuthResult {
  ok: boolean;
  method?: 'cron' | 'jwt';
  userId?: string;
  status?: number;
  error?: string;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

let cache: { value: string | null; at: number } | null = null;
const CACHE_MS = 30_000;

/** Current automation credential (server-only). Never log or return it. */
export async function getCronSecret(): Promise<string | null> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.value;
  try {
    const admin = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '', {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await admin.from('app_config').select('valor').eq('chave', 'cron_secret').maybeSingle();
    const value = !error && typeof data?.valor === 'string' && data.valor.length >= 16 ? data.valor : null;
    cache = { value, at: Date.now() };
    return value;
  } catch {
    return null;
  }
}

async function matchesCronSecret(req: Request, expected: string): Promise<boolean> {
  const provided = req.headers.get('x-cron-secret');
  return !!provided && constantTimeEqual(provided, expected);
}

/** Cron secret header OR any valid Supabase JWT. */
export async function authorizeCronOrJwt(req: Request): Promise<AuthResult> {
  const expected = await getCronSecret();
  if (!expected) return { ok: false, status: 500, error: 'Server misconfigured: cron secret unset' };
  if (await matchesCronSecret(req, expected)) return { ok: true, method: 'cron' };

  const authHeader = req.headers.get('Authorization');
  if (authHeader?.startsWith('Bearer ')) {
    try {
      const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
      const { data, error } = await supabase.auth.getClaims(authHeader.replace('Bearer ', ''));
      if (!error && data?.claims?.sub) return { ok: true, method: 'jwt', userId: data.claims.sub as string };
    } catch { /* 401 */ }
  }
  return { ok: false, status: 401, error: 'Unauthorized' };
}

/** Strict cron-only: requires the header secret. */
export async function authorizeCronOnly(req: Request): Promise<AuthResult> {
  const expected = await getCronSecret();
  if (!expected) return { ok: false, status: 500, error: 'Server misconfigured: cron secret unset' };
  if (!(await matchesCronSecret(req, expected))) return { ok: false, status: 401, error: 'Unauthorized' };
  return { ok: true, method: 'cron' };
}

export const CRON_CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
};
