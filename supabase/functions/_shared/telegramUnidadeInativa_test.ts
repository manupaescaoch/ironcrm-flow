import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { sendTelegramMessage } from './telegram.ts';

Deno.test('grupo de unidade inativa não chama provedor e registra bloqueio', async () => {
  const logs: any[] = [];
  const admin: any = {
    from(table: string) {
      const q: any = {
        select: () => q,
        eq: () => q,
        limit: () => q,
        maybeSingle: async () => table === 'telegram_groups'
          ? { data: { unidade_id: 'unit-inativa' }, error: null }
          : { data: { ativo: false }, error: null },
        insert: async (row: any) => {
          if (table === 'telegram_message_logs') logs.push(row);
          return { error: null };
        },
      };
      return q;
    },
  };
  const r = await sendTelegramMessage({
    chat_id: -1001,
    text: 'teste sem provedor',
    recipient_type: 'grupo',
    recipient_id: 'grupo',
    message_type: 'teste_unidade_inativa',
  }, admin);
  assertEquals(r.ok, false);
  assertEquals(r.error, 'unidade_inativa');
  assertEquals(logs.length, 1);
  assertEquals(logs[0].status, 'bloqueado');
  assertEquals(logs[0].error_message, 'unidade_inativa');
});
