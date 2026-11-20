import { expect, test } from 'bun:test';
import {
  alertaVaiAoTelegram, chaveAlerta, textoAlerta, textoAtivacao, textoRecusa,
} from './termoAvisoTelegramRegras.ts';
import { eventoNavegadorValido } from './segurancaTermoRegras.ts';

const pessoa = { nome: 'BIA SOUZA', email: 'bia@x.com', cargo: 'moderator', unidades: ['EVO MADALENA'] };
const pend = [{ id: 'u1', nome: 'EVO MADALENA', ativos: 7, aceitos: 2, pendentes: 5 }];

test('recusa identifica nome, cargo, unidade, horário de Recife e pendentes', () => {
  const t = textoRecusa(pessoa, '2026-11-20T18:05:09Z', 1, pend, false);
  expect(t).toContain('Termo recusado');
  expect(t).toContain('BIA SOUZA');
  expect(t).toContain('Recepção');
  expect(t).toContain('EVO MADALENA');
  expect(t).toContain('20/11/2026 às 15:05:09 (Recife)');
  expect(t).toContain('2 aceitaram · 5 pendentes');
});

test('ativação mostra desconectados por unidade e não repete encerramento ao religar', () => {
  const base = {
    quando: '2026-11-20T18:05:09Z', versao: 1, totalUsuarios: 11, sessoes: 13, pendentes: pend, teste: false,
    unidades: [{ nome: 'EVO BOA VIAGEM', usuarios: 7 }, { nome: 'EVO MADALENA', usuarios: 7 }],
  };
  const t = textoAtivacao({ ...base, reativado: false });
  expect(t).toContain('EVO BOA VIAGEM: 7 pessoas');
  expect(t).toContain('EVO MADALENA: 7 pessoas');
  expect(t).toContain('Total: 11 pessoas · 13 sessões encerradas');
  const r = textoAtivacao({ ...base, reativado: true });
  expect(r).not.toContain('Desconectados por unidade');
  expect(r).toContain('não foram encerradas outra vez');
});

test('alertas: só tipos de risco vão ao Telegram, no máximo um por pessoa, tipo e hora', () => {
  for (const t of ['violacao_permissao', 'rota_nao_autorizada', 'acesso_suspenso', 'tentativa_contornar_aviso', 'padrao_extracao_anormal']) {
    expect(alertaVaiAoTelegram(t)).toBe(true);
  }
  expect(alertaVaiAoTelegram('exportacao_dados')).toBe(false);
  expect(alertaVaiAoTelegram('termo_aceito')).toBe(false);
  const a = chaveAlerta('rota_nao_autorizada', 'u', new Date('2026-11-20T18:05:00Z'), 'd');
  expect(chaveAlerta('rota_nao_autorizada', 'u', new Date('2026-11-20T18:59:59Z'), 'd')).toBe(a);
  expect(chaveAlerta('rota_nao_autorizada', 'u', new Date('2026-11-20T19:00:00Z'), 'd')).not.toBe(a);
  expect(textoAlerta('rota_nao_autorizada', pessoa, '2026-11-20T18:05:09Z', 'Página /folha', false)).toContain('Ninguém foi suspenso automaticamente');
});

test('a tela pode informar tentativa de contornar o aviso, mas nunca DevTools/F12', () => {
  expect(eventoNavegadorValido('tentativa_contornar_aviso')).toBe(true);
  expect(eventoNavegadorValido('devtools_aberto')).toBe(false);
});
