# Callback OAuth — pacote mínimo candidato, ainda não liberado

## Resultado
Candidato de dois arquivos preparado fora do checkout, sem substituir o projeto ou publicar. O patch existente foi reutilizado; corrigido somente seu marcador de arquivo sem quebra final. Aplicação e dry-run agora terminam sem rejeições/avisos. O componente preserva exatamente os bytes e validações atuais.

**Não está comprovada a correspondência entre o código-fonte de referência e a implantação atualmente servida.** Portanto este candidato não é um pacote publicável homologado e não se solicita aprovação de publicação nesta etapa.

## Identificação da versão publicada
Os arquivos realmente servidos pelo domínio foram identificados e lidos com SHA-256 (abaixo). Isso identifica os artefatos publicados exatos observados, mas não comprova o commit que os gerou. Cabeçalhos da hospedagem não fornecem esse vínculo; a tentativa de obter source map não retornou um mapa utilizável. A referência local origin/_agent-publish continua sendo somente referência, não prova da fonte publicada.

Não foram realizadas compilações manuais do projeto ou alterações no frontend para tentar forçar correspondência. A confirmação indispensável é obter uma associação verificável da publicação à revisão-fonte, ou fonte/exportação daquela publicação com evidência de correspondência. Nenhum novo ambiente foi criado.

## Inventário do candidato (não do checkout inteiro)
1. `src/App.tsx`: somente um import de EvoOsOAuthCallback e uma declaração da rota `/oauth/evo-os/callback`, fora dos gates e antes da curinga. Duas linhas adicionadas, nenhuma removida, contra a referência local.
2. `src/pages/EvoOsOAuthCallback.tsx`: arquivo novo, 48 linhas, idêntico byte a byte ao componente atual.

ZIP temporário inspecionado: exclusivamente esses dois caminhos; nenhum arquivo oculto, credencial, dependência, metadado Git, migração, função ou outro arquivo. Não foi entregue como instalação ou incorporado ao estado publicável porque a base ainda não foi comprovada. Um App.tsx completo da referência local **não deve substituir** o App.tsx publicado sem essa prova; os dois trechos são o delta pretendido.

Publicação real regeneraria os arquivos JS e possivelmente nomes/referências de artefatos HTML; nomes finais não são conhecidos sem uma compilação do pacote completo sobre a base exata. O inventário acima é de fontes alteradas, não uma lista inventada dos arquivos finais da hospedagem.

## Validação restrita executada
O harness monta o componente candidato e usa a declaração de rota extraída do App.tsx candidato, React Router e Button existente. A consulta de sessão foi substituída por resposta nula; todo transporte foi desabilitado. Playwright interceptou integralmente o domínio oficial, respondendo com conteúdo local: **não foi modificado o site real**, e nenhuma navegação de teste chegou à produção. Não foram injetadas sessões reais.

- Acesso direto e recarga: “Autorização indisponível”, sem 404.
- State/code sintéticos com sessão ausente: “Sessão expirada”, zero invocações.
- State duplicado, code duplicado, error duplicado e code+error: “Retorno inválido”, sem sequer consultar sessão.
- Sem state ou sem code/error: indisponível, sem consultar sessão.
- Caminho inexistente: 404 preservado.
- Query removida nos oito cenários do callback.
- Nove cenários aprovados, mais recarga; zero erros JavaScript, zero chamadas externas e zero invocações.

**Limite:** valida o componente/roteamento restrito, não o App completo da publicação, hospedagem, autenticação real, permissões ou integração OAuth. CSS do site não foi incluído no harness; screenshots comprovam estados, não paridade visual. Os 26 testes anteriores não foram repetidos. A validação integral do pacote sobre a versão publicada está bloqueada pela base não comprovada.

## Impactos e proteções
A rota pública passa a exibir status em vez de 404; sem sessão não concede acesso nem envia código. Com sessão e retorno válido, o componente existente pode chamar acompanhamento-oauth; este fluxo positivo não foi executado. State/PKCE/emissor/sessão/unidade/cifra seguem verificados no servidor, sem flexibilização. Não há novas dependências ou estilos.

Nada no banco, funções hospedadas, credenciais, integrações, permissões, automações, cadastro de cliente, concessões ou E0 foi alterado. O botão de publicação continua capturando o projeto atual inteiro, não este ZIP/patch isolado.

## Bloqueio e próximo passo indispensável
Comprovar a revisão-fonte da implantação observada. Só então confirmar novamente o patch e homologar o pacote completo com base exata, excluindo todas as outras pendências, antes de solicitar aprovação. Não publicar o checkout atual para contornar esse bloqueio.

## Manifesto de integridade
Hashes identificam conteúdo de artefatos e arquivos, não credenciais; a revisão de referência não é confirmação da fonte publicada.

```json
{
  "source_commit_verified": false,
  "reference_commit": "199c53be2fd422aca4883761c6b84ffb022370e4",
  "artifacts": [
    {
      "path": "/assets/index-D376E4wQ.js",
      "sha256": "51fe31654f59ea23b086cfe6a30b86284ed74c7a590e646985281b27354f1ef3",
      "bytes": 4556871
    },
    {
      "path": "/assets/index-BgzK5R27.css",
      "sha256": "014705d7d3f4fb58561b24f3f434e862bc19630adf7096938b34f296d9de1c4c",
      "bytes": 133432
    }
  ],
  "candidate_files": [
    {
      "path": "src/App.tsx",
      "sha256": "a9f8e9b8911ecb16d4c59fb9e02e4bfcc25e93b95acc7114dbe9592454b10b74"
    },
    {
      "path": "src/pages/EvoOsOAuthCallback.tsx",
      "sha256": "b4cd030001300276c54eb79f00895caff6e93f9d3307e3c162f74ad1948f8c90"
    }
  ]
}
```
