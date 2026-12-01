import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { adminClient, resolveGrupoUnidade, sendTelegramGroupText } from '../_shared/telegram.ts';

const Body = z.object({
  nome: z.string().trim().min(3).max(120),
  email: z.string().trim().email().max(200),
  telefone: z.string().trim().max(30).optional().nullable(),
  unidade: z.enum(['SETÚBAL','BOA VIAGEM','MADALENA']),
  cargo: z.string().trim().max(60).optional().nullable(),
});

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

const limpar = (s: string) => s.replace(/[*_`\[\]]/g, '');

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Método não permitido' }, 405);
  let raw: unknown;
  try { raw = await req.json(); } catch { return json({ error: 'JSON inválido' }, 400); }
  const p = Body.safeParse(raw);
  if (!p.success) return json({ error: p.error.flatten().fieldErrors }, 400);
  const d = p.data;
  const admin = adminClient();

  const { data: unidade } = await admin.from('unidades').select('id, nome').eq('nome', `EVO ${d.unidade}`).maybeSingle();
  if (!unidade) return json({ error: { unidade: ['Unidade inválida'] } }, 400);

  const { error } = await admin.from('solicitacoes_acesso').insert({
    nome: d.nome.toUpperCase(), email: d.email.toLowerCase(), telefone: d.telefone || null,
    unidade_id: unidade.id, cargo: d.cargo ? d.cargo.toUpperCase() : null,
  });
  // Pedido pendente repetido: responde igual, sem novo aviso
  if (error?.code === '23505') return json({ ok: true });
  if (error) { console.error(error); return json({ error: 'Não foi possível registrar' }, 500); }

  try {
    const grupo = await resolveGrupoUnidade(admin, unidade.id, ['gerencia']);
    if (grupo) {
      const texto = `🔐 *NOVA SOLICITAÇÃO DE ACESSO — EVO CRM*\n\n📍 Unidade: ${limpar(unidade.nome)}\n👤 Nome: ${limpar(d.nome.toUpperCase())}\n✉️ E-mail: ${limpar(d.email.toLowerCase())}` +
        (d.telefone ? `\n📞 Telefone: ${limpar(d.telefone)}` : '') +
        (d.cargo ? `\n💼 Cargo: ${limpar(d.cargo.toUpperCase())}` : '') +
        `\n\nA administração aprova ou recusa em Usuários no CRM.`;
      await sendTelegramGroupText(admin, grupo, texto, 'solicitacao_acesso');
    }
  } catch (e) { console.error('telegram', e); }
  return json({ ok: true });
});
