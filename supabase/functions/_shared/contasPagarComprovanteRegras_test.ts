// Testes das regras do comprovante de pagamento (puras, sem rede).
import { acharContaComprovante, ehComprovante, nomeCasa, ContaComprovante } from './contasPagarComprovanteRegras.ts';

let falhas = 0;
function ok(nome: string, cond: boolean) {
  if (!cond) { falhas++; console.error(`FALHOU: ${nome}`); } else console.log(`passou: ${nome}`);
}

const contas: ContaComprovante[] = [
  { id: 'a', valor: 300, fornecedor: 'ARPEQ COM DE EQUIP LTDA ME', fornecedor_documento: '12345678000199', descricao: 'Equipamento', data_vencimento: '2026-10-23', status: 'pendente' },
  { id: 'b', valor: 479.78, fornecedor: 'SAO BRAZ', fornecedor_documento: '99988877000155', descricao: 'Aluguel out/2026', data_vencimento: '2026-10-23', status: 'pendente' },
  { id: 'c', valor: 300, fornecedor: 'ARPEQ COM DE EQUIP LTDA ME', fornecedor_documento: '12345678000199', descricao: 'Equipamento (parcela 2)', data_vencimento: '2026-11-23', status: 'pendente' },
  { id: 'd', valor: 150, fornecedor: 'CORREIOS', fornecedor_documento: '33344455000166', descricao: 'Postagem', data_vencimento: '2026-10-20', status: 'paga' },
];

// 1. Flag da IA decide se é comprovante
ok('comprovante marcado é comprovante', ehComprovante({ comprovante_pagamento: true }) === true);
ok('boleto não é comprovante', ehComprovante({ comprovante_pagamento: false }) === false);
ok('dado antigo sem flag não é comprovante', ehComprovante({}) === false);

// 2. CNPJ + valor exato e únicos → baixa direta
const r1 = acharContaComprovante({ comprovante_pagamento: true, cpf_cnpj: '33.344.455/0001-66', valor: 150 }, contas);
ok('CNPJ + valor exato único', r1.tipo === 'unica' && r1.conta!.id === 'd');

// 3. Dois débitos iguais do mesmo fornecedor → pede escolha
const r2 = acharContaComprovante({ comprovante_pagamento: true, cpf_cnpj: '12345678000199', valor: 300 }, contas);
ok('valor duplicado → candidatas', r2.tipo === 'candidatas' && r2.candidatas!.length === 2);

// 4. Nome casa mesmo sem CNPJ no comprovante
ok('nome do fornecedor casa', nomeCasa('ARPEQ COM DE EQUIPAMENTOS', 'ARPEQ COM DE EQUIP LTDA ME') === true);
const r3 = acharContaComprovante({ comprovante_pagamento: true, fornecedor: 'ARPEQ COM DE EQUIPAMENTOS', valor: 479.78 }, contas);
ok('sem fornecedor comum → nenhuma', r3.tipo === 'nenhuma');

// 5. Valor divergente dentro da tolerância → candidata divergente
const r4 = acharContaComprovante({ comprovante_pagamento: true, cpf_cnpj: '99988877000155', fornecedor: 'SAO BRAZ', valor: 500 }, contas);
ok('valor próximo → candidata divergente', r4.tipo === 'candidatas' && r4.candidatas!.length === 1 && r4.candidatas![0].divergente === true);

// 6. Valor muito diferente → nada
const r5 = acharContaComprovante({ comprovante_pagamento: true, cpf_cnpj: '99988877000155', valor: 5000 }, contas);
ok('valor fora da tolerância → nenhuma', r5.tipo === 'nenhuma');

// 7. Comprovante sem valor → nada
const r6 = acharContaComprovante({ comprovante_pagamento: true, cpf_cnpj: '12345678000199', valor: null }, contas);
ok('sem valor → nenhuma', r6.tipo === 'nenhuma');

if (falhas) { console.error(`${falhas} teste(s) falharam`); Deno.exit(1); }
console.log('Todos os testes passaram.');

Deno.test('comprovante com mesma linha digitável casa mesmo com nome diferente; conta cancelada é sinalizada', () => {
  const linha = '75696429320300002364200152726139516110001655723';
  const base = { id: 'x', valor: 16557.23, fornecedor: 'SICOOB PA - OLINDA/PE', fornecedor_documento: null, descricao: null,
    data_vencimento: '2026-10-26', linha_digitavel: '75696.42932 03000.023642 00152.726139 5 16110001655723' };
  const dados = { comprovante_pagamento: true, fornecedor: 'COOPERATIVA DE CREDITO', cpf_cnpj: '03.732.359/0001-41', valor: 16557.23, linha_digitavel: linha };
  const a = acharContaComprovante(dados, [{ ...base, status: 'pendente' }]);
  if (a.tipo !== 'unica') throw new Error(a.tipo);
  const b = acharContaComprovante(dados, [{ ...base, status: 'cancelada' }]);
  if (b.tipo !== 'cancelada') throw new Error(b.tipo);
});

Deno.test('caso Edmundo: conta sem fornecedor não casa sozinha, mas aparece em 1º na lista da unidade', async () => {
  const { contasParaEscolha, rotuloBotaoConta } = await import('./contasPagarComprovanteRegras.ts');
  const madalena: ContaComprovante[] = [
    { id: 'paga', valor: 2700, fornecedor: null, fornecedor_documento: null, descricao: 'ALUGUEL NF AR CONDICIONADO', data_vencimento: '2026-10-10', status: 'paga' },
    { id: 'dez', valor: 2700, fornecedor: null, fornecedor_documento: null, descricao: 'ALUGUEL NF AR CONDICIONADO', data_vencimento: '2026-12-10', status: 'pendente' },
    { id: 'nov', valor: 2700, fornecedor: null, fornecedor_documento: null, descricao: 'ALUGUEL NF AR CONDICIONADO', data_vencimento: '2026-11-10', status: 'pendente' },
    { id: 'luz', valor: 950, fornecedor: 'NEOENERGIA', fornecedor_documento: null, descricao: null, data_vencimento: '2026-11-05', status: 'pendente' },
    { id: 'canc', valor: 2700, fornecedor: null, fornecedor_documento: null, descricao: 'X', data_vencimento: '2026-11-01', status: 'cancelada' },
  ];
  const dados = { comprovante_pagamento: true, fornecedor: '51.808.647 EDMUNDO ORLANDO DA SILVA', cpf_cnpj: '51.808.647/0001-85', valor: 2700 };
  if (acharContaComprovante(dados, madalena).tipo !== 'nenhuma') throw new Error('não deveria casar sozinha');
  const lista = contasParaEscolha(dados, madalena);
  const ids = lista.map((x) => x.conta.id).join(',');
  if (ids !== 'nov,dez,luz') throw new Error(ids); // só pendentes; valor igual primeiro; vencimento mais antigo antes
  if (lista[0].divergente || !lista[2].divergente) throw new Error('marcação de valor diferente');
  if (rotuloBotaoConta(lista[0].conta).length > 64) throw new Error('rótulo grande demais');
});

Deno.test('lista da unidade respeita o limite e funciona sem valor lido', async () => {
  const { contasParaEscolha } = await import('./contasPagarComprovanteRegras.ts');
  const muitas: ContaComprovante[] = Array.from({ length: 10 }, (_, i) => ({
    id: String(i), valor: 100 + i, fornecedor: 'F', fornecedor_documento: null, descricao: null,
    data_vencimento: `2026-11-${String(20 - i).padStart(2, '0')}`, status: 'pendente',
  }));
  const l = contasParaEscolha({ valor: null }, muitas);
  if (l.length !== 6 || l[0].conta.id !== '9' || l.some((x) => x.divergente)) throw new Error(l.map((x) => x.conta.id).join(','));
});
