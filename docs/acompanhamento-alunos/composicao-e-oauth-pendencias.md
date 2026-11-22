# Acompanhamento — composição E1/E3, tratamento E4 e configuração OAuth

22/11/2026. Continuação do estado anterior; sem repetir os 77 testes aprovados, cadastrar clientes, usar tokens compartilhados ou alterar produção.

## Resultados implementados localmente

`src/lib/acompanhamentoAlunosComposicao.ts` complementa o adaptador existente. Não cria transporte, endpoint, conector, banco ou provedor OAuth. Não é importado pela página enquanto a delegação não estiver homologada.

### E1/E3

- Conversão das coleções integrais de base ativa, contratos, entradas físicas, logs/conexão e foto técnica existentes, por uma única unidade OS. Campos pessoais/financeiros não previstos são descartados. IDs numéricos inseguros não são arredondados; IDs decimais permanecem strings.
- Vínculos de matrícula usam unidade+ID de aluno e mantêm todas as matrículas; nomes/telefones/planos não são usados como identidade. Não cria vínculo de lead CRM.
- Renovações vigentes e já iniciadas: faixas exclusivas 0–7, 8–15 e 16–30. Status 4/5 não é transformado em vigente. Contratos vencidos status 3 permanecem indisponíveis.
- Frequência: somente último check-in observado na janela de 30 dias; sem entrada comprovada fica separado, com dias desconhecidos. A consulta completa de uma janela menor não comprova ausência de 30 dias. Faixas exclusivas 7–13, 14–20, 21–29, 30+.
- Treinos/avaliações cruzados com ativos por identidade. Usa a prescrição pertinente com validade mais recente, sem um vencido antigo ocultar um registro atual. Validade nula não vira vencimento; global sem treino/legados continuam indisponíveis.
- Vencidos agrupados por rótulo de professor dentro da unidade, mantendo `teacher_uid=null`; número de professores identificados permanece null. Não inventa identidade por nome.
- Central reutiliza as mesmas chaves de ação das séries específicas, sem criar tarefa, enviar contato ou persistir acompanhamento. Esta composição E1/E3 não substitui a composição de aniversários E2.
- Operação: entradas deduplicadas por chave-fonte, hora sem fuso tratada como relógio local ABC, quatro semanas fechadas/última semana domingo–sábado/mês anterior. Médias usam número de dias comprovados; períodos incompletos têm total null. Não há reservas, no-show ou ocupação simultânea inferidos de entradas físicas.
- Integralidade e atualização: coleções completas, logs finalizados atuais e referências de foto antes/depois iguais. Unidade cruzada, identidade conflitante ou troca de foto invalida a composição. Cada série conserva estado/data; subtotal parcial não é total completo.

As regras de seleção/calendário foram portadas dos helpers originais `studentFollowup`, `abcEvo`, `useStudentFollowup` e `hourlyEntries` do snapshot somente leitura do OS, adaptando IDs para strings e rejeitando fontes inconsistentes. Não foram alterados os helpers, rotinas ou cálculos do OS.

### E4

- Exige resposta agregada de unidade/período exatos, preservando amostras, denominadores, médias, NPS, percentis e datas sem somá-los.
- Formulários só entram pelo bloco `por_unidade` correspondente a um rótulo explicitamente conferido pelo futuro servidor. UUID OS no envelope não comprova sozinho o rótulo da fonte de formulários. Sem esse vínculo, o bloco fica null; não tenta aliases, geral/rede ou outra unidade.
- Blocos duplicados/inválidos, outra unidade/período ou dados sem data-fonte não são apresentados como cobertos.
- Whitelist exclui respostas individuais, comentários, filas nominais e valores financeiros. Follow-ups mantêm sua data própria de medição atual, separada do período histórico.

## Testes executados nesta etapa

- **26 testes novos aprovados, zero falhas, 58 asserções**, em um único arquivo: `bun test src/lib/acompanhamentoAlunosComposicao.bun.test.ts`.
- Casos novos: múltiplas matrículas; limites das faixas; contrato futuro/status 4/5; seleção técnica pertinente; validade desconhecida; identidade compartilhada da Central; professor sem ID; horário ABC local; presença desconhecida; janela curta; troca de foto; paginação incompleta/log de erro; fonte técnica antiga; unidade divergente; entrada duplicada/conflitante; períodos fechados/médias; minimização; E4 escopo, bloco geral, duplicação, denominadores e datas.
- Lint dos dois arquivos novos aprovado. Compilação automática registrada como OK.
- **Os 77 testes anteriores e a descoberta HTTP OAuth aprovada não foram repetidos.** Nenhum teste desta etapa acessou alunos reais, token OS, consentimento, RLS ou integração hospedada. Testes sintéticos não homologam autorização real.

## Verificação efetiva da delegação

- A descoberta pública OAuth HTTP 200 permanece evidência da etapa anterior, não prova de cliente/consentimento.
- O usuário confirmou às 12:16 UTC que cliente CRM, consentimento e vínculos CRM↔OS ainda não estão homologados. Não foi tratado como autorização para cadastrar ou ativar.
- Inspeção somente leitura dos nomes de tabelas/configurações CRM não localizou armazenamento específico de concessões/vínculos desta integração. Isso não certifica cadastro no provedor OS. Não foram lidos valores de credenciais ou reutilizado armazenamento OAuth bancário.
- O código de consentimento OS disponível ainda descreve acesso ao Financeiro; deve ser ajustado no próprio OS para representar honestamente o acesso de acompanhamento solicitado.
- Não há concessão legítima OS disponível neste consumidor; por isso não foram executadas consultas E1–E5 reais, nem testes de nove abas/perfis reais ou de revogação remota.

## O que falta configurar no EVO OS

1. **Cliente CRM no provedor OAuth já existente:** registrar identidade do aplicativo e retorno HTTPS exato, previamente definido pelo consumidor CRM. Usar autorização por código com PKCE S256; renovação somente se concedida pelo fluxo suportado. Não presumir endpoint, client ID, escopo de alunos ou callback ainda inexistente. Não é necessário criar novo conector ABC ou novo provedor.
2. **Consentimento correto:** mostrar o CRM e a finalidade de leitura de Acompanhamento, em vez do texto genérico Financeiro. Solicitar somente escopos efetivamente suportados/necessários; não inventar `students:read` ou transformar consentimento de login em acesso a alunos. Não conceder permissões novas automaticamente.
3. **Catálogo oficial:** disponibilizar pares de UUID CRM↔OS conferidos, unidades autorizadas e rótulo correspondente dos agregados de formulários. Intersectar direitos atuais CRM e OS; Aflitos/Santa Cruz e unidades sem cobertura não podem ser mapeadas por nome.
4. **Compatibilidade dos leitores:** comprovar token do cliente CRM aceito em E1/E2/E3/E4/E5, usuário ativo, direitos atuais, acesso ABC/Comparativo independentes e restrição de gerente. Comprovar recusa para token CRM sem delegação, unidade não autorizada e concessão revogada, sem modificar perfis para simular.
5. **Evidência segura:** retornar confirmação do cliente, callback aprovado, escopos concedidos e catálogo, sem tokens, client secret, sessões, nomes de alunos ou credenciais ABC. Dados e credenciais permanecem no lado servidor.

O CRM também precisará, em etapa especificamente autorizada, do callback/fluxo servidor e armazenamento criptografado de concessões por usuário, com `state` de uso único, PKCE, revogação/renovação e rechecagem de permissões. **Ainda não existem neste consumidor.** Não é possível terminar o OAuth apenas com a descoberta pública ou com código de composição puro; implementá-los na hospedagem atual alteraria produção e não foi autorizado aqui.

## Bloqueios restantes para as nove abas reais

- Cadastro/consentimento/concessão OAuth e catálogo oficial não homologados, conforme confirmação do usuário.
- Transporte autenticado por pessoa, armazenamento seguro, evidência de integralidade/referência e cursor vinculado ao usuário/unidade/recurso ainda ausentes; sem isso não há leitura autorizada real nem atualização de indicadores homologada.
- O núcleo local E1/E3/E4 está implementado, mas sua composição com E2/E5 e tradução final para cada aba/paginação não foi ativada ou homologada com payloads reais. A Central de aniversários e as listas individuais não disponíveis no contrato não foram inventadas.
- E0 continua bloqueado; contratos status 3, treinos legados, IDs de professores, respostas/filas individuais, reservas/no-show e capacidade simultânea permanecem sem cobertura comprovada.

Nenhuma publicação, implantação, migração, alteração de dados/permissões, automação, registro de cliente ou uso de chave/token compartilhado.