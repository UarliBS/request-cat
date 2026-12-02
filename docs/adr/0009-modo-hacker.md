# 0009. Modo hacker com mini desafios cronometrados

- **Status:** Aceito
- **Data:** 02/12/2026

## Contexto

O desafio do reinício (ADR 0006) mostrou que o aluno aprende segurança ao explorar uma falha de verdade. Queríamos ampliar isso para o professor poder mostrar, em sala, o que NÃO fazer num projeto real: guardar pontuação no navegador, confiar em autorização do front-end, deixar senha ou chave no JavaScript, tratar Base64 como criptografia e esconder dados só com CSS.

## Decisão

Um Modo hacker, aberto por um botão no rodapé, com 6 mini desafios cronometrados no estilo hacker, mais o do reinício. Cada um vence por `storage` (o motor observa o localStorage) ou por `resposta` (o jogador digita o que achou no DevTools) e termina numa lição: o que foi explorado e como é num projeto real.

- Os segredos ficam no código **de propósito** (`js/modo-hacker.js`), sempre falsos e comentados como errados.
- Desafios de storage **sempre restauram** o progresso de verdade no fim, por qualquer caminho, inclusive recarregar ou fechar a página (`pagehide`).
- Vencer dá a marca ✔ hackeado (`progresso.hackeados`), sem XP, para não premiar fraude nas estrelas e no XP.
- O cronômetro vira um motor genérico (`criarCronometro`), e a trilha sonora de espião, original em Web Audio, toca em toda contagem e para em toda saída.

## Alternativas consideradas

- A) Toca do Hacker como Trilha 3 do motor de trilhas. Foi descartada pelo autor, que escolheu a alternativa B: mini desafios cronometrados no estilo hacker.

## Consequências

- Bom: o professor tem 7 lições curtas e independentes sobre falhas reais, sem mexer na trilha principal.
- Ruim: o código tem segredos plantados de propósito, o que pode confundir quem lê ou ferramentas de varredura de segredos; os comentários e esta ADR explicam o motivo, e as chaves são falsas.
- Todo desafio novo precisa garantir a restauração e parar os loops (cronômetro e som) em todas as saídas. O giroflex é uma animação CSS que some junto com o conteúdo do diálogo.
- Precisa de DevTools, então só funciona em computador.
