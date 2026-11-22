# FU Comercial — confirmação por unidade — 22/11/2026

## Resultado

- **Permissões corrigidas: SIM**, correção implantada exclusivamente no caminho Telegram comercial.
- **FU Comercial Boa Viagem ativo: NÃO.** Não há colaborador comercial com identidade CRM e vínculo ativo inequívoco comprovados na leitura.
- **FU Comercial Madalena ativo: NÃO.** Existe uma colaboradora de recepção ativa, com papel de recepção, vínculo de unidade e a mesma identidade Telegram em ambos os cadastros. A autorização completa e a confirmação de uma mensagem original ainda não foram homologadas em execução real; os testes isolados não foram apresentados como confirmação legítima.
- **Próxima execução do agendamento existente:** segunda-feira, **23/11/2026, 09h Recife**; nova execução às **10h30 Recife**. Como os avisos continuam desligados, não há entrega nova autorizada nessas execuções.

## Correção mínima implantada

A confirmação comercial agora utiliza uma sobrecarga de oito argumentos da função existente, restrita ao serviço do webhook e às duas unidades. A assinatura antiga de cinco argumentos, usada pelo CRM e por Setúbal, não foi alterada.

A sobrecarga revalida no servidor:

1. Identidade Telegram única e conectada, correspondente à conta que confirma.
2. Conta existente e não suspensa; papel persistido comercial ou recepção; vínculo à unidade.
3. Um único funcionário ativo com cargo de recepção ou setor comercial. O vínculo é pelo usuário CRM explícito ou, quando ausente, pela mesma identidade Telegram conectada nos dois cadastros. Nenhum nome ou telefone foi usado para ligar pessoas.
4. Restrições vigentes do termo/segurança e unidade não bloqueada.
5. Um único grupo COMERCIAL conectado daquela unidade e a mensagem original persistida no log.
6. Identidade de FU, aluno, unidade e etapa D+1/D+7/D+15; aluno ainda elegível.
7. Confirmação transacional e histórico com usuário/data/hora; repetição conserva o horário e não cria outro histórico.

Não foram concedidos papéis administrativos, nem modificados usuários, vínculos ou tarefas. O caminho não autoriza outras categorias ou Setúbal. Administradores sem vínculo de colaborador comercial não são usados como substitutos para comprovar a prontidão da equipe.

O controle de avisos pode selecionar unidades aprovadas separadamente da supressão Z-API, impedindo que uma futura liberação de Madalena ative Boa Viagem por consequência. Nenhuma configuração foi modificada nesta etapa.

## Evidências e limites

- Treze cenários novos de autorização/persistência em banco local descartável, 29 asserções, aprovados: recepção com identidade Telegram estável, comercial com usuário explícito, ausência de vínculo, funcionário inativo, perfil não autorizado, outra unidade, Setúbal, outra etapa/categoria, identidade/grupo/mensagem incorretos, suspensão/PI, ambiguidade, duplicidade e acesso direto proibido.
- Cenário novo de aprovação por unidade passou sem envio de mensagens.
- Cenário novo do botão verifica os oito argumentos de identidade e não intercepta outras categorias, com transporte fictício.
- Checagem das três funções consumidoras aprovada; implantação aceita do webhook único, sender e digest comerciais. As demais réguas não foram modificadas.
- Permissões da função implantada relidas: execução negada para acesso anônimo/cliente autenticado e permitida apenas ao serviço.
- Leitura real: um grupo COMERCIAL conectado em cada unidade; zero mensagens individuais comerciais originais registradas; avisos false e corte 23/11 preservados.
- Consulta de situação do termo pelo canal de leitura foi recusada por ser função exclusiva de serviço. Não se ampliou acesso para contornar essa recusa. A situação de segurança é revalidada pelo próprio webhook no uso legítimo.

**Não houve confirmação real, mensagem de teste, contato com aluno, alteração de histórico ou publicação da interface.** Os testes locais provam a correção da regra, mas não substituem a condição de funcionamento com permissões reais exigida para ativação.

## Impedimentos restantes

- Boa Viagem: completar o vínculo explícito da equipe comercial entre conta CRM e funcionário/Telegram, com identidade conferida pelo administrador; não inferir por nomes ou números de telefone.
- Madalena: concluir a verificação autorizada da situação de segurança da colaboradora e da confirmação original no serviço, sem criar mensagem fictícia nem ativar para testar. Nenhuma rotina adicional foi criada para esse diagnóstico.
- Ativação futura: manter a supressão Z-API nas duas unidades, aprovar apenas a unidade homologada e revisar o corte para a data efetiva, evitando retroativos caso a liberação ocorra após 23/11.

Nada será ativado automaticamente após o encerramento desta entrega.
## Atualização — autorização pelo perfil do CRM (22/11/2026, 18h45 Recife)

- A exigência de cadastro separado de funcionário foi retirada da confirmação pelo Telegram. Agora vale o que já existe no CRM: papel Comercial ou Recepção, vínculo à unidade, conta não suspensa, termo/segurança em dia e o Telegram conectado à própria conta.
- Cadastro de funcionário explícito inativo na unidade continua recusando. Nome registrado: cadastro de funcionário quando único; senão, nome da conta CRM.
- Mantidos: só serviço executa, só BV/Madalena, só D+1/D+7/D+15, grupo COMERCIAL e mensagem original, sem duplicidade, auditoria com usuário/data/hora. Administradores, gerentes e coordenadores não confirmam por este caminho.
- Teste em banco em memória (`fuComercialPermissoesBanco_test.ts`): 4 cenários com 15 recusas; 25 testes do FU Comercial aprovados. Nenhuma mensagem real.
- Situação real lida: BV tem 1 recepção apta agora (termo aceito, Telegram conectado) e 1 isenta apta; 1 recepção sem Telegram. Madalena tem 2 recepções com Telegram, ambas com termo pendente — ficam bloqueadas até aceitar.
- Avisos continuam desligados (`notificacoes_ativas=false`); bloqueio Z-API BV/Madalena e Setúbal inalterados.
