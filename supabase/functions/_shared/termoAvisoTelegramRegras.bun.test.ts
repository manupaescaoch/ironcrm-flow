import { expect, test } from 'bun:test';
import {
  chaveAceite, chaveUnidadeCompleta, classificarFalhaRede, classificarResposta, MAX_TENTATIVAS, proximaTentativa,
  textoAceite, textoUnidadeCompleta, unidadesCompletas,
} from './termoAvisoTelegramRegras.ts';

const base = {
  nome: 'ANA <B>', email: 'ana@x.com', cargo: 'gerente', aceitoEm: '2026-11-20T18:05:09Z', versao: 1,
  aceiteId: '11111111-1111-1111-1111-111111111111', teste: false,
  unidades: [{ id: 'u1', nome: 'EVO BOA VIAGEM', ativos: 7, aceitos: 3, pendentes: 4 }],
};

test('aviso de aceite traz todos os campos pedidos, horário de Recife e contagem da unidade', () => {
  const t = textoAceite(base);
  expect(t).toContain('ANA &lt;B&gt;');
  expect(t).toContain('ana@x.com');
  expect(t).toContain('EVO BOA VIAGEM');
  expect(t).toContain('Gerente');
  expect(t).toContain('20/11/2026 às 15:05:09 (Recife)');
  expect(t).toContain('<b>Versão do termo:</b> 1');
  expect(t).toContain('11111111-1111-1111-1111-111111111111');
  expect(t).toContain('3 aceitaram · 4 pendentes');
  expect(t.startsWith('🧪')).toBe(false);
  expect(textoAceite({ ...base, teste: true }).startsWith('🧪')).toBe(true);
});

test('unidade completa só quando todos os ativos aceitaram', () => {
  expect(unidadesCompletas([{ id: 'a', nome: 'A', ativos: 7, aceitos: 7, pendentes: 0 }]).map((u) => u.id)).toEqual(['a']);
  expect(unidadesCompletas([{ id: 'a', nome: 'A', ativos: 7, aceitos: 6, pendentes: 1 }])).toEqual([]);
  expect(unidadesCompletas([{ id: 'a', nome: 'A', ativos: 0, aceitos: 0, pendentes: 0 }])).toEqual([]);
  expect(textoUnidadeCompleta({ id: 'a', nome: 'EVO MADALENA', ativos: 7, aceitos: 7, pendentes: 0 }, 1, base.aceitoEm, false)).toContain('7 de 7 aceitaram');
});

test('chaves únicas: um aviso por aceite e um aviso de unidade completa por versão', () => {
  expect(chaveAceite('A', 'D')).toBe('aceite:A:D');
  expect(chaveUnidadeCompleta('T', 'U', 'D')).toBe('unidade_completa:T:U:D');
});

test('tentativas: espera crescente e para no limite', () => {
  const agora = new Date('2026-11-20T18:00:00Z');
  expect(proximaTentativa(1, agora)?.toISOString()).toBe('2026-11-20T18:01:00.000Z');
  expect(proximaTentativa(3, agora)?.toISOString()).toBe('2026-11-20T18:15:00.000Z');
  expect(proximaTentativa(MAX_TENTATIVAS, agora)).toBeNull();
});

test('só repete o que com certeza não chegou ao Telegram', () => {
  expect(classificarResposta(200, { ok: true, result: { message_id: 9 } })).toEqual({ tipo: 'enviado', messageId: 9 });
  expect(classificarResposta(429, null).tipo).toBe('repetir');
  expect(classificarResposta(502, null).tipo).toBe('repetir');
  expect(classificarResposta(403, { ok: false }).tipo).toBe('definitivo');
  expect(classificarFalhaRede(new Error('x'), true).tipo).toBe('incerto');
  expect(classificarFalhaRede(new TypeError('error trying to connect: dns error'), false).tipo).toBe('repetir');
  expect(classificarFalhaRede(new Error('connection reset by peer'), false).tipo).toBe('incerto');
});
