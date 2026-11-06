import { assertEquals, assert } from 'jsr:@std/assert@1';
import { authorizeCronOnly } from '../../../supabase/functions/_shared/cronAuth.ts';

for (const name of ['send-cronograma-messages', 'presenca-experimental-telegram']) {
  Deno.test(`${name}: only scheduler credentials reach operational code`, async () => {
    const oldJob = Deno.env.get('CRON_JOB_SECRET');
    const oldBackup = Deno.env.get('BACKUP_CRON_SECRET');
    const secret = 'fixture-scheduler-secret-000000';
    Deno.env.set('CRON_JOB_SECRET', secret);
    Deno.env.delete('BACKUP_CRON_SECRET');
    try {
      for (const headers of [{}, { Authorization: 'Bearer fixture-public' }, { Authorization: 'Bearer fixture-common-user' }]) {
        const result = authorizeCronOnly(new Request('https://fixture.invalid', { headers }));
        assertEquals(result.ok, false);
        assertEquals(result.status, 401);
      }
      assertEquals(authorizeCronOnly(new Request('https://fixture.invalid', { headers: { 'x-cron-secret': secret } })).ok, true);
      const path = `../../../supabase/functions/${name}/index.ts`;
      const source = await Deno.readTextFile(new URL(path, import.meta.url));
      assert(source.includes('authorizeCronOnly(req)'));
      assert(!source.includes('authorizeCronOrJwt'));
      const before = await Deno.readTextFile(new URL(`./${name}/before.index.ts`, import.meta.url));
      const operationalMarker = name === 'send-cronograma-messages' ? "  try {\n    const creds" : "  try {\n    const body";
      assertEquals(source.slice(source.indexOf(operationalMarker)), before.slice(before.indexOf(operationalMarker)));
    } finally {
      if (oldJob === undefined) Deno.env.delete('CRON_JOB_SECRET'); else Deno.env.set('CRON_JOB_SECRET', oldJob);
      if (oldBackup === undefined) Deno.env.delete('BACKUP_CRON_SECRET'); else Deno.env.set('BACKUP_CRON_SECRET', oldBackup);
    }
  });
}