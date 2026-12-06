// Autorização operacional da unidade; leitura histórica e vínculos de usuários não mudam.
// Falha ou registro ausente bloqueia novas operações por segurança.
export async function unidadeOperacional(admin: any, unidadeId: string | null | undefined): Promise<boolean> {
  if (!unidadeId) return false;
  const { data, error } = await admin
    .from('unidades')
    .select('ativo')
    .eq('id', unidadeId)
    .maybeSingle();
  if (error) {
    console.error('[unidadeOperacional] falha ao verificar status', error.message);
    return false;
  }
  return data?.ativo === true;
}
