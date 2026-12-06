import { assertEquals, assertRejects } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { extracaoValidada, prepararEscopoCaixa, previaPar, sugerirClassificacao } from './gmailFinanceiroV4.ts';
import { previaDocumento, lerGmailSeguro } from './gmailFinanceiroHomologacao.ts';
import { baixarDocumentoPorLink } from './gmailFinanceiroLinks.ts';
const dados = { tipo_documento: 'boleto', cpf_cnpj: '12.799.249/0001-98', pagador_cnpj: '67.802.937/0001-51', valor: 75.47, numero_documento: '599091786', data_vencimento: '2026-12-16' };
const boleto = { unidade_id: 'setubal', message_id: 'encaminhamento', dados };
const nota = { ...boleto, dados: { ...dados, tipo_documento: 'nota_fiscal', numero_documento: '479868', competencia: '2026-12', data_vencimento: null, descricao: 'EVO API PRO: 12/2026.' } };
Deno.test('V4 par de R$75,47 propõe uma obrigação revisável e dois documentos, não soma valores', () => {
  const par = previaPar(boleto, nota);
  assertEquals(par?.valor, 75.47); assertEquals(par?.quantidade_obrigacoes_proposta, 1);
  assertEquals(par?.documentos, ['599091786', '479868']); assertEquals(par?.competencia, '2026-12');
  const p = previaDocumento({ ...boleto, status: 'possivel_vinculo' }, 'Setúbal', null, par);
  assertEquals(p.lancamento?.conferencia_status, 'pendente_conferencia'); assertEquals(p.elegivel, false);
});
Deno.test('V4 par não une outra unidade, outro pagador, valor ou mensagem', () => {
  assertEquals(previaPar(boleto, { ...nota, unidade_id: 'outra' }), null);
  assertEquals(previaPar(boleto, { ...nota, message_id: 'outra' }), null);
  assertEquals(previaPar(boleto, { ...nota, dados: { ...nota.dados, valor: 75 } }), null);
  assertEquals(previaPar(boleto, { ...nota, dados: { ...nota.dados, pagador_cnpj: 'outro' } }), null);
});
Deno.test('V4 sugere Outros do histórico aprovado; centro de custo ausente continua nulo', () => {
  const s = sugerirClassificacao(dados, [{ fornecedor_documento: dados.cpf_cnpj, conferencia_status: 'aprovada', categoria: 'Outros' }], [{ nome: 'EVO W12', cnpj: '12799249000198', ativo: true }]);
  assertEquals(s.categoria, 'Outros'); assertEquals(s.centro_custo, null); assertEquals(s.fornecedor, 'EVO W12'); assertEquals(s.revisao, true);
});
Deno.test('Categoria autorizada Sistemas e softwares aplica-se ao EVO API PRO de Setúbal sem aprovar ou alterar a extração', () => {
  const par = previaPar(boleto, nota);
  const s = sugerirClassificacao(par, [{ fornecedor_documento: dados.cpf_cnpj, conferencia_status: 'aprovada', categoria: 'Outros' }], []);
  assertEquals(s.categoria, 'Sistemas e softwares');
  assertEquals(s.revisao, true);
  assertEquals(s.fonte, 'Categoria definida pelo proprietário para EVO API PRO de Setúbal; revisão obrigatória');
  assertEquals(nota.dados.descricao, 'EVO API PRO: 12/2026.');
  const p = previaDocumento({ ...boleto, status: 'possivel_vinculo' }, 'Setúbal', s, par);
  assertEquals(p.lancamento?.categoria, 'Sistemas e softwares');
  assertEquals(p.lancamento?.conferencia_status, 'pendente_conferencia');
});
Deno.test('Categoria API PRO não reclassifica outro serviço do fornecedor', () => {
  assertEquals(sugerirClassificacao({ ...dados, descricao: 'MENSALIDADE EVO' }, [], []).categoria, null);
});
Deno.test('Categoria API PRO não vale para outro fornecedor', () => {
  assertEquals(sugerirClassificacao({ ...nota.dados, cpf_cnpj: '11111111111111' }, [], []).categoria, null);
});
Deno.test('Categoria API PRO não vale para outro pagador ou sem identificação fiscal de Setúbal', () => {
  for (const pagador_cnpj of ['11111111111111', null]) {
    assertEquals(sugerirClassificacao({ ...nota.dados, pagador_cnpj }, [], []).categoria, null);
  }
});
Deno.test('V4 centro de custo definido pelo proprietário vale para a conferência e continua revisável', () => {
  const s = sugerirClassificacao(dados, [{ fornecedor_documento: dados.cpf_cnpj, conferencia_status: 'aprovada', categoria: 'Outros' }], [{ nome: 'EVO W12', cnpj: '12799249000198', ativo: true }], { '12799249000198': 'sistemas' });
  assertEquals(s.centro_custo, 'SISTEMAS'); assertEquals(s.centro_custo_fonte, 'Definição do proprietário para este CNPJ'); assertEquals(s.revisao, true);
});
Deno.test('V4 CNPJ sem definição, valor inválido ou mapa quebrado não inventa centro de custo', () => {
  assertEquals(sugerirClassificacao(dados, [], [], { '99999999999999': 'SISTEMAS' }).centro_custo, null);
  assertEquals(sugerirClassificacao(dados, [], [], { '12799249000198': 42 }).centro_custo, null);
  assertEquals(sugerirClassificacao(dados, [], [], null).centro_custo, null);
  assertEquals(sugerirClassificacao(dados, [], [], ['SISTEMAS']).centro_custo, null);
});
Deno.test('V4 categorias divergentes ou não aprovadas não são escolhidas', () => {
  const historico = ['Outros', 'Serviços'].map((categoria) => ({ fornecedor_documento: dados.cpf_cnpj, categoria, conferencia_status: 'aprovada' }));
  assertEquals(sugerirClassificacao(dados, historico, []).categoria, null);
  assertEquals(sugerirClassificacao(dados, [{ ...historico[0], conferencia_status: null }], []).categoria, null);
});
Deno.test('V4 caixa pessoal exige autorização e marcador; identidades de mensagem são separadas', () => {
  for (const caixa of [{ email: 'pessoal@example.test', autorizada: false, pessoal: true, marcadores: ['Financeiro'] }, { email: 'pessoal@example.test', autorizada: true, pessoal: true, marcadores: [] }]) {
    let recusado = false; try { prepararEscopoCaixa(caixa); } catch { recusado = true; } assertEquals(recusado, true);
  }
  const p = prepararEscopoCaixa({ email: 'pessoal@example.test', autorizada: true, pessoal: true, marcadores: ['Financeiro/EVO'] });
  const f = prepararEscopoCaixa({ email: 'financeiro@example.test', autorizada: true, pessoal: false, marcadores: [] });
  assertEquals(p.filtro, '{label:"Financeiro/EVO"}'); assertEquals(p.chaveMensagem('id') === f.chaveMensagem('id'), false);
});
Deno.test('V4 resposta autenticada SIMULADA do gateway; não comprova renovação OAuth', async () => {
  let renovacoes = 0;
  const transporte: typeof fetch = async () => { renovacoes++; return Response.json({ autenticado: true }); };
  const r = await lerGmailSeguro('https://example.test', {}, transporte);
  assertEquals(r.autenticado, true); assertEquals(renovacoes, 1);
});
Deno.test('V4 IA indisponível SIMULADA não fornece dados e próxima execução recupera', async () => {
  await assertRejects(() => extracaoValidada(async () => ({ ok: false, error: 'IA [503] simulada' })), Error, '503');
  const r = await extracaoValidada(async () => ({ ok: true, dados })); assertEquals(r.valor, 75.47);
});
Deno.test('V4 interrupção SIMULADA na leitura preserva falha sem retry oculto', async () => {
  let chamadas = 0;
  await assertRejects(() => lerGmailSeguro('https://example.test', {}, async () => { chamadas++; throw new DOMException('interrompido', 'AbortError'); }));
  assertEquals(chamadas, 1);
});
Deno.test('V4 link 503 SIMULADO falha seguro e leitura posterior recupera', async () => {
  let chamadas = 0;
  const dependencias = { destinoPublico: async () => true, transporte: (async () => { chamadas++; return chamadas === 1 ? new Response('falha', { status: 503 }) : new Response('%PDF-1.4 teste', { headers: { 'Content-Type': 'application/pdf' } }); }) as typeof fetch };
  assertEquals((await baixarDocumentoPorLink('https://example.test/a.pdf', ['example.test'], dependencias)).ok, false);
  assertEquals((await baixarDocumentoPorLink('https://example.test/a.pdf', ['example.test'], dependencias)).ok, true);
});