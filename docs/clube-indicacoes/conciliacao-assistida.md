# Conciliação assistida — 21/11/2026, pedido 15:26 UTC

Reaproveitados filtro e diálogo existentes, sem novo endpoint ou conexão.

- Nome original continua visível na lista e no diálogo; candidatos buscados explicitamente na mesma unidade, sem seleção automática por nome/telefone.
- Identificação mínima: nome, final de telefone e unidade. Nenhum ID ABC atribuído.
- Progresso do histórico da unidade atual: total, vinculadas, pendentes, independente da busca/período. Sem consulta extra de progresso; reutiliza os registros já lidos. Falha de leitura não aparece como zero.
- Confirmação exige seleção, critério fechado da conferência, anotação de 10–500 caracteres e checkbox expresso. Trocar aluno, busca ou evidência invalida a confirmação; mudar usuário/unidade fecha o diálogo.
- Migração aditiva `drizzle/migrations/0068_indicacao_confirmacao_evidencia.sql` aplicada: coluna JSONB nullable e trigger complementar, sem backfill. SQL-fonte em `conciliacao-evidencia.sql`, idêntico à migração aplicada.
- O servidor valida usuário/papel/unidade, candidato e indicado na mesma unidade, confirma matrícula do candidato e exige evidência expressa. Registra usuário e horário reais da transação, critério/anotação, nome original/conferido e final do telefone lidos do cadastro. Ignora usuário/data/identificação enviados pelo cliente. Não calcula benefício ou altera cobrança.
- Evidência imutável; impede transferência da unidade/indicado de vínculo confirmado. Triggers anteriores de unicidade/imutabilidade/exclusão preservados. Linhas vinculadas antigas sem evidência não recebem confirmação fictícia.
- A atualização continua condicional ao vínculo vazio e à unidade, com leitura de retorno; sucesso exige indicador correto e evidência persistida com usuário, data e conteúdo confirmado.

## Validação

30 testes Bun aprovados: 9 do trigger em banco PGlite isolado, 10 das regras locais (progresso/expressão/evidência/retorno/identidade) e 11 regressões da apresentação dos benefícios. Não executadas escritas de teste no banco real.

Prévia com conta admin real, sem substituir respostas: Setúbal 30/0/30; Madalena 77/0/77; Boa Viagem 43/0/43 (total/vinculadas/pendentes). Nome original e candidatos reais visualizados; formulário preenchido para testar validação, mas cancelado sem clicar em Confirmar vínculo. Zero requisições de alteração de interações. Conferência no banco após testes: 150 pendentes, zero vínculos, zero evidências novas.

Computador e celular 390×844 verificados: diálogo dentro da tela com rolagem interna, sem overflow horizontal e sem erros de execução. Build automático OK.

Não foi confirmada identidade de aluno real nem homologada persistência pelo navegador em produção: isso requer ação humana legítima da equipe. Persistência/proteções ensaiadas apenas no banco isolado; estrutura instalada consultada somente leitura. Nenhum usuário não-admin foi impersonado; permissões do novo trigger foram ensaiadas isoladamente, políticas anteriores preservadas.

**Sem publicação.** A exigência de evidência já é server-side; versões antigas da interface que tentem consolidar sem evidência recebem recusa, não gravam vínculo sem auditoria. Não houve alterações de descontos, cobrança ou integração ABC.

## Validação final — pedido 15:34 UTC

- Sessão já injetada usada, com papel persistido `admin`; não havia sessão comercial limitada autorizada. Nenhuma conta criada, privilégio elevado ou sessão de outro usuário obtida. **Permissões comerciais não homologadas**; políticas de acesso por unidade revisadas somente leitura e testes isolados não substituem essa lacuna.
- 57 testes pertinentes aprovados: 30 Bun anteriores, 3 novos de troca/exclusão/desassociação de consolidados usando cópia das funções instaladas em PGlite isolado, 24 Deno de contrato de leitura e exportação/auth/escopo. O snapshot SQL de proteção é fixture de teste, nunca migração/implantação.
- Sessão admin real: total/vinculadas/pendentes 30/0/30 Setúbal, 77/0/77 Madalena, 43/0/43 Boa Viagem. Diálogo com candidato real exige critério, nota e expressão humana; mudar evidência invalida expressão, anotação curta desabilita confirmar. Não clicado o botão de confirmação.
- Falhas de leitura 503 induzidas apenas no contexto local do navegador: busca exibe erro e recupera ao tentar novamente; progresso exibe erro (não zero) e recupera após recarregar. Respostas reais usadas nas etapas normais e na recuperação. Não criados mocks na aplicação ou produção.
- Celular 390×844: diálogo dentro da tela e rolagem interna, sem overflow horizontal. Zero alterações de interações solicitadas, zero erros de execução observados. Build automático OK. Falhas HTTP de teste foram esperadas, não defeitos reais do servidor.
- Lista atual de secrets consultada sem valores: `EVO_CRM_INDICACOES_EXPORT_KEY` e `EVO_CRM_INDICACOES_EXPORT_UNIDADES` **ausentes**. `EVO_OS_INDICACOES_KEY` existe, mas serve à direção oposta e não foi validada nem reutilizada. Não configurados novos secrets.
- Exportação individual candidata continua preparada no mesmo endpoint, não implantada nesta fase; hoje contém zero vínculos confirmados exportáveis e zero identidades ABC verificáveis. Consumo real OS bloqueado por configuração/implantação e homologação, sem presumir conexão pronta.
- **Ainda não apto para publicação nesta validação completa**: falta sessão comercial autorizada para verificar permissões reais, e configuração/implantação/homologação da exportação segura CRM→OS. Não é uma reprovação dos testes da interface; são lacunas explícitas. Nenhuma publicação ou mudança em finanças/acesso OS.