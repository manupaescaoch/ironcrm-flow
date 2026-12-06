import { validarControles, previaDocumento, lerGmailSeguro, janelaAssistida } from './gmailFinanceiroHomologacao.ts';
const assert = (value: boolean, msg: string) => { if (!value) throw new Error(msg); };
Deno.test('Operação assistida autoriza somente a leitura automática', () => {
  assert(validarControles({ ativo: true, criar_contas: false, notificar_telegram: false }) === null, 'leitura autorizada recusada');
  assert(validarControles({ ativo: false }) === null, 'desligamento recusado');
});
Deno.test('Criação de contas fica bloqueada independentemente da leitura', () => {
  assert(validarControles({ criar_contas: true, ativo: true }) !== null, 'criação indevida');
});
Deno.test('Notificações ficam bloqueadas independentemente das contas', () => {
  assert(validarControles({ notificar_telegram: true, criar_contas: false, ativo: true }) !== null, 'notificação indevida');
});
Deno.test('Janela assistida dura exatamente 72 horas e expira sem renovação automática', () => {
  const agora = new Date('2026-12-06T13:00:00.000Z');
  const j = janelaAssistida(null, null, agora);
  assert(j.iniciada_em === '2026-12-06T13:00:00.000Z', 'início incorreto');
  assert(j.ate === '2026-12-09T13:00:00.000Z' && !j.encerrada, 'fim incorreto');
  assert(janelaAssistida(j.iniciada_em, j.ate, new Date('2026-12-09T13:00:00.000Z')).encerrada, 'não expirou');
  assert(janelaAssistida(j.iniciada_em, j.ate, new Date('2026-12-08T13:00:00.000Z')).ate === j.ate, 'janela reiniciada');
});
Deno.test('V3 duplicado não produz prévia elegível', () => {
  const p = previaDocumento({ status: 'duplicado', motivo: 'Mesma linha' }, 'Setúbal');
  assert(p.lancamento === null && p.telegram === null && !p.elegivel, 'duplicado elegível');
});
Deno.test('V3 prévia pendente não inventa centro de custo ou custo de IA', () => {
  const p = previaDocumento({ status: 'simulado', dados: { valor: 123.45 } }, 'Setúbal');
  assert(p.lancamento?.conferencia_status === 'pendente_conferencia' && p.lancamento?.valor === 123.45, 'prévia incorreta');
  assert(p.lancamento?.centro_custo === null && p.custo === null, 'valor inventado');
});
for (const status of [401, 429, 503]) Deno.test(`V3 falha SIMULADA Gmail ${status} preserva erro e permite próxima leitura`, async () => {
  let chamadas = 0;
  const transporte: typeof fetch = async () => {
    chamadas++;
    return chamadas === 1 ? new Response('falha simulada', { status }) : Response.json({ emailAddress: 'teste-isolado' });
  };
  let erro = '';
  try { await lerGmailSeguro('https://example.test', {}, transporte); } catch (e) { erro = String(e); }
  assert(erro.includes(String(status)) && chamadas === 1, 'retry automático ou erro perdido');
  const r = await lerGmailSeguro('https://example.test', {}, transporte);
  assert(r.emailAddress === 'teste-isolado' && Number(chamadas) === 2, 'não recuperou');
});