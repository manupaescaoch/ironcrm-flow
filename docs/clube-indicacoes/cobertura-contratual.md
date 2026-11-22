# Exportação CRM — cobertura contratual — 22/11/2026

## Alteração mínima

Somente `evo-os-formularios/exportacaoIndicacoes.ts` alterado em código de execução. A ação existente `exportar_indicacoes_confirmadas` agora emite `leitura: 'completa'` após comprovar a leitura integral dos candidatos do período/unidade e das identidades CRM usadas na validação.

- Exige contagem exata em cada página, tamanho coerente, IDs de registro únicos, contagem constante e recontagem final igual à cobertura obtida.
- Página curta com registros ainda faltando, paginação duplicada, contagem ausente/alterada, erro de página ou leitura de identidades inválida produzem HTTP 503 `consulta_indisponivel`, sem `leitura` e sem lista parcial declarada completa.
- Preservados versão 1, unidade/identificador, período, fuso America/Recife, total igual ao comprimento da lista, evidência humana, chave exclusiva e escopo server-side. Identidade ABC continua não verificada e os campos ABC continuam nulos.
- Nenhuma consulta/gravação financeira introduzida. Não foram alterados consumidores OS, chaves, configurações de escopo, permissões, endpoints ou interface.

## Validação real

Período solicitado: **23/11/2025 a 22/11/2026**, inclusivo em Recife, dentro do limite existente de 366 dias. Abrange as datas dos 150 registros legados observadas na consulta agregada.

| Unidade | Antes da implantação | Depois da implantação | Vínculos exportáveis |
| --- | --- | --- | --- |
| Setúbal | HTTP 200, sem declaração de leitura | HTTP 200, leitura completa | 0 |
| Boa Viagem | HTTP 200, sem declaração de leitura | HTTP 200, leitura completa | 0 |
| Madalena | HTTP 200, sem declaração de leitura | HTTP 200, leitura completa | 0 |

Seis chamadas reais autenticadas ao endpoint CRM, três antes e três após a implantação. A chave foi utilizada apenas em memória, sem retornar valor ou dados pessoais nos resultados. Validados período, versão, unidade, fuso, identidade ABC e coerência entre total e lista; após implantação, também `leitura`.

**Cobertura confirmada é a leitura integral do conjunto elegível à exportação, não validação das identidades dos 150 pendentes.** Lista vazia é correta: os legados não possuem vínculos humanos/evidências necessários. Não significa desconto zero, ABC conferido ou vínculo aprovado. Essa validação do serviço CRM não prova uma importação iniciada e aceita pelo consumidor OS.

## Conciliação preservada

Leitura agregada antes e após os testes: **Setúbal 30, Boa Viagem 43, Madalena 77 pendentes**, total 150; zero vínculos e zero evidências novas. Nenhuma atualização ou exclusão de interação realizada.

Verificados somente leitura os três triggers instalados e ativos: proteção de vínculos, bloqueio de exclusão e evidência expressa. A conciliação existente continua exigindo candidato da mesma unidade, matrícula, critério, anotação de 10–500 caracteres e confirmação humana; gravação condicional ao vínculo vazio e confirmação por retorno persistido permanecem intactas.

## Orientação para a equipe

1. Abrir **Clube de Indicações** na prévia com o acesso autorizado e selecionar a unidade correta e **Pendentes de conciliação**; conferir período/busca para não ocultar o histórico.
2. Abrir o vínculo de cada indicação e pesquisar o aluno indicador na mesma unidade. Conferir cadastro, identidade e final do telefone; não selecionar apenas porque o nome é parecido.
3. Escolher o critério efetivamente usado: **Cadastro do aluno conferido**, **Confirmado com o aluno** ou **Registro interno conferido**. Registrar uma nota objetiva de 10–500 caracteres descrevendo a evidência legítima; não preencher automaticamente.
4. Somente após resolver a identidade, marcar a confirmação expressa e clicar **Confirmar vínculo**. Conferir o sucesso persistido e o progresso da unidade. É uma gravação real e o vínculo confirmado fica protegido contra troca/exclusão.
5. Casos ambíguos, sem cadastro ou sem evidência continuam pendentes. Não inventar IDs ABC; a verificação ABC e qualquer elegibilidade/benefício continuam exclusivamente no EVO OS.
6. Como o filtro de exportação usa a data da interação, o OS deve reler o período histórico correspondente após vínculos humanos legítimos, usando a integração já existente.

## Regressões e limites

- **31 testes Deno aprovados**, incluindo paginação de 1.001 registros, falha na segunda página, truncamento, duplicação, contagem ausente/alterada, falha de identidade, autenticação exclusiva, escopo, NPS/cancelamento e push financeiro aposentado.
- **22 testes Bun aprovados**, 57 verificações, para critérios/evidências, retorno persistido e proteções de conciliação em banco isolado; nenhuma escrita real de teste.
- O primeiro comando Deno encontrou resolução local de SDK antigo da interface; executado novamente com configuração/dependências Deno isoladas em /tmp, sem alterar dependências do projeto. Verificação de tipos e testes passaram.
- Implantação confirmada exclusivamente de **evo-os-formularios**; três respostas reais pós-implantação confirmam o novo campo. Nenhuma publicação de frontend.
- Não executada persistência humana real nem validação nova com sessão comercial limitada; a equipe deve usar seus próprios acessos e interromper em recusa/identidade ambígua. Não foi criada associação para simular prontidão.