# Fase 3 — testes, pendências e bloqueios

21/11/2026. **Parcial; sem publicação.** Somente o laboratório local foi ampliado. Consulta aprovada, páginas originais, rotas, dados hospedados, permissões e automações não foram alterados.

## Testes realizados

- **61 testes aprovados, zero falhas, 152 asserções, seis arquivos**, incluindo dez novos testes de paridade complementar e regressões de recorrência, ocorrência e validadores FU.
- Arquivos: bytes separados dos metadados/histórico no banco descartável; leitura exige ocorrência e unidade exatas. PDF fictício anexado e baixado pela tela com conteúdo binário idêntico. Testados rejeição acima de 15MB, tipo não aceito, unidade/ocorrência estrangeiras e sucessora sem herdar arquivos.
- Formulários: técnico M+7/M+21 e gerencial M+15/M+30 usam os tipos e validadores puros existentes. Registro obrigatório incompleto rejeitado; formulário não conclui tarefa nem registra envio. Tipo/etapa já vinculados não podem ser trocados. Conclusão por modal/Kanban/lote rejeita formulário ainda pendente. Sucessora não herda respostas.
- Navegador: preencher/salvar técnico e gerencial, rejeição técnica incompleta, concluir explicitamente, abrir sucessora e verificar ausência de arquivo/resposta anteriores. Sem aluno real, telefone, confirmação de contato ou adaptador de produção.
- Corrigida falha reproduzida na troca Técnico → Gerencial: seletor antigo emitia etapa incompatível. Remontagem por tipo e validação das opções resolveram; mesma reprodução passou na rodada final.
- Lote: concluir, reatribuir, arquivar/restaurar e cancelar atividade com motivo. Uma transação local cobre todos os alvos e sucessoras; erro em unidade/registro/formulário reverte integralmente. IDs repetidos e reconclusão não duplicam recorrências; cada alvo tem seu histórico.
- Navegador: seleção de duas ocorrências por nome e data, revisão, cancelar sem baixa e confirmar criando duas sucessoras. A instrumentação inicial por posição era instável porque a lista ordena por identidade aleatória; substituída por seleção nominal. Rodada final passou.
- Regressão pelo navegador: modal cancelar/confirmar, arrastar cartão identificado no Kanban original reaproveitado, reabrir/reconcluir sem duplicar, checklist/conclusão nas três origens, troca de unidade limpando detalhes, recarga descartando registros.
- Desktop 1280×1800, tablet 768×1024 e celular 390×844: controles novos e modais amostrados, Escape e ausência de overflow horizontal; capturas estáveis inspecionadas. Isso não equivale à revisão integral de todas as páginas.
- Sessão legítima admin restaurada somente na origem local. Barreira de rede nos testes: zero escritas remotas e zero chamadas de envio/automação tentadas; zero erros JavaScript. Compilação automática OK.

## Pendências

- Formulários FU: paridade local de campos/validação, **não** paridade integral dos componentes originais. Histórico real do aluno, elegibilidade, estado terminal, vínculo matrícula/lead/unidade, envio confirmado e autorização hospedada continuam não homologados.
- Formulários dinâmicos/encerramentos: construtor, tipos de campo, respostas, vinculação por cargo/equipe e fotos de respostas não implementados no laboratório; abrir o construtor original chamaria serviços reais, portanto foi preservado sem executá-lo.
- Arquivos: fotos não exercitadas no navegador nesta rodada; transporte/storage hospedado, visualização privada, expiração, exclusão e falhas de upload não homologados. Laboratório aceita PNG/JPEG/WebP/PDF; não representa automaticamente todos os tipos admitidos no original.
- Cronograma/rotinas: lote local não certifica edição completa do modelo original (horário, setor, prioridade, formulário, séries/execuções); cancelamento com motivo testado no comando local, não no serviço hospedado.
- Checklist: reordenação, exclusão/substituição; equipe; relatórios; detalhe da consulta preenchido com múltiplas execuções e paridade integral permanecem pendentes.

## Bloqueios

1. **Nenhum ambiente hospedado independente comprovadamente isolado está disponível nesta etapa.** A prévia compartilha os dados hospedados de produção; uma preferência visual ou banco em memória não prova isolamento do serviço, storage, filas ou agendas. Nenhum comando real foi executado.
2. **Não há sessões operacionais autorizadas disponíveis em um ambiente hospedado isolado.** Admin e validação local não comprovam permissões reais dos demais perfis. Não foram criadas contas, simulados papéis ou alteradas políticas.
3. **Integrações de teste sem efeitos e destinatários de homologação não estão comprovados.** Telegram/WhatsApp e automações reais não foram acionados para suprir a lacuna.
4. **Mapeamentos oficiais de formulários/equipe em Aflitos e Santa Cruz continuam não comprovados.** Unidades fictícias não são evidência de cobertura real.

**Não apto para substituir as páginas originais ou publicar.** Necessários ambiente hospedado isolado, sessões autorizadas e contratos de teste antes da homologação real.