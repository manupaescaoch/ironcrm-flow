# Correções prioritárias pré-publicação — 22/11/2026

## Entrega objetiva

1. **Segurança corrigida: SIM**, na versão de prévia. Falha/retorno inválido de páginas permitidas bloqueia acesso; ausência de restrição só é aceita após resposta válida sem registro. Todos os quatro guardas de página esperam essa confirmação. Nenhuma permissão persistida ou regra do servidor alterada.
2. **FU Comercial BV/Madalena pronto para ativação: NÃO.** Aviso individual Nina, Abrir/Enviado, reserva e webhook já estão implementados. A função de confirmação existente contempla administrador/comercial, mas não o perfil de recepção da equipe identificada anteriormente. A consulta atual confirmou essa incompatibilidade; liberar avisos agora permitiria botões que a equipe não consegue confirmar. Nenhuma ampliação de papel foi autorizada ou feita.
3. **Gestão de Alunos pronta para validação real pelo administrador: SIM.** Página existente na prévia, cinco abas e seletor das três unidades preservados. Não é declaração de dados homologados. A sessão interna sem identificação exigida pelo CRM não comprova falha da API Key; não repetir essas consultas nem reconstruir a integração.
4. **Impedimentos restantes para publicação:** confirmação Comercial compatível com a equipe e homologação legítima; conferência real das cinco abas nas três unidades; rotação autorizada/consumidores externos comprovados da credencial histórica; demais FU bloqueados descritos na auditoria anterior. Publicação não autorizada.

## Segurança: verificação restrita ao defeito

- Cinco testes novos, 14 asserções, aprovados: falha fechada, ausência de registro versus dado inválido, preservação da lista legítima, logout/retorno à mesma conta, troca de conta/nova tentativa.
- Navegador com sessão de administrador disponível: simulação somente da falha da consulta de restrições exibiu aviso recuperável, sem montar CRM/menu; Tentar novamente voltou à consulta real e abriu CRM/menu. Nenhum papel/grant foi simulado ou gravado.
- A geração de autoridade invalida retornos antigos de papel, páginas e troca obrigatória de senha; inicialização de sessão não substitui evento de autenticação mais recente. Testes de troca de identidade são isolados, não encerram sessões reais.
- Compilação automática registrada como OK; nenhum teste já aprovado repetido. Não houve publicação.

## FU Comercial: estado relido sem envio

- Supressão Z-API continua ativa somente nas duas unidades; Setúbal não foi alterado.
- Avisos Telegram continuam desligados, com corte configurado em 23/11/2026. Nenhuma configuração, tarefa ou mensagem modificada.
- Textos, botões, idempotência e confirmação reaproveitam a implementação e os testes aprovados do relatório `fu-pendencias-conclusao-2026-11-22.md`.
- Antes de ativar, resolver especificamente a autorização da confirmação para quem já atende o Comercial, sem trocar globalmente o papel dessas pessoas. Isso exige aprovação da regra de servidor correspondente; não está incluído na preservação das regras atuais.
- Na ativação futura, revisar o corte para a data efetiva autorizada, excluindo retroativos; não simplesmente habilitar com a data antiga após atraso.

## Conferência pelo administrador no navegador

Usar a prévia deste projeto, na sessão normal de administrador. Se necessário, entrar pelo login normal; não copiar tokens, abrir ferramentas de desenvolvimento ou compartilhar credenciais.

1. Abrir **Gestão de Alunos** pelo menu.
2. Escolher **Setúbal**, depois **Boa Viagem** e **Madalena**, separadamente.
3. Em cada unidade, abrir as cinco abas e aguardar a consulta concluir. Usar **Atualizar** somente quando precisar de nova leitura.
4. Conferir Renovações, Frequência, Treinos e Aniversariantes no filtro inicial de sete dias e verificar a cobertura apresentada, sem interpretar indisponibilidade como zero alunos.
5. Na Frequência por horário, para a data de referência de 22/11: quatro semanas 25/10–21/11/2026; última semana 16–21/11; mês anterior outubro dentro do limite de consulta, com cobertura parcial identificada. Em outro dia, os períodos móveis mudam corretamente.
6. Registrar apenas unidade, aba, filtro, datas solicitadas, status e cobertura. Não enviar nomes/telefones de alunos nem credenciais. Não confirmar contatos, editar alunos ou disparar FU nesta conferência.

O acesso já disponível é o caminho de validação, não um módulo novo. Nenhuma chamada OS adicional executada com a sessão interna do agente nesta correção.

## Rotação segura preparada, não executada

A exposição é documentada historicamente; a existência atual de nomes de secrets não comprova revogação. Não foram lidos/comparados valores, derivados ou comandos integrais de agendamentos.

Inventário atual por classificação sem segredo: 18 agendamentos, 17 ativos e 1 inativo; 14 referenciam configuração do banco, 1 utiliza cabeçalho literal a revisar, 2 utilizam apikey e 1 é limpeza SQL sem credencial HTTP. A classificação não compara os valores nem garante sucesso dos endpoints.

O helper atual aceita as duas credenciais de automação configuradas. O backup já teve compatibilização documentada; a divergência descrita no levantamento antigo não deve ser reapresentada como defeito atual comprovado. Permanecem pendentes consumidores externos e autorização literal do retry/rotinas.

Sequência para autorização separada:

1. Confirmar os consumidores externos e os literais existentes sem revelar seu conteúdo; obter plano de reversão de código/configuração, sem restauração de alunos.
2. Preparar aceitação temporária da nova credencial, mantendo as atuais durante a transição. Para credencial aleatória exclusiva do aplicativo, utilizar o gerador seguro; para valor compartilhado com serviço externo, formulário seguro com geração/cópia pelo responsável. Nenhuma chave é criada nesta etapa.
3. Migrar configuração do banco, agendamentos, triggers e chamadas internas preservando horários, atividade e unidade. Não reativar o agendamento inativo.
4. Acompanhar execuções naturais com resultado HTTP/endpoint, não apenas submissão SQL; não disparar testes reais de mensagens.
5. Revogar todas as credenciais antigas em todos os leitores/literais após comprovar migração. Não retirar só uma das duas nem manter aceitação legada indefinidamente.

**Não houve rotação, implantação de funções, alteração de agendamentos, mensagens, dados de alunos ou publicação nesta entrega.**