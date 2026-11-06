import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { callerAllowed, resolveRecipient } from './taskRecipientAuth.ts';

const U = 'u-1';
Deno.test('admin passa sem vínculo', () => assertEquals(callerAllowed({ roles: ['admin'], callerUnidades: [], unidadeId: U }), true));
Deno.test('perfil comum vinculado à unidade passa', () => assertEquals(callerAllowed({ roles: ['user'], callerUnidades: [U], unidadeId: U }), true));
Deno.test('moderator sem vínculo é recusado', () => assertEquals(callerAllowed({ roles: ['moderator'], callerUnidades: ['x'], unidadeId: U }), false));
Deno.test('gerente global só onde previsto (rotinas)', () => {
  assertEquals(callerAllowed({ roles: ['gerente'], callerUnidades: [], unidadeId: U }), false);
  assertEquals(callerAllowed({ roles: ['gerente'], callerUnidades: [], unidadeId: U, extraGlobalRoles: ['coordenador', 'gerente'] }), true);
});

const users = [{ id: 'a', name: 'Ana Souza' }, { id: 'b', name: 'JOÃO' }, { id: 'c', name: 'joão' }];
Deno.test('nome não persistido é bloqueado', () =>
  assertEquals(resolveRecipient({ requestedName: 'ANA SOUZA', persistedNames: ['OUTRO'], users, unitLinkedUserIds: [] }), { ok: false, reason: 'responsavel_not_persisted' }));
Deno.test('nome único resolve', () =>
  assertEquals(resolveRecipient({ requestedName: 'ana  souza', persistedNames: ['ANA SOUZA'], users, unitLinkedUserIds: [] }), { ok: true, userId: 'a' }));
Deno.test('homônimos desempatados pelo vínculo da unidade', () =>
  assertEquals(resolveRecipient({ requestedName: 'JOÃO', persistedNames: ['JOÃO'], users, unitLinkedUserIds: ['c'] }), { ok: true, userId: 'c' }));
Deno.test('homônimos sem vínculo único são bloqueados', () =>
  assertEquals(resolveRecipient({ requestedName: 'JOÃO', persistedNames: ['JOÃO'], users, unitLinkedUserIds: ['b', 'c'] }), { ok: false, reason: 'ambiguous_recipient' }));
Deno.test('sem conta correspondente', () =>
  assertEquals(resolveRecipient({ requestedName: 'ZÉ', persistedNames: ['ZÉ'], users, unitLinkedUserIds: [] }), { ok: false, reason: 'user_not_found' }));
