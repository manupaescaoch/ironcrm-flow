import { validarControles, previaDocumento, lerGmailSeguro } from './gmailFinanceiroHomologacao.ts';
const assert = (value: boolean, msg: string) => { if (!value) throw new Error(msg); };
Deno.test('V3 leitura automática fica desligada sem autorização', () => {
  assert(validarControles({ ativo: true }) !== null, 'ativação indevida');
  assert(validarControles({ ativo: false }) === null, 'desligamento recusado');
});
Deno.test('V3 criação de contas fica bloqueada independentemente da leitura', () => {
  assert(validarControles({ criar_contas: true, ativo: false }) !== null, 'criação indevida');
});
Deno.test('V3 notificações ficam bloqueadas independentemente das contas', () => {
  assert(validarControles({ notificar_telegram: true, criar_contas: false }) !== null, 'notificação indevida');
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