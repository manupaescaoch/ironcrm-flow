import { assertEquals } from 'jsr:@std/assert@1';
import { backupCronAuthorized } from '../../../supabase/functions/daily-crm-backup/auth.ts';
Deno.test('backup accepts the daily scheduler and legacy backup keys, not public/user tokens', () => {
  const names = ['CRON_JOB_SECRET', 'BACKUP_CRON_SECRET'];
  const old = names.map(n => Deno.env.get(n));
  const keys = ['fixture-daily-cron-0000000', 'fixture-backup-cron-00000'];
  names.forEach((n, i) => Deno.env.set(n, keys[i]));
  try {
    for (const key of keys) assertEquals(backupCronAuthorized(new Request('https://fixture.invalid', { headers: { 'x-cron-secret': key } })), true);
    for (const headers of [{}, { Authorization: 'Bearer fixture-public' }, { Authorization: 'Bearer fixture-user' }, { 'x-cron-secret': 'incorrect-key-00000000' }]) {
      assertEquals(backupCronAuthorized(new Request('https://fixture.invalid', { headers })), false);
    }
  } finally {
    names.forEach((n, i) => { const value = old[i]; if (value === undefined) Deno.env.delete(n); else Deno.env.set(n, value); });
  }
});