# Request Cat: controle de volume (1.2.0)

Complementa as specs anteriores. Pedido do autor em 03/12/2026: "o botão de volume agora ajusta a altura do som". Entra na **1.2.0**, junto com as ajudas de edição, num PR próprio depois do editor.

## Por quê
Hoje os botões de som (o do topo e o da contagem dos mini desafios) só ligam e desligam. O autor quer ajustar o volume.

## Abordagens
- **A, descartada:** cada clique muda o nível (sem som → baixo → médio → alto).
- **B, escolhida pelo autor:** o clique abre um painel com um controle deslizante.

## O que muda
- **Painel de volume:**
  - o clique no botão de som (do topo e da contagem) abre um painel pequeno, ancorado no botão;
  - dentro dele ficam um botão **silenciar/ativar** (🔇/🔊, `aria-pressed`) e um `<input type="range">` rotulado **"Volume"**, de 0 a 100, em passos de 5, com `aria-valuetext` do tipo "60%" e o número visível ao lado;
  - o botão de som passa a ser um botão de abrir e fechar o painel, com `aria-expanded` e `aria-controls`. O nome acessível diz o estado, por exemplo "Volume: 60%" ou "Volume: sem som".
- **Ícone:** acompanha o nível: 🔇 sem som (ou 0), 🔈 até 33%, 🔉 até 66%, 🔊 acima disso.
- **Fechar o painel:** Esc (o foco volta ao botão), clique fora, ou o foco saindo do painel e do botão. Ele não prende o foco (é um painel, não um diálogo).
- **Dentro do diálogo da contagem:** o painel abre dentro do próprio diálogo, ancorado no ícone do canto superior direito. Esc com o painel aberto fecha **só o painel**, sem encerrar o desafio.
- **Sincronia:** os dois controles mostram sempre o mesmo estado (volume e silêncio), por uma função única em `main.js`, que substitui a `alternarSom` de hoje.
- **Áudio:**
  - em `js/sons.js` entra um **volume mestre**: todo som (efeitos, trilhas em laço e sirene) passa por um `GainNode` geral;
  - mudar o volume afeta na hora a música que está tocando;
  - o teto de hoje (0,15 por nota) vira o 100%, então nunca fica mais alto do que hoje;
  - silenciar continua parando as trilhas em laço, como hoje. Voltar a ativar retoma a trilha do desafio uma vez só, como hoje;
  - volume 0 equivale a silenciar, e subir o volume a partir de 0 reativa o som.
- **Salvamento:** o progresso ganha `volume` (número de 0 a 1, padrão 1), e `som` continua sendo o liga/desliga.
  - Progresso antigo carrega com volume 1;
  - valor fora do intervalo ou que não é número vira 1;
  - durante a trava de salvamento dos desafios, o volume é guardado depois, como o som já é hoje.
- **Tamanho e acessibilidade:**
  - em 320px, o painel cabe na tela (alinhado pela direita, sem rolagem horizontal);
  - contraste de pelo menos 4,5:1, foco visível, teclado completo (setas no controle deslizante);
  - `prefers-reduced-motion`: o painel aparece sem animação.

## Ajuste do autor (03/12): passar o mouse abre o controle; clique silencia

Este ajuste substitui o "clique abre o painel" **em aparelhos com mouse**:
- **Com mouse** (`(hover: hover) and (pointer: fine)`):
  - passar o mouse sobre o botão de som abre só o **controle deslizante**, sem o botão de silenciar;
  - **clicar** no botão liga ou desliga o som;
  - o painel continua aberto enquanto o mouse está no botão ou no painel, e fecha um pouco depois de sair dos dois (WCAG 1.4.13: dá para passar o mouse sobre ele e ele não some sozinho com o mouse em cima).
- **Teclado** (em qualquer aparelho):
  - o foco no botão (Tab) também mostra o controle;
  - Enter ou Espaço liga ou desliga o som;
  - as setas, com o foco no controle, ajustam o volume. Também dá para o Tab seguir do botão para o controle;
  - Esc fecha o controle e mantém o foco no botão.
- **Toque** (celular, sem mouse): continua como foi feito. O toque abre o painel **com** o botão de silenciar e o controle deslizante, e ele fecha ao tocar fora ou com Esc.
- **Acessibilidade do botão:**
  - com mouse, o botão volta a ser um **liga/desliga** (`aria-pressed`, com o nome "Volume: 60%" ou "Volume: sem som");
  - o controle é ligado a ele por `aria-describedby` ou `aria-controls`;
  - no toque, o botão abre e fecha o painel (`aria-expanded`).
- **Os dois lugares:** vale para o botão do topo e para o ícone da contagem. Na contagem, Esc com o controle aberto fecha só o controle.

## Fora do escopo
Volumes separados para música e efeitos.

## Decisões minhas (podem ser revistas)
- Passos de 5%.
- O 100% é o nível de hoje.
- Volume 0 equivale a silenciar.
- O painel não é modal.
- Esc dentro da contagem fecha só o painel.
- No modo toque com teclado físico (um tablet com teclado, por exemplo), Enter ou Espaço no botão abrem o painel completo, em vez de silenciar: o botão continua sendo de abrir e fechar (`aria-expanded`), e o Silenciar está dentro do painel.
- Num aparelho com mouse e tela de toque (notebook, Chromebook), o toque com o dedo ou a caneta no botão abre o painel completo, com o Silenciar; o clique do mouse continua silenciando.
