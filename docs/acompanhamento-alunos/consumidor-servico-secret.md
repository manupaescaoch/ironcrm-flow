# Consumidor de serviço com Secret administrativo

## Preparado, não ativado

O módulo servidor `acompanhamentoServico.ts` fornece `criarLeitorServicoOS()` e 12 casos de homologação: quatro leituras (Renovações, Frequência, Treinos, Aniversariantes) em cada uma das três unidades autorizadas. Não existe receptor de credenciais, endpoint público, agendamento novo ou importação pelas abas. As abas mantêm sua autenticação atual.

O único segredo consultado é `EVO_OS_SERVICE_API_KEY` via ambiente servidor. Ausência retorna `bloqueado / secret_servico_pendente` antes do transporte. Não há fallback para chave pessoal, sessão administrativa, OAuth ou ES256. A chave é enviada apenas no cabeçalho Authorization Bearer ao leitor fixo, com `x-crm-auth-mode: service`; corpo e cabeçalhos não incluem identidade nem sessão de usuário.

## Contrato preservado

- Mapeamento explícito das unidades CRM para Setúbal, Boa Viagem e Madalena no OS; outras unidades e operação por horário são rejeitadas no consumidor de serviço.
- Limite por página 1–200, cursor numérico até 100000; janelas de Renovações 7/15/30, Frequência 7/14/21/30 e Treinos 7/14/30. Período opcional de aniversários permanece no contrato original.
- Cada chamada lê uma página. Treinos preserva cursores independentes de `vencidos` e `a_vencer`; frequência preserva `sem_checkin`. Não combinar cursores, listas ou alunos entre unidades. Ao coletar todas as páginas, seguir cada fluxo separadamente, deduplicar por registro estável e não considerar um fluxo encerrado só porque o outro terminou.
- Respostas exigem `autenticacao: servico`, fonte e escopo de cobertura compatíveis, além do envelope v2 e unidade esperada. Frequência de serviço é a lista individual de topo, não os agregados geográficos da sessão pessoal.
- Cobertura insuficiente continua indisponível; treino legado/sem treino continua indisponível. Aniversários sem telefone na resposta de serviço não recebem contato inventado. Parcial não vira completo e vazio não comprova cobertura.
- Transporte sem redirecionamentos ou retries, limite total de 15 segundos e corpo de 1 MB. 401/403 bloqueiam acesso, 409/422 preservam indisponibilidade, 429 mantém retry-after válido e demais falhas são genéricas. Corpos de erro, exceptions do provedor e campos extras nunca são registrados ou retornados.

## Procedimento oficial

1. O administrador cadastra a credencial exclusiva de serviço em **Settings → Secrets**, nome `EVO_OS_SERVICE_API_KEY`; não colar no chat ou usar a chave pessoal legada. Esta etapa não emite credencial.
2. Após o cadastro, confirmar somente presença do nome no cofre. Executar explicitamente as 12 consultas server-only, sem ativar cron e sem usar sessão pessoal nas chamadas de serviço.
3. Para cada unidade/aba, seguir a paginação até o fim de cada fluxo. Comparar registros estáveis, totais, referência, atualização, cobertura, janelas e status parcial/indisponível com as leituras existentes na mesma janela. A sessão legítima é usada somente para a leitura existente de comparação, nunca como autenticação do consumidor de serviço.
4. Registrar apenas contagens e divergências não identificáveis; não gravar chave, corpo bruto, dados pessoais ou cabeçalhos. Uma fixture aprovada não conta como leitura real homologada.
5. A homologação não ativa automações. Integrações, 18 agendamentos, cinco abas e FU continuam inalterados.

## Estado em 22/11/2026 23:32 UTC

- Secret encontrado na lista protegida de nomes: NÃO.
- Leituras reais homologadas: 0/12; comparação com dados reais pendente.
- Consumidor preparado para uso interno após configuração; não conectado a automações nem implantado como endpoint.
- Pendência: cadastro administrativo do Secret, seguido de execução explícita e comparação das 12 leituras.
- Validação isolada: 45 testes aprovados nos cinco arquivos de contrato/consumidor; 12 combinações sintéticas não contam na homologação real. O teste antigo que ainda restringia o leitor pessoal a duas abas foi atualizado para o contrato atual de cinco abas, sem alterar o consumidor pessoal.
## Execução em 22/11/2026 23:50 UTC

- Secret encontrado: SIM (formato aceito pelo consumidor).
- 12/12 consultas recusadas pelo EVO OS (401/403 → `sem_acesso / revogada_ou_nao_autorizada`).
- Leituras homologadas: 0/12; comparação não realizada por ausência de dados.
- Pendência: confirmar no EVO OS que a chave cadastrada é a credencial de serviço ativa (não a pessoal) e está autorizada para as três unidades.

## Execução em 22/11/2026 23:58 UTC (após atualização da chave)

- 12/12 consultas aceitas em modo serviço, sem sessão; unidade da resposta confere em todas; 0 repetições; 0 registros cruzados entre unidades; paginação completa (Aniversariantes Setúbal e Madalena em 2 páginas).
- Treinos retorna `parcial` nas três unidades (cobertura incompleta no OS).
- Comparação com as leituras logadas das abas: não realizada (exige sessão de usuário no CRM).
