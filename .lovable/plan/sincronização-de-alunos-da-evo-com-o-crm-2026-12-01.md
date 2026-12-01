# Sincronização de alunos da EVO com o CRM

## Objetivo
O CRM busca sozinho, todo dia, a lista de alunos da EVO de cada unidade e cruza com os alunos do CRM pelo telefone. Assim a gestão vê quem está ativo na EVO e falta no CRM, quem está no CRM e não aparece na EVO, e onde o telefone não bate.

## O que muda para a equipe
- Nova aba "Conferência EVO" na Operação (só gestão e admin), por unidade:
  - Alunos ativos na EVO sem cadastro no CRM
  - Alunos no CRM sem correspondência na EVO
  - Mesmo nome com telefone diferente
- Nada no CRM é alterado sozinho: a tela só mostra as divergências. Correções continuam manuais.
- Os cards de Renovações e Faltantes passam a ter telefone quando o aluno for encontrado na EVO pelo cruzamento.

## Etapas
1. Conectar a EVO com a chave de cada unidade num cartão seguro (a chave nunca passa pelo chat). Cada unidade tem a sua chave na EVO.
2. Testar a leitura de alunos de Setúbal primeiro, só leitura.
3. Guardar uma cópia da lista da EVO por unidade e rodar o cruzamento.
4. Mostrar a aba de conferência e validar com a gestão.
5. Depois de aprovado, ligar a atualização diária (madrugada, horário de Recife) para Boa Viagem e Madalena.

## Regras
- Cruzamento pelo telefone normalizado (DDD + 9º dígito), sempre dentro da mesma unidade.
- Nome só aparece como sugestão de divergência, nunca une cadastros sozinho.
- Nenhuma mensagem é enviada a alunos ou grupos por essa rotina.
- Não altera matrículas, vencimentos, FU nem comissões.

## Detalhes técnicos
- Conector personalizado para a API de integração da EVO (W12), autenticação básica (usuário = DNS da unidade, senha = chave secreta), verificação com uma leitura simples de membros; um conector por unidade se as chaves forem separadas.
- Função de servidor `evo-alunos-sync` (cron diário, verificação de segredo do cron), paginando a lista de membros ativos.
- Tabela `evo_alunos_espelho` (unidade_id, evo_id, nome, telefone_normalizado, status, atualizado_em), chave única unidade+evo_id, RLS por unidade, escrita só pelo servidor.
- View/RPC de conferência que compara com matrículas ativas do CRM, restrita a gestão/admin.
- Endereço do conector do ChatGPT informado não é usado pelo CRM: ele só serve para assistentes, não para o sistema rodar sozinho.

## Pendências
- Confirmar se a EVO entregou DNS + chave secreta por unidade (padrão) ou uma chave geral.
