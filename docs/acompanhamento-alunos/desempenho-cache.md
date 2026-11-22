# Gestão de Alunos — otimização de leitura

22/11/2026. Somente apresentação e coordenação de leituras; API Key, servidor, permissões e contratos preservados. Sem publicação, implantação de função ou consulta real automática.

## Diagnóstico comprovado

- A página já carregava abas na primeira visita, não as cinco simultaneamente. Porém uma aba anteriormente aberta continuava consultando após ficar oculta, inclusive páginas do mapa.
- Não havia cache fora da montagem: trocar unidade e retornar repetia chamadas; pedidos iguais não eram compartilhados.
- O mapa aguardava até três páginas para exibir qualquer dado e encerrava no limite fixo, mesmo havendo cursor adicional.
- Logs existentes mostram HTTP 200 em consultas recentes, mas não duração. Não comprovam se o maior tempo da primeira consulta está no EVO OS, no transporte ou na validação CRM. Não foi alterado servidor por hipótese.

## Alterações

- Apenas a aba ativa inicia/continua consultas. Troca aborta a solicitação do consumidor e descarta resultados antigos; não é possível garantir que um pedido já recebido pelo servidor deixe de executar.
- Cache de resultados disponíveis/parciais por 60 segundos, limitado a 40 entradas, apenas em memória; chave inclui usuário, unidade, aba, filtros e cursor. Sem atualização automática ao fundo. Saída de sessão limpa cache; mudança de usuário aborta pendências e limpa dados anteriores.
- Pedidos idênticos compartilham uma chamada; cancelar o último consumidor aborta o transporte. Erros/recusas não são guardados. Atualizar força consulta.
- Mapa segue cursores sequenciais com proteção contra repetição e cadeia inválida, publica primeira página imediatamente e completa progressivamente; deduplica dia/hora sem somar os totais do período. Se interrompido/incompleto, permanece parcial; perda de autorização remove os resultados.

## Validação nova

- 5 testes, 23 asserções: expiração, isolamento, atualização forçada, compartilhamento, cancelamento, falhas sem cache, quatro páginas do mapa e cancelamento entre páginas.
- Navegador com sessão legítima injetada e transporte fictício: apenas aba ativa, troca rápida sem bloquear navegação, retorno sem nova consulta, troca de unidade sem registros anteriores. Zero erros JavaScript; compilação automática OK.
- Atraso controlado de 800ms: primeira exibição 1,618s, retorno com cache 0,074s. São cenários distintos **após a mudança**, não um antes/depois real ou medição EVO OS. Testes anteriores não repetidos.

## Impedimento

Sessão injetada não contém session_id requerido pelo CRM. Sem contorno de autenticação e sem nova consulta real, tempo antes/depois conectado não mensurável neste atendimento. Falta medição pela sessão válida do usuário.