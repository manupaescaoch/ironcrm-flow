# Cards FU — Operação Comercial — 22/11/2026

- Ordem: FU Comercial, FU Matriculados, FU Coordenador, FU Gerente; quatro cards na primeira linha em computador e duas colunas no celular.
- Renomeado o título comercial; contadores e ações dos fluxos Comercial/Matriculados/Gerente preservados. Todos os cards mostram “aguardando contato”.
- Coordenador lê tarefas técnicas M+7/M+21 existentes, da unidade selecionada, pendentes/em andamento, não arquivadas/concluídas e sem confirmação de contato. Inclui prazos futuros já registrados, sem geração, recalcular datas ou duplicar tarefas.
- Card abre a lista real com etapa, responsável persistido, prazo e acesso ao histórico. Responsável genérico existente permanece genérico, sem inventar coordenador.
- Leitura autenticada preserva RLS existente. Chave de consulta inclui usuário/unidade; pedidos antigos cancelam na troca, sem usar resultados de outra unidade. Erro exibe indisponibilidade, não zero.

## Validação focada

- Cinco testes novos aprovados: unidade, etapas/status, confirmação de contato, arquivadas/concluídas e duplicação.
- Sessão autenticada disponível: lista e card coincidem com contagem agregada real em Setúbal 68, Boa Viagem 8 e Madalena 20.
- Cliques dos quatro cards exercitados; visual validado em 1718×580 e 390×844, sem transbordamento horizontal ou erros JS.
- Troca de unidade pelo menu atualmente retorna ao Dashboard; verificação retornou pela entrada Operação Comercial. Comportamento anterior preservado, não alterado nesta solicitação.
- Sem envios, confirmações, criação/alteração de tarefas, mudanças de permissões ou funções de servidor. Interface não publicada.
- Não verificada nova sessão de usuário limitado; os testes de navegação usaram a sessão administrativa disponível, sem elevar permissões ou impersonar usuário.