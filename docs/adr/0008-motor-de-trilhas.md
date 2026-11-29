# 0008. Motor de trilhas e tipos de fase

- **Status:** Aceito
- **Data:** 29/11/2026

## Contexto

O jogo tinha uma trilha só, a dos códigos de status HTTP, e uma tela pensada para ela: montar um pedido, enviar e conferir a resposta. A avaliação também pede HTML5 (semântica, formulários e multimídia), que não se ensina com requisições: o aluno precisa escolher a tag certa e escrever HTML. Era preciso decidir como acomodar trilhas diferentes sem copiar a tela, a regra de estrelas, o progresso e o fluxo de conquista a cada uma.

## Decisão

- **Um motor só, com os dados de cada trilha à parte.** Cada trilha é um módulo em `js/trilhas/` que exporta `{ id, nome, niveis, fases, boasVindas }`. O `js/trilhas/index.js` junta tudo em `TRILHAS` (a ordem é a das abas) e oferece `trilhaPorId` e `acharFase`. Os ids das fases são únicos entre as trilhas, com um prefixo por trilha, para o progresso guardar as estrelas numa tabela só.
- **Tipos de fase.** O campo `tipo` da fase escolhe o módulo que monta a área de jogo: `pedido` (a requisição de sempre), `escolha` (`js/fases/escolha.js`) e `codigo` (`js/fases/codigo.js`, com as regras sobre a árvore de `js/fases/arvore.js`). Enunciado, ajuda, dicas, "Saiba mais", refazer e conquista são a mesma casca (`renderCasca`, em `js/casca.js`), e o caminho de sucesso é um só (`concluirFase`, em `js/main.js`): estrelas, XP e a regra de replay valem igual para todos os tipos.
- **Progresso por tipo.** O progresso guarda a trilha escolhida e, em `resolvidos`, o que resolveu cada fase num formato por tipo (`{ codigo }`, `{ opcao }` ou os campos do pedido). Cada entrada é validada ao carregar: o tipo real da fase manda, e uma entrada que não serve é descartada sem derrubar o resto.
- **Prévia do HTML do aluno, isolada.** O texto digitado nunca entra no DOM do app. Ele é lido pelo DOMParser (documento inerte) e convertido na árvore simples que as regras consultam. A prévia é um `<iframe sandbox="">` com o sandbox vazio (sem scripts, formulários, popups, downloads nem navegação da página de cima, e com origem opaca), carregado por `srcdoc` com uma Content-Security-Policy no começo do `<head>` que bloqueia script, `fetch` e formulário. Antes disso saem as tags que executam ou embutem outra página, mas essa limpeza é só um reforço: a garantia vem do sandbox e da CSP. O texto conferido tem no máximo 20 000 caracteres.
- **As regras do tipo `codigo` são funções puras** sobre a árvore, com ajudantes (`todos`, `primeiro`, `temAtributo`, `dentroDe`, `porId`), testáveis em Node sem navegador.

## Alternativas consideradas

- **Uma tela por trilha:** descartada. Duplicaria a casca, a ajuda, a regra de estrelas e a conquista, e cada correção teria de ser feita duas vezes.
- **Mostrar a prévia direto na página (`innerHTML`):** descartada. Executaria o que o aluno digitar no mesmo domínio do app e do `localStorage` dele.
- **Conferir o HTML por texto ou expressão regular:** descartada. Quebra com espaços, quebras de linha e ordem dos atributos, e aceita ou recusa código por acidente. Ler a árvore é mais fiel ao que o navegador entende.

## Consequências

- Uma trilha nova é só um módulo de dados mais uma linha em `TRILHAS`; um tipo novo de fase é um módulo em `js/fases/` mais o tratamento em `js/main.js` e `js/progresso.js`.
- O progresso ganha campos novos (`trilha` e `resolvidos` por tipo), com validação por entrada e valor padrão: o progresso antigo continua abrindo.
- A segurança da prévia depende de o iframe manter o `sandbox` vazio e da CSP: quem mexer nisso precisa rever esta decisão. O `srcdoc` é o único lugar onde o HTML do aluno vira marcação, e ele fica dentro do iframe.
- Há mais código e mais testes para manter (árvore, regras e as 11 fases da Oficina), em troca de não duplicar a tela.
