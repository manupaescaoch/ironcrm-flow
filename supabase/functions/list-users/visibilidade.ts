// Pure visibility rule for list-users: admins see everyone with contact data;
// others see only colleagues sharing a unit, without phone/notes and only shared unit IDs.
export interface UsuarioBase { id: string; email?: string | null; created_at?: string; last_sign_in_at?: string | null; user_metadata?: { full_name?: string } }
export interface Contexto {
  isAdmin: boolean; solicitanteId: string;
  unidades: Map<string, string[]>; papeis: Map<string, string | null>;
  telefones: Map<string, string | null>; notas: Map<string, string | null>;
}
export function usuariosVisiveis(users: UsuarioBase[], c: Contexto) {
  const minhas = new Set(c.unidades.get(c.solicitanteId) || []);
  const visiveis = c.isAdmin ? users : users.filter(u => (c.unidades.get(u.id) || []).some(id => minhas.has(id)));
  return visiveis.map(u => c.isAdmin ? ({
    id: u.id, email: u.email || null, name: u.user_metadata?.full_name || null,
    role: c.papeis.get(u.id) || null, created_at: u.created_at, last_sign_in_at: u.last_sign_in_at || null,
    unidade_ids: c.unidades.get(u.id) || [], telefone: c.telefones.get(u.id) || null, admin_notes: c.notas.get(u.id) || null,
  }) : ({
    id: u.id, email: u.email || null, name: u.user_metadata?.full_name || null,
    role: c.papeis.get(u.id) || null, unidade_ids: (c.unidades.get(u.id) || []).filter(id => minhas.has(id)),
  }));
}
