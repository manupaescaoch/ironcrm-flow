import { authorizeCronOnly } from '../_shared/cronAuth.ts';
import { legacyManagerWhatsAppResult } from '../_shared/managerMessagingPolicy.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
};

// Legacy WhatsApp-only manager notification retired. Telegram remains independent.
// Only the scheduled automation credential (x-cron-secret) is accepted; user sessions are refused.
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  const auth = (await authorizeCronOnly(req));
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status ?? 401, headers: corsHeaders });
  return Response.json(legacyManagerWhatsAppResult(), { headers: corsHeaders });
});
