# Auditoria real e exportação de vínculos — 21/11/2026, pedido 15:19 UTC

## Números consultados no banco do CRM

| Unidade | Registros com texto | Com matrícula | indicador_lead_id | Pendentes | Ambas as pontas ABC verificáveis |
|---|---:|---:|---:|---:|---:|
| Setúbal | 30 | 30 | 0 | 30 | 0 |
| Boa Viagem | 43 | 43 | 0 | 43 | 0 |
| Madalena | 77 | 77 | 0 | 77 | 0 |
| Total | 150 | 150 | 0 | 150 | 0 |

Aflitos e Santa Cruz: zero registros de indicação por texto. Os 150 também representam 150 leads indicados distintos. Nenhuma linha modificada. Consulta do esquema público não encontrou coluna de identidade ABC/EVO em qualquer tabela. A leitura OS devolve identidades OS mas não comprova identidade ABC nem as persiste nos leads; não é fonte para conciliar por nome. Zero ABC verificável significa **nenhuma evidência armazenada identificável no CRM**, não ausência de cadastro na ABC.

## O que já existia

`evo-os-formularios` já contém exportação individual opt-in `tipo: indicacoes`, protegida pelo token dos formulários, com indicado, indicador CRM opcional, unidade e datas; não se limita a totais. Inclui legados por texto e não contém IDs ABC. Não satisfaz o novo requisito de credencial específica e somente vínculos confirmados. Fonte local auditada; não foi comprovado o consumo desse modo pelo OS nem a equivalência da versão hospedada. Preservado sem mudanças no contrato legado.

## Ajuste preparado, não implantado

Reutilizado o mesmo endpoint: POST com `acao: exportar_indicacoes_confirmadas`, `unidade` (uma de setubal/boa_viagem/madalena), `periodo_inicio` e `periodo_fim` em YYYY-MM-DD, intervalo inclusivo máximo de 366 dias, horário Recife. Sem URL fornecida pelo cliente, sem segunda conexão ou novo endpoint.

- Cabeçalho `x-evo-token`: chave **EVO_CRM_INDICACOES_EXPORT_KEY**, exclusiva para OS ler CRM; não aceita chave de formulários, Marketing, financeira ou a chave de leitura CRM→OS.
- Escopo do servidor **EVO_CRM_INDICACOES_EXPORT_UNIDADES**: lista de slugs autorizados separados por vírgula. Ausente, vazia ou com item desconhecido = acesso negado. O pedido não altera escopo. Unidade precisa estar ativa.
- Somente leitura: SELECT, sem RPC financeira, HTTP externo, mensagens, publicação ou cálculo.
- Somente matrícula fechada com data, indicador CRM não nulo, carimbo/autor humano do vínculo e ambos os leads na mesma unidade; autoindicação descartada. Paginação interna e leitura explícita das identidades por unidade.
- Resposta v1: `unidade`, `unidade_id`, período, `fuso`, `atualizado_em`, `total_indicacoes`, `identidade_abc` e `indicacoes[]`.
- Cada item: `interacao_id` (identidade da interação/matrícula comercial), `unidade_id`, `lead_indicado_id`, `indicador_lead_id`, `data_interacao`, `data_matricula`, `vinculada_em`, `status_conciliacao: vinculada`, `indicador_abc_id: null`, `indicado_abc_id: null`, `identidade_abc: nao_verificada`.
- Não exporta nomes, telefone, email, notas ou texto legado nesse novo modo. Nulos ABC nunca são IDs CRM substituídos, benefício ou evidência positiva. OS deve bloquear concessão dependente de ABC até identificação oficial.
- HTTP 401 sem chave/errada; 400 pedido inválido; 403 escopo ausente/proibido/unidade inativa; 503 leitura indisponível. 200 vazio significa zero vínculos comerciais exportáveis, **não conferência publicada nem desconto 0%**.
- Auditoria reutiliza `integracao_requisicoes`, sem payload pessoal ou credenciais. O token da exportação não abre formulários e vice-versa.

## Interface

Filtro “Pendentes de conciliação” e opção “Vinculadas” na lista comercial, sem afetar percentuais oficiais. Reutilizado o diálogo manual: seleção explícita de aluno da unidade, confirmação humana obrigatória, aviso de vínculo comercial imutável que não confirma ABC/benefício. A gravação exige unidade atual autorizada e retorno da linha vinculada; nenhuma linha atualizada não vira sucesso. Proteções existentes de banco, histórico e unicidade preservados.

## Como obter identidades ABC sem criar correspondências

No EVO OS, obter da integração oficial ou exportação autorizada da ABC o ID estável de cada aluno e a unidade. Se a planilha não trouxer esses IDs, solicitar uma exportação com a coluna de identificação oficial ou consultar o cadastro oficial; não usar linha da planilha, nome, telefone ou UUID CRM como ID ABC. Registrar correspondência CRM↔ABC revisada por humano para indicador e indicado, com fonte, unidade, data e responsável, no sistema dono da conciliação (OS). Pessoas ambíguas permanecem pendentes. Definir o contrato dessa evidência antes de adicionar persistência/importação no CRM. Nenhum vínculo ou tabela de identidade inventados nesta fase.

## Bloqueios precisos

1. Os 150 legados ainda precisam de seleção e confirmação humana do indicador CRM; nenhum exportável no novo modo hoje.
2. Não existem identidades ABC verificáveis no CRM para ambas as pontas. OS precisa obter e revisar a correspondência oficial; a conferência financeira depende disso.
3. Chave própria **de exportação OS→CRM** e lista de unidades ainda não configuradas. Cadastrar em Configurações do projeto → Secrets e guardar a mesma chave apenas no servidor OS. Não enviá-la pelo chat; a chave CRM→OS já existente não é reutilizada.
4. O candidato do modo de exportação não foi implantado; é necessário configurar, autorizar implantação isolada e homologar chamada real do OS. Não alegar integração ponta a ponta concluída.
5. OS informou zero conferências/publicações: importar planilha identificada e “Registrar conferência e publicar no CRM” no OS. A última validação do leitor também registrou 401; não revalidado remotamente nesta auditoria.

Sem publicação, migração, alteração de cobrança/desconto, configuração de segredo ou gravação de vínculos reais.

## Validação desta fase

- 25 testes Deno aprovados (7 novos e 18 regressões), com transporte/banco substituídos apenas no teste isolado; 18 testes Bun aprovados (3 novos). Total 43 aprovados, zero falhas.
- Chaves ausente/errada/cruzada, escopo ausente/desconhecido/outra unidade, datas inválidas, ambos os leads na unidade, vínculo humano, matrícula, ausência ABC e erro fechado cobertos.
- Índice único de vínculo por indicado e função de imutabilidade existentes consultados no banco, sem alterações. Não ensaiadas operações destrutivas em dados reais.
- Prévia autenticada com conta admin real, sem interceptação: Boa Viagem 43 registros, filtro pendentes 43, vinculadas zero; diálogo com aluno real selecionado exige confirmação humana antes de habilitar salvar. Cancelado sem enviar atualização. Celular 390×844 sem overflow, zero erros de execução.
- Não foi feita gravação de vínculo real ou teste de persistência hospedada; não-admin/OS autenticado não exercitados nesta fase. Escopo server-to-server validado nos testes isolados; homologação hospedada bloqueada pela configuração/implantação.
- Build automático OK. Nada publicado ou implantado nesta fase.