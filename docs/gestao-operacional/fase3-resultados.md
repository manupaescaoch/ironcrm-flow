# Gestão Operacional — Fase 3: resultados, pendências e bloqueios

21/11/2026. **Parcial, não apta para publicação.** Produção, dados, páginas originais, permissões, integrações e automações preservados.

## Resultados

- Reproduzidas duas falhas locais antes da correção: conclusão não criava próxima ocorrência e histórico da sucessora continha snapshot da anterior. Os dois testes falharam inicialmente e passaram após a correção.
- Modal, botão Concluir, seletor de status e Kanban original reaproveitado usam o mesmo comando local. Conclusão e criação da próxima tarefa fazem parte da mesma transação PostgreSQL em memória. Não chama hooks de escrita/notificação de produção.
- Confirmação exibe título/data e mantém um alvo próprio, independente de seleção posterior. Cancelar não dá baixa. Unicidade por predecessor e transação impedem duplicação em concorrência e reabertura/reconclusão. Fim de recorrência conclui sem criar data além do limite. Arquivadas não concluem até restauradas.
- Cada sucessora tem identidade própria, histórico inicial sem snapshot anterior e evidências vazias. Modelo de checklist é preservado com confirmações reiniciadas. Checklist completo e evidência continuam independentes da baixa global.
- Detalhe da consulta isolada separa comentários/anexos explicitamente vinculados às execuções daquela atividade/unidade/data. Registros de outras execuções não entram; histórico do modelo e itens sem execução permanecem em “Contexto geral da atividade”, sem atribuição presumida por timestamp. Usa campos existentes, sem migração.
- Proteção contra retorno atrasado na abertura de históricos locais por ocorrência; mudança de unidade limpa detalhes/formulários. Banco segue descartável, sem sincronização ou dados reais.
- **67 testes aprovados**, zero falhas, 150 asserções em sete arquivos; build automático mais recente OK.
- Navegador com sessão legítima admin: modal cancelar/confirmar, criação de próxima, evidência separada, arrastar cartão específico do Kanban com identidade verificada, reabrir/reconcluir sem duplicar; criar/checklist/concluir nas três origens (tarefa, atividade, rotina). Tablet/celular com modal, Escape e sem overflow; capturas inspecionadas.
- A primeira tentativa de drag automatizado iniciou outro cartão devido ao deslocamento para o centro de uma coluna muito alta. Instrumentação confirmou o cartão realmente arrastado; repetição com destino visível da coluna iniciou o cartão solicitado, exibiu sua identidade e passou. A rodada inicial não foi usada como prova de paridade.
- Barreira no navegador contra escritas REST/storage e funções de envio/automação: nenhuma chamada proibida tentada, zero erros JavaScript. Recarga descarta banco; unidade fictícia diferente não mostra dados anteriores.

## Paridade: o que está e não está homologado

| Grupo | Resultado / pendência |
| --- | --- |
| Modal versus Kanban | Paridade local de conclusão/recorrência homologada; produção original não modificada |
| Status e reabertura | Quatro situações locais; confirmação de conclusão; reabertura sem duplicar sucessora |
| Recorrências de tarefa | Diária, quinzenal, mensal e semanal por dias, limite e final de mês nos testes; sem agenda externa |
| Checklist/evidência/histórico | Separação local por identidade homologada; arquivos/fotos reais e reordenação/exclusão de checklist pendentes |
| Evidências de atividades na consulta | Separação por execução implementada e predicado testado; transporte/detalhe preenchido com múltiplas execuções não homologado no navegador nesta rodada |
| Cadastro/edição/reatribuição/arquivar/restaurar | Regressões locais aprovadas; não equivalem ao schema/serviços hospedados originais |
| Cronograma/rotinas | Comandos genéricos fictícios exercitados; criação de séries/execuções reais, iniciar/cancelar com motivo, lote e substituição de checklist pendentes |
| FU técnico/gerencial | Formulários específicos e confirmações de envio preservados, não substituídos nem homologados pelo laboratório |
| Relatórios/equipe/formulários | Consulta anterior preservada; fórmulas, equipe, construtor e respostas continuam nas páginas originais |
| Notificações/integrações | Não executadas; ausência de chamadas comprovada, entrega e credenciais reais não homologadas |

Não se afirma paridade funcional integral: ampliar o laboratório com modelos genéricos não comprovaria contratos reais dos grupos ausentes. Nenhuma funcionalidade original foi removida.

## Bloqueios

1. Não há ambiente hospedado independente com esquema, políticas, funções, storage e agendas comprovadamente isolados. PGlite em memória não reproduz autorização hospedada; nenhuma migração/RLS/conta/credencial alterada.
2. Sessão disponível é admin. Perfis operacionais legítimos não disponíveis; não criada conta, elevada permissão ou simulada autenticação como evidência.
3. Adaptadores de fornecedor sem efeitos, destinatários e contratos de integração de teste ainda não homologados. Não executar notificações reais para suprir essa lacuna.
4. Mapeamentos oficiais de formulários/pendências e equipe em Aflitos/Santa Cruz permanecem não comprovados; unidades fictícias não criam mapeamento.
5. Transferência do comando atômico local para produção exige proposta/contrato e autorização separados. O risco do modal/Kanban e de recorrência client-side originais permanece, porque seu código foi preservado.
6. Campos completos, operações em lote, execução/cancelamento por ocorrência, anexos reais, formulários FU, equipe e paridade dos demais grupos precisam de homologação específica antes de substituir páginas.

**Nenhuma publicação ou ativação.** Consulta aprovada e páginas originais preservadas. Acompanhamento de Alunos não foi alterado nesta fase; seus contratos OS continuam pendentes, fora desta solicitação.