# Request Cat — complemento do design: ajustes antes da entrega

Complementa `2026-11-28-request-cat-design.md`. Onde os dois divergem, vale este.
Pedido do autor do projeto, em 28/11/2026, depois de usar a primeira versão. Entra tudo na 1.0.0, porque ela ainda não foi publicada.

## 1. Por quê

A primeira versão funciona, mas o autor quer duas coisas antes de entregar. A primeira é que a experiência pareça mais um jogo: página inicial, apelido, skin e um desafio-surpresa para reiniciar o progresso. A segunda é limpar atritos que ele achou testando: nomenclatura, contador de dicas, painéis fechados e o layout da ajuda.

## 2. Ajustes rápidos

- **Nomenclatura:** sai "provoque"/"provocou" de todo texto do site e do README. Os textos novos:
  - objetivo e acerto: "Faça o servidor responder o 404" e "Você fez o servidor responder o 404!";
  - aviso do laboratório: "Esse código não dá pra conseguir de verdade aqui, só ver ele acontecer.";
  - título da boas-vindas: sem "Provoque".
  - As ADRs ficam como estão, porque são registro histórico.
- **Contador de dicas:** nunca passa de N/N (hoje mostra "4/3" depois da última).
- **Cabeçalhos e corpo sempre abertos:** no formulário e na resposta, sem `<details>`. Os campos ficam visíveis o tempo todo.
- **Gato da resposta centralizado.**
- **Ajuda:**
  - O botão "Sem ajuda" sai. Não usar ajuda continua valendo 3★.
  - Dicas vira um botão-ícone 💡 com rótulo acessível ("Mostrar dica 1 de 3").
  - "Passo a passo" continua.
  - Os dois ficam no canto superior direito do cartão do desafio.
  - As regras de estrelas não mudam: dicas 2★, passo a passo 1★, vale a maior ajuda usada.

## 3. Fase já concluída

- Ao abrir uma fase concluída, a tela já mostra o resultado salvo:
  - as estrelas;
  - o pedido que resolveu a fase (método, URL, cabeçalhos, corpo);
  - o status esperado e o gato;
  - o fetch/curl do pedido.
- O progresso passa a guardar, por fase, o pedido que resolveu. A resposta não é guardada, para não encher o localStorage.
- Um botão-ícone ↻ ("Refazer a fase") fica no canto superior direito, acima dos botões de ajuda. Ele limpa a tela e volta o formulário ao estado inicial do desafio.
- **Refazer não dá mais XP nem estrelas.** Depois que a fase foi concluída uma vez, as estrelas e o XP dela não mudam. Isso muda a regra anterior, em que melhorar a nota dava XP da diferença.
- A conquista de um replay diz isso, por exemplo "Fase já concluída: sem XP desta vez."

## 4. Página inicial, apelido e skin

- **Página inicial:**
  - logo, uma frase sobre o site, o campo de apelido, a escolha de skin e o botão **Jogar**, que leva à trilha;
  - quem já tem apelido salvo abre direto na trilha;
  - clicar no logo volta para a página inicial, onde dá para trocar apelido e skin.
- **Apelido:**
  - de 1 a 16 caracteres, sem espaços nas pontas, sempre renderizado como texto;
  - o botão Jogar fica bloqueado até ter apelido e skin escolhidos.
- **Skins:**
  - 6 gatinhos pixel art desenhados no próprio código (SVG gerado de uma grade), sem imagens de terceiros;
  - cores diferentes entre si; pelo menos 3 com acessório, entre chapéu, óculos e headset (pode ter os três e mais);
  - cada skin tem nome e `alt`/rótulo acessível;
  - a escolha é um grupo de opções acessível por teclado.
- **Barra do topo:** mostra a skin pequena e o apelido ao lado do XP.
- Apelido e skin ficam salvos na mesma chave do progresso (`request-cat:progresso`).

## 5. Reiniciar o progresso e o desafio hacker

Um botão-ícone na barra do topo ("Reiniciar progresso") abre o fluxo:

```
"Deseja reiniciar todo o progresso?"        [Sim] [Não]
   Sim →
(gato hacker: a skin do jogador, de headset, digitando num computador; animação pixel própria)
"Você pode usar suas habilidades pra hackear…  Dica: este site guarda tudo no localStorage."
   [Aceitar desafio]          [Não, só reiniciar]
       ↓                           ↓
   timer de 30 s           "Fica pra próxima!" → zera progresso (mantém apelido e skin)
       ↓
   o jogador apaga o localStorage pelo DevTools a tempo → "Hackeado! 😼"
   o tempo acaba → sirene + gato policial chega de carro → "Preso!"
```

- **Timer:** 30 segundos, visível e anunciado para leitor de tela em marcos (30, 10 e 0), não a cada segundo.
- **Detecção:**
  - a página confere o localStorage a cada ~500 ms enquanto o timer corre. O evento `storage` não dispara na própria aba.
  - Conta como vitória a chave `request-cat:progresso` sumir, ou ficar sem progresso nenhum: sem fases concluídas e com 0 XP.
  - Durante o desafio, o site **não salva nada** (nem o botão de som), para não recriar a chave.
- **Vitória:**
  - mostra "Hackeado! 😼";
  - o progresso fica zerado; como o DevTools apaga tudo, apelido e skin também somem;
  - o jogador volta para a página inicial e escolhe de novo.
- **Derrota:**
  - toca a sirene e o carro da polícia gatinho entra na tela;
  - aparece "Preso!" e o progresso continua como estava;
  - dá para tentar de novo pelo mesmo botão.
- **Fechar:** o desafio pode ser fechado a qualquer momento ("Desistir"), e aí nada muda.
- **Som:** a sirene é um som Web Audio novo (`sirene`) e respeita o botão de som, como todos os outros.
- **Movimento:**
  - com `prefers-reduced-motion`, o carro aparece sem atravessar a tela;
  - as luzes vermelha e azul piscam no máximo 3 vezes por segundo (WCAG 2.3.1).
- **Diálogos:** usam `<dialog>` com foco preso, Esc para fechar e o foco de volta ao botão ao fechar.
- **Celular:** sem DevTools, o caminho é "Não, só reiniciar".

## 6. Fora do escopo

Contas, ranking, backend, mais desafios, troca de tema, GIFs de terceiros.

## 7. Decisões minhas (podem ser revistas)

- O replay mostra o pedido salvo, não a resposta salva (seção 3).
- O apelido tem limite de 16 caracteres.
- Os marcos anunciados do timer são 30, 10 e 0.
- A vitória conta com a chave apagada ou com progresso vazio, então `localStorage.clear()` e "Delete" na aba Application funcionam igual.
- Os textos novos entram direto na 1.0.0 do CHANGELOG, porque nada foi publicado ainda.
