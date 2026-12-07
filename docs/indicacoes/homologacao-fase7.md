# Clube de Indicações — Fase 7, preparação operacional

## Entrega e limites

Confirmados no código e no preview: rota `/indicacoes`, cadastro da recepção e Central de benefícios das fases anteriores. A preparação foi acrescentada à mesma página, exclusivamente Setúbal. Nenhuma migração foi aplicada, nenhuma função foi implantada, nenhum registro real foi confirmado e nenhuma evidência financeira foi persistida no banco compartilhado.

A prévia utiliza somente memória temporária da tela, descartada na troca de unidade/saída. O formulário aparece apenas para gerente/admin com papel carregado pelo fluxo existente. Sem indicação confirmada, os campos ficam indisponíveis. A recepção vê a orientação operacional, sem formulário financeiro. O histórico financeiro detalhado não é consultado pelo novo painel.

## Conferência manual

- Identidade vinculada ao código ABC do indicado selecionado; código ABC do contrato e referência oficial obrigatórios.
- Cada competência exige valor devido/pago em centavos, referência e declaração explícita da fonte oficial sobre integralidade e ausência de estorno. Pagamento positivo isolado, parcela, antecipação ou liquidação não são prova.
- Cobertura incompleta, competências inválidas/futuras/repetidas, ausência de evidência ou valores divergentes deixam a conclusão inconclusiva.
- Uma competência integral mantém segundo pagamento pendente; duas distintas permitem apenas evidência manual validada. Isso nunca concede elegibilidade comercial final, percentual ou desconto.
- Confirmação pendente, segundo pagamento pendente, conferência financeira pendente e evidência manual validada estão definidos. Evidência automática validada é reservada ao futuro; benefício simulado continua separado da evidência e não é produzido por esta conferência.
- As referências são texto, não links externos. A prévia não comprova autenticidade documental: a gerência deverá conferir a fonte oficial antes de eventual registro autorizado.

## Persistência candidata — não aplicada

`candidatos/fase7-financeiro-manual.sql` reutiliza `indicacoes_registro_historico`, sem nova tabela ou banco. Somente banco descartável recebeu o candidato nesta fase.

A operação candidata verifica gerente/admin e unidade no servidor, indicação confirmada e não substituída, identidade ABC, contrato e evidências. Guarda responsável autenticado e horário do banco, preservando revisões anteriores. Bloqueia versão desatualizada e repetição idêntica não duplica. Os gatilhos imutáveis existentes são preservados.

Uma política restritiva candidata impede que as políticas legadas revelem evidências financeiras à recepção. A consulta operacional candidata retorna somente identidade do registro e estado, nunca contrato, valores, referências ou histórico. Não existem chamadas da tela a essas funções enquanto a aplicação ao banco compartilhado não estiver autorizada.

## Integração futura

Caminho informado pela direção: `/gateway/referral-finance` no EVO Connect API. Futuro consumidor direto entre backend CRM e EVO Connect, sem intermediário obrigatório EVO OS. Não foram configuradas credenciais nem conectado consumidor. O modelo da conferência é interno e não declara um formato de resposta externo como já homologado.

## Evidências executadas em 07/12/2026

- 87 testes Bun aprovados, zero falhas, em nove arquivos: 17 da Fase 7 (oito regras e nove persistência/segurança em PGlite descartável) e 70 regressões selecionadas das fases anteriores do Clube.
- A primeira execução encontrou ambiguidade no SQL da consulta de status; corrigida no candidato e toda a seleção passou na repetição.
- Verificação separada do teste anterior `indicacoesFase51Fila.bun.test.ts`: cinco falhas. O teste exige a versão de dez argumentos de `indicacao_registrar`, mas `0101_indicacoes_fila_gerencia.sql` contém apenas o campo aditivo, sem aquela função. Esse arquivo e o teste já existiam e não foram alterados na Fase 7. Não declarar suíte completa verde.
- Verificação automática do projeto: `build OK` após as mudanças. Não foi executado build de produção independente nesta entrega.
- Python Playwright, preview `/indicacoes`, sessão do solicitante: página, Central e novo painel reais, sem indicação confirmada disponível; gravação bloqueada.
- Exercícios do formulário com uma indicação fictícia interceptada exclusivamente na resposta do navegador: dados incompletos, um mês, dois meses, competência duplicada, ausência de elegibilidade final; desktop 1280×1800 e celular 390×844, sem transbordamento horizontal.
- Troca para outra unidade remove painel e voltar a Setúbal limpa a prévia.
- Papel e vínculo da recepção simulados somente no navegador: formulário/detalhes financeiros indisponíveis. Isso não substitui teste com sessão real da recepção; RLS e operação server-side foram exercitadas separadamente no banco descartável.
- Nenhuma chamada às operações de gravação durante os cenários de navegador; zero erros JavaScript capturados. Não foi repetida auditoria geral de outros módulos.

Capturas e script de execução: `/tmp/browser/indicacoes-f7/` (artefatos locais de teste; não são arquivos públicos da aplicação).

## Bloqueios

1. Persistência real e proteção financeira candidata ainda não aplicadas, por proibição explícita de migração/gravação compartilhada. A tela não grava revisões.
2. A pendência anterior da Fase 5.1 impede declarar homologação integral das fases anteriores. A correção futura precisa respeitar a mesma proibição de migração compartilhada.
3. Dados financeiros oficiais, regras comerciais pendentes e contrato de resposta do EVO Connect ainda exigem homologação/autorização. Estados automáticos não podem ser utilizados agora.
4. Não foram testadas concessão real, gravação compartilhada ou sessão real da recepção; nenhuma dessas ações foi autorizada.

Sem descontos, mensagens, alterações contratuais, agendamentos ou publicação.
