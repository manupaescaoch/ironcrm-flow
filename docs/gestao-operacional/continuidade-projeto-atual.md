# Continuidade no projeto atual

21/11/2026. Orientação vigente: manter EVO CRM 2.0 neste projeto, sem Remix, novos ambientes, expansão do laboratório ou publicação sem aprovação.

## Resultado

- CRM 2.0 já incorporado como única identidade; nenhuma reversão ou substituição de páginas realizada nesta etapa.
- Correções seguras já concluídas permanecem: alternância visual removida, logo oficial, densidade/responsividade e acessibilidade amostrada. A conclusão/recorrência atômica, arquivos, formulários específicos e lote permanecem restritos ao laboratório existente; não foram transferidos aos comandos de produção.
- Atualizado o roadmap para retirar a criação de Remix como próximo passo e resolver registros obsoletos de aprovação visual/logo pendentes. O estudo anterior de isolamento foi preservado como histórico, com a proposta expressamente retirada.
- Nenhum novo teste executado, chamada remota feita ou ambiente criado neste atendimento. Os 247 testes ativos e a compilação OK relatados em `docs/crm2-identidade-oficial.md` são resultados da incorporação anterior, não desta etapa.
- Apenas documentação alterada; banco, integrações, permissões, automações, credenciais, dados e funcionalidades preservados. Nenhuma correção funcional nova foi presumida a partir das lacunas de homologação.

## Pendências específicas, sem bloqueio global

| Pendência | Limite indispensável para validação real |
|---|---|
| Comandos originais: criar, editar, concluir, recorrer, reatribuir, arquivar e lote | Ambiente com gravações comprovadamente separadas da produção; validação local não comprova transporte/persistência hospedados |
| Permissões por perfil e recusas entre unidades | Sessões legítimas autorizadas e ambiente isolado; não usar autenticação simulada como prova |
| Upload, download, exclusão e expiração de arquivos privados | Storage e autenticação isolados; não usar arquivos pessoais ou buckets de produção |
| Formulários dinâmicos, equipe, múltiplas execuções e vínculos FU | Contratos originais completos e teste seguro sem alterar registros reais ou confirmar contatos |
| Integrações e notificações | Destinos/credenciais exclusivamente de teste e isolamento das funções/automações; não enviar ao bot/grupos reais |
| Aflitos e Santa Cruz | Mapeamentos oficiais comprovados; não inventar vínculos |
| Modais/estados e acessibilidade não amostrados | Revisão de apresentação com transporte remoto bloqueado, sem pagamentos, importações, envios ou confirmações reais |

## Próximos passos indispensáveis

1. Prosseguir neste projeto apenas com correções de apresentação ou falhas reproduzidas por verificações locais sem rede e sem efeitos externos, preservando funcionalidades; esta etapa não amplia o laboratório.
2. Manter as validações hospedadas acima suspensas. Ausência de ambiente independente é bloqueio dessas validações, não do desenvolvimento inteiro; não solicitar nem criar Remix como condição para continuar.
3. Qualquer retomada de homologação real exige revisão explícita de escopo, isolamento comprovado e sessões autorizadas; publicação continua sujeita à aprovação separada.