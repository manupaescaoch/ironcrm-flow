# CRM 2.0 — identidade oficial

21/11/2026. Incorporado à versão principal, **sem publicação externa**.

## Resultado
- Identidade anteriormente aprovada aplicada globalmente, incluindo portais, páginas públicas, login e EVO OPS; fontes Inter locais, tokens oficiais, raio zero, densidade e largura desktop de 90% preservados.
- Removidos contexto de alternância, preferência de sessão, funções de escolha, testes obsoletos de alternância e barra de teste. Parâmetros antigos não influenciam mais o visual; links internos não os incluem. Outros parâmetros e destinos não foram reescritos.
- Removidos tokens do tema antigo e dark mode duplicado. Avisos usam o mesmo visual claro oficial. Menu desktop e celular voltam ao topo, sem reservar altura para a barra removida.
- Rotas experimentais de funcionalidades continuam com seus controles de acesso/DEV; oficializar a aparência não libera funcionalidades em homologação.
- Banco, APIs, integrações, permissões, cálculos e automações não modificados. Não adicionada dependência nem alterados serviços.

## Testes
- Compilação automática: **build OK**; não executada compilação manual porque a plataforma já a executa.
- **247 testes ativos aprovados**, zero falhas, 522 asserções em 33 arquivos; executados por caminhos explícitos em src.
- Uma execução inicial com filtros amplos também encontrou testes do pacote histórico preservado em docs: 22 falhas e dois erros por dependências/fixtures antigas ausentes. Não são testes ativos; não foram alterados nem usados como prova de regressão aprovada. Repetição delimitada aos arquivos ativos passou.
- Navegador: 26 páginas autenticadas, 1280×1800 / 768×1024 / 390×844, sem overflow horizontal ou cards com raio incorreto. Axe sem violações nas regiões de conteúdo amostradas. Não equivale a certificação de todas as interações e estados.
- Zero erros JavaScript e zero escritas de dados nos roteiros. Funções de envio/automação bloqueadas no navegador; algumas páginas administrativas/integradas exercitaram o estado de erro recuperável devido a essa barreira, não entrega real.
- Login, recuperação, redefinição e cancelamento revisados em sessão desconectada; Inter e tokens oficiais presentes. O primeiro roteiro abriu /login autenticado e foi redirecionado ao Dashboard; a revisão efetiva do login foi realizada em novo contexto desconectado.
- Ausência de botões de retorno e identidade invariável sem parâmetro, com visual=original e com visual=crm2.
- Três leituras rápidas de imagens móveis inicialmente detectaram imagens ainda carregando; repetição após decode nas mesmas páginas confirmou zero imagens quebradas.
- Menu móvel abre do topo; login, Dashboard, Kanban móvel e administração tablet inspecionados por captura. Ajustes de foco, alvos móveis, contraste e redução de movimento preservados.

## Restauração
Ponto anterior preservado no histórico: `7f15b785d9ddea2008455bff3abaaa937d935b62`. Reverter somente os arquivos de apresentação desta incorporação a esse commit e registrar novo commit, sem tocar banco ou serviços. Não restaurar indiscriminadamente arquivos de alterações futuras. Nenhum reset de branch, substituição de dados ou publicação realizado.