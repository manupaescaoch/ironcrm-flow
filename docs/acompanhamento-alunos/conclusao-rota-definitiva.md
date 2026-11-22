# Acompanhamento — conclusão na prévia

## Conexão
- API Key cadastrada; método servidor implantado anteriormente. A nova chave não foi validada contra o OS nesta etapa.
- Sessão disponível ao agente não contém `session_id`. Não foi executada a consulta real autorizada, nem criada uma sessão substituta.
- O usuário deve abrir `/acompanhamento-alunos` na prévia com seu login real e selecionar Setúbal. Renovações é a primeira aba e executa a leitura existente.

## Página
- A página existente é reutilizada, sem nova página ou endpoint; cinco seletores, filtros e paginação preservados.
- `/design-system-teste/acompanhamento-alunos` redireciona para `/acompanhamento-alunos`, sem depender do modo DEV. O 404 era a condição DEV da rota em artefatos hospedados.
- Menu e proteção reutilizam o acesso ao CRM. Trocar unidade conserva a página, com desmontagem por usuário/unidade já existente.
- Sem publicação, o domínio publicado não recebe esta correção; o teste deve ocorrer na prévia do projeto atual.

## Três unidades
- Os pares oficiais CRM/OS de Setúbal, Boa Viagem e Madalena já existem no catálogo servidor; nenhuma associação por nome ou nova permissão é necessária.
- O fluxo API Key permanece restrito a Setúbal no servidor; Boa Viagem e Madalena não foram ativadas nem consultadas.
- Setúbal: falta a confirmação de resposta válida da consulta real com a chave nova, via sessão válida do usuário.
- Boa Viagem e Madalena: falta autorização explícita e liberação da mesma chave/cinco seletores no EVO OS; depois, autorização para ampliar o piloto CRM e implantar apenas a alteração de escopo. Permissões e termo PI continuam obrigatórios por consulta.
- Nenhuma chave, flag, função, banco, permissão ou automação alterada nesta etapa. ES256 preservado.