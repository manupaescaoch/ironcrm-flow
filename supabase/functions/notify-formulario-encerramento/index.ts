// notify-formulario-encerramento
//
// Entrypoint para o CRM autenticado (admin e futuros usos).
// Para o fluxo público dos formulários operacionais, use `submit-formulario-publico`.
//
// Modos aceitos:
//  - JWT do usuário (Bearer): valida via Supabase Auth, exige role admin/coordenador/user
//    com acesso à unidade.
//  - Chamada interna a partir de submit-formulario-publico: header
//    `x-internal-call` com valor do secret INTERNAL_NOTIFY_SECRET.
//
// O caller envia apenas { tipo_formulario, unidade, fields }. O servidor monta
// o título e o corpo da mensagem por template. Idempotência, rate limit, destino
// de grupo e auditoria são todos resolvidos no servidor.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { authorizeCronOnly } from '../_shared/cronAuth.ts';
import { z } from 'https://esm.sh/zod@3.23.8';
import {
  TIPOS_FORMULARIO,
  type TipoFormulario,
  validateUnidade,
  executeNotification,
  loadCanonicalRow,
} from '../_shared/notifyFormularioCore.ts';
import { escolherUnidadeCanonica } from './unidadeCanonica.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-internal-call, x-cron-secret',
};

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// PUBLIC (internal) payload: canonical row loaded server-side by submit-formulario-publico.
const InternalPayloadSchema = z
  .object({
    tipo_formulario: z.enum(TIPOS_FORMULARIO as unknown as [string, ...string[]]),
    unidade: z.string().min(1).max(50),
    unidade_id: z.string().uuid().optional().nullable(),
    resposta_id: z.string().uuid(),
    row: z.record(z.string(), z.unknown()),
  })
  .strict();

// AUTH (JWT) payload: only used by CRM admin "Testar" button. Server emits a fixed
// test message. Caller cannot inject any text into the WhatsApp body.
const AuthPayloadSchema = z
  .object({
    tipo_formulario: z.enum(TIPOS_FORMULARIO as unknown as [string, ...string[]]),
    unidade: z.string().min(1).max(50),
    unidade_id: z.string().uuid().optional().nullable(),
    mode: z.literal('test'),
  })
  .strict();

function jsonResp(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

// Fixed test stub. Caller never controls any of these values.
function buildTestStubRow(): Record<string, unknown> {
  return {
    nome: '[TESTE] Configuração de grupo',
    turno: 'TESTE',
    data: new Date().toISOString().slice(0, 10),
    observacoes: 'Envio de teste a partir do painel administrativo.',
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  if (req.method !== 'POST') return jsonResp(405, { error: 'Método não permitido.' });

  try {
    // ---------- Authn/Authz ----------
    const internalHeader = req.headers.get('x-internal-call') || '';
    const internalSecret = Deno.env.get('INTERNAL_NOTIFY_SECRET') || '';
    const isInternalCall =
      !!internalSecret && !!internalHeader && timingSafeEqual(internalHeader, internalSecret);
    // Preserve both existing internal credentials; an anonymous JWT alone is never authorization.
    if (isInternalCall && !(await authorizeCronOnly(req)).ok) return jsonResp(401, { error: 'Não autenticado.' });

    let requestedBy: string | null = null;
    let isAdmin = false;
    let userUnidadeIds: string[] = [];

    if (!isInternalCall) {
      const authHeader = req.headers.get('Authorization') || '';
      if (!authHeader.startsWith('Bearer ')) {
        return jsonResp(401, { error: 'Não autenticado.' });
      }
      const token = authHeader.replace('Bearer ', '');
      const authClient = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      );
      const { data: claimsData, error: claimsErr } = await authClient.auth.getClaims(token);
      if (claimsErr || !claimsData?.claims?.sub || claimsData.claims.role !== 'authenticated') {
        return jsonResp(401, { error: 'Não autenticado.' });
      }
      requestedBy = claimsData.claims.sub as string;

      const svc = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      );
      const { data: roles, error: rolesError } = await svc.from('user_roles').select('role').eq('user_id', requestedBy);
      if (rolesError || !roles || roles.length === 0) {
        return jsonResp(403, { error: 'Sem permissão.' });
      }
      const roleSet = new Set(roles.map((r: { role: string }) => r.role));
      isAdmin = roleSet.has('admin');
      const allowedRoles = ['admin', 'coordenador', 'user', 'moderator'];
      if (!Array.from(roleSet).some((r) => allowedRoles.includes(r))) {
        return jsonResp(403, { error: 'Sem permissão.' });
      }
      if (!isAdmin) {
        const { data: uns, error: unitsError } = await svc
          .from('user_unidades')
          .select('unidade_id')
          .eq('user_id', requestedBy);
        if (unitsError) return jsonResp(403, { error: 'Sem permissão.' });
        userUnidadeIds = (uns || []).map((u: { unidade_id: string }) => u.unidade_id);
      }
    }

    // ---------- Schema validation ----------
    const raw = await req.json().catch(() => null);
    const parsed = isInternalCall
      ? InternalPayloadSchema.safeParse(raw)
      : AuthPayloadSchema.safeParse(raw);
    if (!parsed.success) {
      return jsonResp(400, { error: 'Dados inválidos.' });
    }
    const { tipo_formulario } = parsed.data;
    const unidade = validateUnidade(parsed.data.unidade);
    if (!unidade) return jsonResp(400, { error: 'Unidade inválida.' });

    const svc = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '');
    // Same supported unit labels, but require one persisted destination, never a client-selected UUID.
    // Accent-insensitive: stored names carry accents ("EVO SETÚBAL"), form labels do not ("SETUBAL").
    const { data: units, error: resolveError } = await svc.from('unidades').select('id, nome');
    const canonicalUnit = resolveError ? null : escolherUnidadeCanonica(units ?? [], unidade);
    if (!canonicalUnit) return jsonResp(403, { error: 'Unidade não autorizada.' });
    if (parsed.data.unidade_id && parsed.data.unidade_id !== canonicalUnit) return jsonResp(403, { error: 'Unidade não autorizada.' });

    // ---------- Authz: unidade scope (JWT path only) ----------
    if (!isInternalCall && !isAdmin) {
      if (!parsed.data.unidade_id || !userUnidadeIds.includes(canonicalUnit)) {
        return jsonResp(403, { error: 'Unidade não autorizada.' });
      }
    }

    // ---------- Pick canonical row ----------
    // Internal call: row comes pre-loaded by submit-formulario-publico from the
    // canonical *_respostas table. JWT call: server uses a fixed test stub so
    // the caller cannot inject any WhatsApp body content.
    const resposta_id = isInternalCall
      ? (parsed.data as { resposta_id: string }).resposta_id
      : null;
    let row: Record<string, unknown> = buildTestStubRow();
    if (isInternalCall && resposta_id) {
      // Reuse freshness/type checks, and reload the response rather than trusting forwarded content.
      const canonical = await loadCanonicalRow(svc, tipo_formulario as TipoFormulario, resposta_id);
      if (!canonical.row) return jsonResp(400, { error: 'Resposta não pôde ser confirmada.' });
      if (validateUnidade(canonical.row.unidade) !== unidade || (canonical.row.unidade_id && canonical.row.unidade_id !== canonicalUnit)) {
        return jsonResp(403, { error: 'Unidade não autorizada.' });
      }
      row = canonical.row;
    }

    // ---------- Execute ----------
    const result = await executeNotification(
      {
        tipo_formulario: tipo_formulario as TipoFormulario,
        unidade,
        unidade_id: canonicalUnit,
        resposta_id,
        requested_by: requestedBy,
        origem: isInternalCall ? 'public_form' : 'internal_test',
      },
      row,
    );
    return jsonResp(result.status, result.body);
  } catch (e) {
    console.error('[notify-formulario-encerramento] error', e);
    return jsonResp(500, { error: 'Erro interno ao processar a solicitação.' });
  }
});
