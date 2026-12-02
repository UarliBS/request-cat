# Changelog

Todas as mudanças relevantes deste projeto ficam aqui.
O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

## [Não lançado]

## [1.2.0] - 2026-12-03

### Adicionado

- Ajudas de edição nos três campos de código (cabeçalhos e corpo da Rota, HTML da Oficina), em `js/editor.js`: pares de chaves, colchetes, parênteses e aspas (que não abrem no meio de palavra nem antes de texto colado), digitar o fechamento que já está à direita só avança o cursor, Backspace num par vazio apaga os dois, Enter mantém o recuo e abre um nível entre `{}`, `[]` e `<tag></tag>`, Tab e Shift+Tab recuam (2 espaços, em todas as linhas selecionadas). Na Oficina, o `>` de uma tag de abertura insere o fechamento (menos em tags sem fechamento, `</...>` e `<!...>`) e `</` completa a última tag aberta. Sem lista de sugestões, para não entregar a resposta das fases.
- Digitar o fechamento à mão (`<p>texto</p>`) não duplica: `</` aproveita o fechamento que já está à direita e o resto do nome digitado depois é engolido. O `>` só fecha no fim ou antes de espaço ou de outra tag, então consertar `<h1>` para `<h2>` não insere nada.
- O Ctrl+Z desfaz cada ajuda, primeiro o fechamento automático e depois a tecla; nada é interceptado durante composição (IME) nem com teclado virtual (no celular e com o `{`/`[` do Option no Mac, o campo funciona como um campo comum).
- Aviso "Tab recua o texto. Para sair do campo com o teclado, aperte Esc e depois Tab." ligado ao corpo e ao campo da Oficina por `aria-describedby`. Esc solta o campo e o Tab seguinte sai dele; no campo de cabeçalhos o Tab continua saindo direto.
- Controle de volume no botão de som do topo e no do canto da contagem: um controle deslizante "Volume" (0 a 100%, passos de 5, com `aria-valuetext` e o número visível), ligado ao botão por `aria-controls`. O botão tem o nome "Volume: 60%" ou "Volume: sem som" e o ícone 🔇, 🔈, 🔉 ou 🔊 conforme o nível. Volume 0 silencia e subir a partir de 0 reativa. Novo módulo `js/volume.js`.
  - Com mouse: passar o mouse mostra só o controle (fica aberto com o mouse no botão ou nele e fecha pouco depois de sair) e o clique liga ou desliga o som (`aria-pressed`). Numa tela de toque, o dedo abre o painel completo.
  - Pelo teclado: o foco no botão mostra o controle, Enter ou Espaço ligam ou desligam e o Tab segue para o controle.
  - No toque: o toque abre um painel com o controle e o botão "Silenciar" (`aria-expanded`).
  - Fecha com Esc (o foco fica no botão), clique fora ou foco saindo; na contagem, o Esc fecha só o controle e o desafio continua.
- Volume mestre em `js/sons.js` (`definirVolume` e `volume`): todo som passa por um ganho geral, mudar o volume vale na hora também para a trilha que está tocando, e o 100% é o nível de antes.
- `volume` no progresso (0 a 1, padrão 1): progresso antigo ou com valor inválido carrega com 1, e o reinício mantém o volume, como o som.

### Alterado

- As mensagens de erro dos campos da Rota agora somam o id ao `aria-describedby` (na frente, para o erro ser lido primeiro) em vez de trocá-lo, para o aviso de teclado continuar ligado.
- O botão de som do topo e o da contagem ganharam o controle de volume (no toque, o toque abre o painel em vez de silenciar). A `alternarSom()` de `js/main.js` virou `aplicarSom({ ligado, volume })`, ainda o caminho único dos dois controles.
- Versão 1.2.0 no `package.json` e nos `?v=` do import map, com `js/editor.js` e `js/volume.js` no mapa.

## [1.1.0] - 2026-12-02

### Adicionado

- Modo hacker: botão "Mini desafios" no rodapé, com um gato hacker em pixel art, que abre a lista "Gato hacker", com 6 mini desafios de segurança (Pontuação falsa, Furando a fila, O cadeado de vidro, A chave esquecida, O segredo embaralhado e O botão invisível), cada um com cronômetro e uma lição com o que foi explorado e como é num projeto real. Veja a ADR 0009.
- Marca ✔ hackeado em cada mini desafio vencido (sem XP), guardada em `progresso.hackeados`.
- Três trilhas sonoras originais (Web Audio) para as contagens regressivas: espião (ré menor, cerca de 132 bpm), perseguição (mi menor, cerca de 152 bpm) e infiltração (fá menor, cerca de 96 bpm). Cada cronômetro, dos mini desafios e do reinício, sorteia uma sem repetir a última; acelera aos 10 s (não com movimento reduzido) e para em qualquer saída.
- Botão de som na tela da contagem, ao lado do "Desistir", sincronizado com o 🔊 do topo: desligar corta a música na hora, religar retoma a mesma trilha.
- Botões só com ícone no canto superior direito da tela da contagem, como numa janela: "–" (Minimizar) e 🔊/🔇 (som). O "Minimizar" (mini desafios e reinício): a tela sai sem encerrar o desafio e fica uma contagem flutuante no canto inferior esquerdo, com o gato hacker, o tempo, o nome acessível "Abrir o desafio, faltam N segundos", o aviso dos 10 s e destaque de urgência. Na tela da contagem o foco começa no "Minimizar" (não no "Desistir"). Clicar reabre a mesma tela; vencer ou perder minimizado reabre sozinho com "Hackeado!" ou "Preso!". Em telas de até 360 px a contagem fica menor.
- Aviso de atenção no cronômetro do reinício quando algum mini desafio já foi feito, e cartão de lição na vitória do reinício.
- Restauração do progresso nos desafios de storage no fim, por qualquer caminho, inclusive ao recarregar ou fechar a página (`pagehide`). Vale o progresso atual: o som trocado e o que foi ganho no meio do desafio (minimizado) ficam; só a trapaça é desfeita.
- Motor `criarCronometro` e a lista `DESAFIOS_HACKER` em `js/hacker.js`; telas em `js/modo-hacker.js`.

### Alterado

- A derrota agora mostra "Preso!" com "Você não conseguiu hackear a tempo.".
- "Não, só reiniciar" mantém as marcas de hackeado; vencer o reinício apaga tudo.
- Ordem do topo: o logo à esquerda e, à direita, perfil, XP, 🗑️ e o som, encostado no canto (a ordem do Tab acompanha).
- Versão 1.1.0 no `package.json` e nos `?v=` do import map.

## [1.0.0] - 2026-11-30

### Adicionado

- Estrutura inicial do repositório, documentação, ADRs e CI.
- Dados dos 6 desafios e 3 cartões de teoria; verificação de tentativas com bloqueio de atalho.
- Progresso salvo no navegador (estrelas, XP, níveis) e geração de código fetch e curl a partir do pedido.
- Cliente da API com tempo limite e erros amigáveis (rede, tempo, pedido inválido).
- Casca da página (cabeçalho, conteúdo, rodapé) e visual neon responsivo com teste de contraste WCAG.
- Trilha de fases, tela do desafio com ajudas e fluxo completo da requisição (carregamento, erros, gato, fetch/curl e conquista).
- Laboratório de teoria com os cartões 418, 500 e 503: "Ver acontecer" faz a requisição, mostra o status e o gato e dá +5 XP na primeira vez.
- Efeitos sonoros 8-bit (Web Audio) para clique, envio, acerto, erro, dica e fase desbloqueada, com botão 🔇/🔊 que lembra a escolha; começa desligado.
- README com o guia "Como adicionar um desafio novo" e os créditos das APIs.
- README com as seções de perfil, regra de replay, reinício com desafio hacker (e o caminho sem DevTools) e "Como adicionar uma skin nova".
- Fase concluída abre com o resultado salvo: as estrelas, o pedido que resolveu no formulário, o status esperado com o gato e o fetch/curl desse pedido. O progresso guarda o pedido de cada fase (a resposta não).
- Botão ↻ "Refazer a fase" no canto superior direito, acima da ajuda: volta o formulário ao início e limpa o resultado e a ajuda.
- Página inicial com o logo, uma frase sobre o site, o campo de apelido (de 1 a 16 caracteres, sempre mostrado como texto), a escolha do gato e o botão Jogar. Quem já tem apelido abre direto na trilha; o logo do topo volta para a página inicial, onde dá para trocar apelido e gato.
- 6 gatos pixel art desenhados no próprio código (SVG gerado de uma grade): Pipoca (laranja rajado), Nanquim (preto de óculos), Neve (branco de cartola), Byte (cinza de headset), Mel (siamês de laço) e Tieta (tricolor de boné). A escolha é um grupo de opções navegável pelas setas.
- O topo mostra o gato escolhido e o apelido no canto direito do topo, depois do botão de som (no celular, só o gato). Apelido e gato ficam salvos junto com o progresso; progresso antigo, sem apelido, abre na página inicial e mantém as fases e o XP.
- Botão 🗑️ "Reiniciar progresso" no topo. Ele pergunta "Deseja reiniciar todo o progresso?" e, no Sim, o gato do jogador aparece de headset, digitando, com o desafio hacker: "Aceitar desafio" dá 30 segundos para apagar o progresso pelo DevTools ("Hackeado! 😼" e volta para a página inicial). Se o tempo acabar, toca a sirene, a polícia gatinho chega de carro e aparece "Preso!", com o progresso intacto. "Não, só reiniciar" mostra "Fica pra próxima!" e zera fases e XP, mantendo apelido e gato (é o caminho do celular). Durante o desafio nada é salvo, o timer é anunciado aos 30, 10 e 0 segundos, e o giroflex pisca devagar (fica fixo com movimento reduzido). Veja a ADR 0006.
- Som de sirene (Web Audio), que respeita o botão de som.
- Botão "Saiba mais" em cada fase com verificação: abre um diálogo com o significado do código, onde ele aparece e um exemplo, com link para a seção certa da página de estudos. Não conta como ajuda (não muda estrelas nem XP).
- Botão "Sobre o projeto" no rodapé, com a ideia, como funciona e os créditos.
- Página de estudos (`estudos.html`), em HTML estático e acessível pela página inicial: cliente-servidor, HTTP, HTTPS, verbos, HTML5, estrutura semântica, formulários (com exemplo funcional) e multimídia.
- Gatos pixel art animados ao lado de cada nível do mapa, alternando de lado e de skin (`gatoDoNivel`). São decorativos, menores no celular e ficam parados com `prefers-reduced-motion`. O laboratório da Rota não ganha gato.
- Duas trilhas em abas, com o motor de trilhas (`js/trilhas/index.js`): **Rota dos Pedidos** e **Oficina de Tags**. A trilha escolhida fica salva no progresso e cada uma tem as suas boas-vindas. Veja a ADR 0008.
- Nível 3 · Cabeçalhos na Rota dos Pedidos, com 206, 416, 304, 412 e 406, depois do laboratório de teoria.
- Oficina de Tags: 11 fases em 3 níveis (Estrutura, Formulários e Multimídia), dos tipos escolher a tag e escrever HTML, cada uma com dicas, passo a passo e "Saiba mais".
- Fase de escrever HTML com "O que ainda falta" e prévia isolada (`<iframe sandbox="">` com CSP, sem scripts), lida pelo DOMParser e limitada a 20 000 caracteres.
- Botão "Próxima fase ▶" na conquista, para seguir direto para a fase seguinte da trilha.
- As fases abrem em fila: a próxima libera quando a anterior é concluída, e as bloqueadas aparecem com 🔒 no mapa. Fase concluída continua aberta com as suas estrelas, mesmo em progresso salvo fora de ordem. O laboratório da Rota fica fora da fila (libera com o Nível 2 completo).
- A Trilha 2 (Oficina de Tags) fica bloqueada até a Trilha 1 estar completa: a aba mostra 🔒, é anunciada como "Trilha 2, bloqueada" e continua focável, e o painel avisa "Termine a Trilha 1 para liberar a Oficina de Tags.".
- Se os módulos do jogo não carregarem (cache antigo depois de uma atualização ou falha de rede), o "Carregando" vira "O jogo não carregou. Recarregue a página (no computador, Ctrl+Shift+R).".
- README e CONTRIBUTING explicam as trilhas, os tipos de fase (`pedido`, `escolha` e `codigo`) e como criar uma fase e uma trilha nova.

### Alterado

- Em todas as fases da Rota, menos no 200 (aquecimento), o método começa em branco.
- As abas das trilhas viraram "Trilha 1" e "Trilha 2" (o nome completo fica no painel), e a aba ativa ganhou borda grossa e seta no lugar do sublinhado.
- Os módulos JavaScript saem com a versão na URL (`?v=`, por um import map em `index.html`), para o navegador não misturar arquivos de versões diferentes depois de uma atualização.
- O progresso guarda a trilha escolhida e o que resolveu cada fase num formato por tipo (pedido, HTML ou opção), validado entrada por entrada. `el()`, `estrelas()` e `novoId()` foram para `js/dom.js`; a casca da fase e as abas ficam em `js/casca.js`.
- Textos reescritos: o acerto diz "Você fez o servidor responder o código de status 404!" e os objetivos pedem "receba o código de status 404 Not Found", o laboratório avisa "Esse código não dá pra conseguir de verdade aqui, só ver ele acontecer." e a boas-vindas virou "Faça o servidor responder!".
- Ajuda no canto superior direito do desafio: o botão 💡 mostra uma dica por clique e o "Passo a passo" abre os passos. O botão "Sem ajuda" saiu; não usar ajuda continua valendo 3 estrelas.
- Cabeçalhos e corpo ficam sempre à vista, no formulário e na resposta, cada um com o seu título.
- O gato da resposta fica centralizado.
- Refazer uma fase concluída não dá mais XP nem muda as estrelas; a conquista avisa "Fase já concluída: sem XP desta vez.". Antes, melhorar a nota dava o XP da diferença.
- Dicas reescritas: explicam o conceito sem entregar a URL nem o método; a resposta completa fica só no passo a passo. Um teste de guarda confere isso.
- As dicas novas são anunciadas pelo leitor de tela.

### Corrigido

- O contador de dicas não passa mais do total (antes mostrava "4/3" depois da última); na última, o 💡 fica desativado com "Todas as dicas vistas".
- Fases liberadas da trilha agora têm contraste legível (antes 1,31:1); o teste de contraste cobre os pares usados no CSS e cada estado do nó.
- URLs com `http://` viram `https://` (no site publicado davam um falso erro de conexão).
- O desafio 200 começa com um pedido que dá certo, e a mensagem de "outro caminho" ficou neutra e cita o código recebido.
- Um erro inesperado no envio do desafio mostra uma mensagem amigável com "Tentar de novo" em vez de deixar o "Enviando…" preso.
- Resposta que chega depois de "Voltar à trilha" é ignorada.
- "Tentar de novo" mantém o foco na tela e reenvia o formulário atual, com a ajuda usada até ali.
- A conquista mostra as estrelas da tentativa e avisa quando o recorde continua maior.
- Foco visível nos campos no modo de alto contraste e fonte pixel com tamanho mínimo legível; o logo não passa mais por baixo do XP em 320px.
- O teste dos dados confere o formato de cada desafio em vez de fixar a lista de ids.

[Não lançado]: https://github.com/UarliBS/request-cat/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/UarliBS/request-cat/releases/tag/v1.0.0
