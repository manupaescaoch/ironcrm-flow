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