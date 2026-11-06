// Pure rules for task/routine notifications: caller authorization by persisted
// unit and unambiguous recipient resolution. No I/O here so it is testable.

export interface AuthUserLite {
  id: string;
  name: string;
}

export function normName(v: unknown): string {
  return String(v ?? '').toUpperCase().replace(/\s+/g, ' ').trim();
}

/**
 * Caller may notify if admin, or (for routines) coordenador/gerente, or linked
 * to the persisted unit. Mirrors existing RLS policies of tasks/rotinas.
 */
export function callerAllowed(opts: {
  roles: string[];
  callerUnidades: string[];
  unidadeId: string;
  extraGlobalRoles?: string[];
}): boolean {
  if (opts.roles.includes('admin')) return true;
  if ((opts.extraGlobalRoles ?? []).some((r) => opts.roles.includes(r))) return true;
  return opts.callerUnidades.includes(opts.unidadeId);
}

export type RecipientResult =
  | { ok: true; userId: string }
  | { ok: false; reason: 'responsavel_not_persisted' | 'user_not_found' | 'ambiguous_recipient' };

/**
 * Resolve the recipient only from a persisted responsible name. If several
 * accounts share the name, keep only those linked to the persisted unit; if
 * still not exactly one, block (never pick the first).
 */
export function resolveRecipient(opts: {
  requestedName: unknown;
  persistedNames: (string | null | undefined)[];
  users: AuthUserLite[];
  unitLinkedUserIds: string[];
}): RecipientResult {
  const target = normName(opts.requestedName);
  const persisted = new Set(opts.persistedNames.map(normName).filter(Boolean));
  if (!target || !persisted.has(target)) return { ok: false, reason: 'responsavel_not_persisted' };
  const matches = opts.users.filter((u) => normName(u.name) === target);
  if (matches.length === 0) return { ok: false, reason: 'user_not_found' };
  if (matches.length === 1) return { ok: true, userId: matches[0].id };
  const linked = matches.filter((u) => opts.unitLinkedUserIds.includes(u.id));
  if (linked.length === 1) return { ok: true, userId: linked[0].id };
  return { ok: false, reason: 'ambiguous_recipient' };
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
