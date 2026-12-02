# Request Cat

Site estático para alunos fazerem o servidor responder códigos de status HTTP reais e aprenderem o que cada um significa.

O site tem duas trilhas, em abas no topo da trilha. Na **Rota dos Pedidos**, cada fase é um código. O aluno monta uma requisição de verdade (método, URL, cabeçalhos e corpo), envia para uma API pública e precisa fazer o servidor responder o código pedido. Quando acerta, vê o gato do código, a resposta e o mesmo pedido escrito em `fetch` e em `curl`.

**Jogar:** https://uarlibs.github.io/request-cat/

## O que tem

- **Duas trilhas, em abas:** a **Rota dos Pedidos** (códigos de status HTTP, com requisições de verdade) e a **Oficina de Tags** (HTML semântico, formulários e multimídia). A aba escolhida fica salva no progresso e cada trilha tem as suas boas-vindas. As abas se chamam **Trilha 1** e **Trilha 2**, e a Trilha 2 fica bloqueada (🔒, com um aviso no lugar do mapa) até todas as fases da Trilha 1 estarem feitas.
- **Gatos nos níveis:** cada nível do mapa ganha um gato pixel art animado ao lado dos nós, alternando esquerda e direita e trocando de skin a cada nível (`gatoDoNivel` em `js/tela.js`). São decorativos (`aria-hidden`), ficam menores no celular, não empurram os nós e param com movimento reduzido. O laboratório da Rota não é nível e não tem gato.
- **Progressão em fila:** dentro da trilha, cada fase libera quando a anterior está concluída, e as fases bloqueadas mostram 🔒. Os níveis são só agrupamento. Uma fase já concluída continua aberta para replay, mesmo fora de ordem (progresso salvo antes da fila). O laboratório fica fora da fila: libera ao concluir o Nível 2 e não trava o Nível 3. A conquista avisa "Nível desbloqueado!" quando o acerto abre a primeira fase de um nível novo, e "Trilha 2 desbloqueada: Oficina de Tags!" ao terminar a Trilha 1.
- **Rota dos Pedidos:**
  - **Nível 1 · O básico:** 200, 404 e 201.
  - **Nível 2 · Na prática:** 405, 401 e 302.
  - **Laboratório · Teoria:** 418, 500 e 503, que só dá para ver acontecer. Fica entre o Nível 2 e o Nível 3.
  - **Nível 3 · Cabeçalhos:** 206, 416, 304, 412 e 406, que dependem de cabeçalhos como `Range`, `If-None-Match`, `If-Match` e `Accept`.
  - Em todas as fases da Rota, menos no 200 (aquecimento), o **método começa em branco**: o aluno escolhe. Depois de acertar, o botão "Próxima fase ▶" leva direto para a seguinte.
- **Oficina de Tags**, com 11 fases em 3 níveis (Estrutura, Formulários e Multimídia). Há dois tipos de fase: **escolher a tag** certa (cada opção errada explica por que não serve) e **escrever HTML** numa caixa de texto, com a lista "O que ainda falta" e uma prévia do resultado. A prévia roda isolada, num `<iframe sandbox="">` com CSP, sem executar script (veja a [ADR 0008](docs/adr/0008-motor-de-trilhas.md)). O texto conferido tem no máximo 20 000 caracteres.
- **Página inicial com perfil:** o aluno escolhe um apelido (de 1 a 16 caracteres) e um entre 6 gatos pixel art. O topo tem o logo à esquerda e, à direita, nesta ordem: o gato e o apelido, o XP, o 🗑️ (reiniciar progresso) e o botão de volume, encostado no canto. Clicar no logo volta à página inicial, onde dá para trocar os dois.
- **Ajuda opcional**, no canto superior direito da fase: o botão 💡 mostra uma dica por clique (são 3) e o "Passo a passo" abre os passos. Quem não mexe na ajuda ganha 3 estrelas, quem usa dicas ganha 2 e quem abre o passo a passo ganha 1 (vale a maior ajuda usada).
- **Dicas que ensinam sem entregar a resposta:** as 3 dicas de cada fase explicam o conceito e apontam a direção, sem mostrar a URL nem o método pronto. A resposta completa fica só no "Passo a passo".
- **"Saiba mais" em cada fase:** o botão logo abaixo do enunciado abre um diálogo com o que o código significa, onde aparece no mundo real e um exemplo, com um link para a seção certa da página de estudos (em aba nova). Ele é só contexto: **não conta como ajuda**, então não muda estrelas nem XP.
- **Página de estudos** (`estudos.html`): link "📚 Estudar antes de jogar" na página inicial. É um documento em HTML estático, que funciona sem JavaScript, com sumário e 8 seções: arquitetura cliente-servidor, protocolo HTTP, HTTPS, verbos HTTP, HTML5, estrutura semântica, formulários (com um formulário de exemplo que funciona) e multimídia.
- **Sobre o projeto:** botão no rodapé de todas as telas, com a ideia do projeto, como ele funciona e os créditos.
- **Fase concluída** abre com o resultado salvo: as estrelas, o pedido que resolveu, o status esperado com o gato e o `fetch`/`curl` desse pedido. O botão ↻ "Refazer a fase" limpa a tela e volta o formulário ao início.
- O progresso (estrelas, XP, níveis, apelido e gato) fica salvo no navegador.
- Efeitos sonoros 8-bit, desligados por padrão.
- **Reiniciar o progresso** (botão 🗑️ no topo), com um desafio hacker opcional.
- **Modo hacker** (botão "Mini desafios" no rodapé, com um gato hacker em pixel art; a lista se chama "Gato hacker"): 6 mini desafios de segurança, além do reinício. Veja a seção abaixo.
- **Três trilhas sonoras originais** (espião, perseguição e infiltração), sorteadas a cada contagem regressiva, com controle de volume na própria tela da contagem.
- **Controle de volume:** no botão de som do topo (e no do canto da contagem) há um controle deslizante "Volume" (de 0 a 100%, em passos de 5, também pelas setas do teclado). Com mouse, passar o mouse sobre o botão mostra o controle, que fica aberto enquanto o mouse está no botão ou nele, e o clique liga ou desliga o som. Pelo teclado, o foco no botão mostra o controle, Enter ou Espaço ligam ou desligam e o Tab segue para o controle. No celular (toque), o toque abre um painel com o controle e o botão "Silenciar". O ícone acompanha o nível (🔇, 🔈, 🔉 ou 🔊) e o nome do botão diz o estado ("Volume: 60%" ou "Volume: sem som"). Volume 0 é o mesmo que silenciar, e subir a partir de 0 reativa o som. Mudar o volume vale na hora, também para a música que está tocando, e o 100% é o nível de sempre (nada fica mais alto). O controle fecha com Esc (o foco fica no botão), com um clique fora, quando o foco sai dele ou pouco depois de o mouse sair. O volume fica salvo no progresso.
- **Minimizar a contagem:** a tela do cronômetro pode virar uma contagem flutuante no canto da página, sem parar o desafio.
- **Ajudas de edição nos campos de código** (cabeçalhos e corpo da Rota, HTML da Oficina): fecham chaves, colchetes, parênteses e aspas, mantêm o recuo no Enter, recuam com Tab e Shift+Tab (2 espaços) e, na Oficina, fecham a tag que o aluno acabou de abrir e completam o `</`. Não há lista de sugestões nem nomes de tag ou de cabeçalho completados, porque as fases ensinam justamente qual usar. Quem digita o fechamento à mão (`</p>`) não ganha um fechamento repetido: o que já está à direita é aproveitado. O Ctrl+Z desfaz cada ajuda (primeiro o fechamento automático, depois a tecla). No campo de cabeçalhos o Tab sai do campo; nos outros, Esc e depois Tab saem (o aviso abaixo do campo explica). No celular (teclado virtual) e quando o `{` ou o `[` vem do Option no Mac, as ajudas ficam desligadas e o campo funciona como um campo comum.

## Estrutura de arquivos

```
index.html          o app (trilhas, fases, laboratório)
estudos.html        página de estudos, HTML estático
css/                base.css, componentes.css, animacoes.css e estudos.css (só da página de estudos)
js/                 módulos do app; estudos.js só traz melhorias opcionais da página de estudos
js/dom.js           el(), estrelas() e novoId(): os ajudantes de DOM usados por todas as telas
js/editor.js        ajudas de edição dos campos de código: núcleo puro (aoTeclar) e a ligação no <textarea>
js/volume.js        painel de volume (painelVolume) e as regras puras do rótulo, do ícone e do liga/desliga
js/casca.js         abas das trilhas (renderAbas), casca comum da fase (renderCasca) e a conquista
js/main.js          liga tudo; concluirFase é o caminho de sucesso comum a todos os tipos de fase
js/trilhas/         index.js (TRILHAS, trilhaPorId, acharFase, TIPOS), pedidos.js e tags.js: uma trilha por arquivo
js/fases/           um módulo por tipo de fase: escolha.js, codigo.js e arvore.js (as regras do tipo código)
tests/              testes do node --test
docs/               ADRs e especificações
```

## Regra de replay

Só a primeira vez que uma fase é concluída dá estrelas e XP. Refazer uma fase já concluída não muda as estrelas nem o XP: a conquista avisa "Fase já concluída: sem XP desta vez." e o site só atualiza o pedido guardado para o do último acerto. Os cartões do laboratório dão +5 XP apenas na primeira vez que são vistos.

## Reiniciar o progresso e o desafio hacker

O botão 🗑️ "Reiniciar progresso", no topo, pergunta "Deseja reiniciar todo o progresso?". No "Sim", o gato do jogador aparece de headset, digitando, e propõe um desafio:

- **Aceitar desafio:** o jogador tem 30 segundos para apagar o progresso pelo DevTools do navegador. Se conseguir, aparece "Hackeado! 😼", o progresso fica zerado e o site volta para a página inicial. Se o tempo acabar, toca a sirene (respeita o botão de som), a polícia gatinho chega de carro e aparece "Preso!": o progresso continua como estava. Dá para desistir a qualquer momento (botão ou Esc) sem mudar nada.
- **Não, só reiniciar:** mostra "Fica pra próxima!" e zera fases, XP, teoria vista e o que foi resolvido (pedidos, HTML e opções escolhidas), mantendo apelido, gato, a escolha de som e o volume.

O desafio hacker **precisa do DevTools, ou seja, de um computador** (no celular normalmente não há). Já o "Não, só reiniciar" funciona em qualquer aparelho: é o caminho para quem está no celular e também para o professor que quer zerar o site para outra turma. Quem ainda não tem progresso vê o aviso "Ainda não há progresso para reiniciar." em vez do desafio.

Durante os 30 segundos o site não salva nada, nem o som e o volume, para não recriar o que o jogador está apagando. O que conta como "hackear" e as outras decisões estão na [ADR 0006](docs/adr/0006-reinicio-com-desafio-hacker.md).

<details>
<summary>Como hackear (spoiler)</summary>

O site guarda tudo no `localStorage`, na chave `request-cat:progresso`. Abra o DevTools (F12), vá na aba Application (Chrome e Edge) ou Storage (Firefox), abra Local Storage e apague essa chave. Rodar `localStorage.clear()` no Console também vale.

</details>

## Modo hacker (para o professor)

O botão "Mini desafios", no rodapé (com o gato hacker em pixel art), abre a lista "Gato hacker", com os desafios de cronômetro. No código e na documentação o recurso continua se chamando Modo hacker. O objetivo didático é mostrar **o que NÃO fazer num projeto real**: cada desafio é uma falha de segurança comum, plantada de propósito neste site. O aluno a explora e, ao vencer, vê um cartão com o que explorou e como se faz num projeto de verdade.

Os 7 desafios (textos de `js/hacker.js`):

| Desafio | A falha | Lição para o projeto real |
| --- | --- | --- |
| Apagar o progresso (reinício, 30 s) | O progresso fica só no `localStorage` do navegador. | Progresso e pontuação ficam no servidor; o navegador guarda no máximo uma preferência ou um token de sessão. |
| Pontuação falsa (60 s) | O XP fica no `localStorage`, e o jogo acredita no que lê. | O navegador só envia a jogada, e o servidor confere cada acerto antes de dar os pontos. |
| Furando a fila (90 s) | A Trilha 2 abre por um progresso que o próprio jogador edita. | Autorização é decidida no servidor, a cada pedido; quem não tem permissão recebe um erro, como 403 Forbidden. |
| O cadeado de vidro (45 s) | A senha do cofre é conferida pelo JavaScript da própria página. | Quem confere a senha é o servidor, que guarda só um hash (bcrypt ou Argon2); o navegador envia o digitado por HTTPS. |
| A chave esquecida (45 s) | Uma chave de API foi deixada no código do front-end. | Segredos ficam em variáveis de ambiente do servidor; só ele fala com o serviço externo. |
| O segredo embaralhado (45 s) | O segredo está só codificado em Base64, não criptografado. | Codificar não é criptografar: dado sensível viaja por HTTPS e é protegido no servidor; senhas viram hash. |
| O botão invisível (45 s) | Um código foi escondido só com CSS (`display: none`). | Esconder com CSS não protege nada: o servidor só envia o que a pessoa pode acessar. |

Pontos importantes:

- **Precisa do DevTools**, ou seja, de um computador (F12). No celular o Modo hacker normalmente não tem como ser jogado.
- **Tudo acontece só neste site e no navegador do próprio jogador.** Nenhum desafio ataca outro sistema, e as chaves e senhas plantadas são falsas e não servem para nada fora daqui. Os segredos estão no código de propósito (`js/modo-hacker.js`), com comentários dizendo que estão errados.
- **As trapaças no storage são sempre desfeitas.** Nos desafios de XP e de Trilha, o progresso de verdade é gravado de novo no fim, por qualquer caminho (vitória, derrota, desistência, Esc, recarregar ou fechar a página). Só o reinício apaga de verdade.
- **Marca ✔ hackeado:** cada mini desafio vencido ganha a marca (em `progresso.hackeados`) e **não dá XP**. "Não, só reiniciar" mantém as marcas; vencer o desafio do reinício apaga tudo. Se algum mini desafio já foi feito, o cronômetro do reinício mostra um aviso de atenção, e a vitória do reinício mostra um cartão com a lição.
- **Três trilhas sonoras:** toda contagem regressiva (mini desafios e reinício) sorteia uma de três trilhas **originais** feitas com Web Audio, sem repetir a última tocada: **espião** (ré menor, cerca de 132 bpm), **perseguição** (mi menor, cerca de 152 bpm) e **infiltração** (fá menor, cerca de 96 bpm, mais lenta). A trilha acelera aos 10 s (não com movimento reduzido), para em qualquer saída e respeita o som. Na derrota toca a sirene e aparece "Preso!" com "Você não conseguiu hackear a tempo.".
- **Volume na contagem:** o ícone de som no canto superior direito funciona como o do topo (mouse, teclado e toque), com o controle dentro da própria tela (os dois ficam sincronizados). Silenciar corta tudo na hora; reativar retoma a mesma trilha. Esc com o controle aberto fecha só o controle, sem encerrar o desafio; minimizar e o fim da contagem fecham o controle.
- **Minimizar:** o botão "–" (Minimizar), no canto superior direito da tela da contagem, ao lado do ícone de som, tira a tela da frente sem encerrar o desafio (o cronômetro, a música e a trava de salvamento continuam), para usar o site e o DevTools. Fica uma contagem flutuante no canto inferior esquerdo, com o gato hacker e o tempo ("23 s"); o leitor de tela ouve "Abrir o desafio, faltam 23 segundos" e o aviso dos 10 s, e dos 10 s finais ela fica em destaque. Clicar nela reabre a mesma tela (o texto digitado continua lá). Vencer ou perder com a tela minimizada reabre o diálogo sozinho com "Hackeado!" ou "Preso!". Esc com a tela aberta encerra o desafio; minimizada, não faz nada. Enquanto a contagem corre, o 🗑️ e os "Mini desafios" não abrem outro desafio, mas o "Saiba mais" e o "Sobre" abrem.

A decisão está na [ADR 0009](docs/adr/0009-modo-hacker.md).

## Como rodar localmente

O site usa módulos ES (`<script type="module">`), então precisa ser servido por HTTP. **Abrir o `index.html` com dois cliques não funciona:** pelo endereço `file://` o navegador bloqueia os módulos e a página fica parada no "Carregando". Use um servidor qualquer, por exemplo:

```
python -m http.server 8000
```

Depois abra http://localhost:8000. Não há build nem dependências para instalar.

## Como testar

Precisa do Node 24 ou mais novo.

```
npm test
```

Os testes (`node --test`, 570 no total) cobrem a lógica pura: validação e verificação das tentativas, progresso (apelido, gato, trilha escolhida, resolvidos por tipo, regra de replay e a progressão em fila das fases e das trilhas), cliente da API, geração de código, sons (com o volume mestre), o controle de volume, contraste das cores, o formato dos dados dos desafios, o motor de trilhas e os tipos de fase, a árvore e as regras do tipo código, as 11 fases da Oficina (cada uma tem uma solução que passa e um erro típico que falha), as skins, o cronômetro do desafio hacker, as ajudas de edição dos campos de código e os textos e regras das telas (incluindo o guarda que impede dicas e "Saiba mais" de entregar a resposta). O CI roda o mesmo comando em cada Pull Request.

## Como adicionar um desafio novo

Os desafios da Rota dos Pedidos são só dados, em `js/desafios.js`. Para criar um, copie um bloco da lista `DESAFIOS`, cole no fim e troque os campos. A trilha, os níveis e o laboratório se ajustam sozinhos. (Para fases de outros tipos e para trilhas novas, veja o [CONTRIBUTING](CONTRIBUTING.md).)

Exemplo comentado (é o bloco do 401, com os textos resumidos):

```js
{
  id: '401',            // o código em texto; precisa ser único
  codigo: 401,          // o mesmo código em número
  tipo: 'pedido',       // o tipo da fase; na Rota dos Pedidos é sempre 'pedido'
  nivel: 2,             // 1, 2, 3...: só agrupa na trilha; a fase libera quando a anterior da lista for feita
  titulo: 'Sem crachá', // nome curto, aparece na trilha
  objetivo: 'Acesse uma rota protegida sem token e receba o código de status 401 Unauthorized.',
  cenario: 'O gato tentou entrar numa área restrita sem mostrar o crachá. ...',
  // Como o formulário começa. cabecalhos e corpo são opcionais.
  // O domínio desta URL é o único aceito no desafio.
  // metodo: '' deixa o método em branco para o aluno escolher (só o desafio 200 já traz GET).
  inicial: { metodo: '', url: 'https://httpbin.org/' },
  // A regra de acerto (veja a tabela abaixo).
  verificar: { status: 401, metodos: ['GET'], url: /^https:\/\/httpbin\.org\/bearer\/?$/ },
  // Exatamente 3 dicas, da mais vaga à mais clara. Só conceito: sem URL, host nem método pronto.
  dicas: [
    '...',
    '...',
    '...',
  ],
  // Contexto da fase, aberto no botão "Saiba mais": 2 ou 3 parágrafos curtos, sem a resposta.
  saibaMais: ['...', '...'],
  // Seção de estudos.html que o "Saiba mais" linka (um id de SECOES_ESTUDO, em js/estudos.js).
  estudo: 'http',
  // Passos que resolvem o desafio (2 ou mais).
  passoAPasso: [
    'Deixe o método em GET.',
    'Use a URL https://httpbin.org/bearer.',
    'Não coloque cabeçalho Authorization e envie.',
  ],
  altGato: 'Gato de óculos escuros barrado por um segurança', // texto alternativo do gato
},
```

### Os campos de `verificar`

| Campo | O que significa |
| --- | --- |
| `status` | Número do código que a resposta precisa ter, por exemplo `401`. |
| `metodos` | Lista dos métodos aceitos, em maiúsculas, por exemplo `['GET']` ou `['POST', 'PUT']`. |
| `url` | Expressão regular (RegExp, não texto) que a URL final precisa casar. É ela que impede o atalho: sem ela, o aluno poderia pedir `https://httpbin.org/status/401` e "acertar" sem entender nada. A URL chega já normalizada, sempre com `https://`. |
| `redirecionado` | Opcional. Use `true` quando o acerto depende de ter havido um redirecionamento (como no 302). O `fetch` segue o redirecionamento sozinho, então `status` passa a ser o código do destino, normalmente `200`. |

Quando o código bate mas o método ou a URL não, o site avisa que o aluno chegou lá por outro caminho e não conta o acerto.

### Antes de abrir o Pull Request

1. Teste a requisição no navegador, no site rodando localmente. A API precisa responder com CORS liberado, senão o navegador bloqueia a resposta.
2. Rode `npm test`. O teste `tests/desafios.test.js` confere o formato de todos os blocos: campos obrigatórios, 3 dicas, `verificar.url` como RegExp, métodos válidos, ids únicos e que a regra não aceita o atalho `/status/{código}`.
3. Se o nível for novo (3 ou mais), ele aparece como "Nível N" na trilha. Para dar um nome, acrescente-o em `niveis`, no arquivo da trilha (`js/trilhas/pedidos.js`).

Os cartões do laboratório ficam em `TEORIA`, no mesmo arquivo. Eles não têm verificação: só `id`, `codigo`, `titulo`, `cenario`, `url` e `altGato`.

## Como adicionar uma skin nova

As skins ficam em `js/skins.js`. Cada gato é desenhado a partir de uma grade de 24×24 pixels (`GRADE`) e vira um SVG com um `<rect>` por trecho de pixels iguais, sem imagens externas.

Uma skin é um objeto da lista `SKINS`:

```js
{
  id: 'nanquim',            // texto único; é o que fica salvo no progresso
  nome: 'Nanquim',          // aparece na escolha e no rótulo acessível
  descricao: 'Gato preto de óculos redondos ciano', // lido por leitores de tela
  padrao: 'liso',           // pelagem: 'liso', 'rajado', 'tricolor' ou 'siames' (veja PADROES)
  acessorio: 'oculos',      // null, 'chapeu', 'oculos', 'headset', 'laco' ou 'bone'
  cores: {
    pelo: '#3b3363',        // cor principal
    sombra: '#2a2447',      // listras, manchas e pontas
    claro: '#5a4f8c',       // barriga e focinho
    olho: '#ffd319', nariz: '#ff6b9a', orelha: '#ff8fb1',
    contorno: '#110a26',
    brilho: '#9d7bff',      // brilho neon em volta do gato (drop-shadow do CSS)
    acessorio: '#05d9e8',   // cor do acessório, se houver
  },
},
```

Todas as cores são hexadecimais de 6 dígitos (`#rrggbb`). Alguns campos só valem em certos casos: `fita` (chapéu), `aba` (boné), `mancha` (padrão `tricolor`) e `focinho` (cor própria do focinho, como na máscara do siamês).

Como o desenho funciona:

- O corpo é uma meia cabeça com tronco de 12 colunas (`METADE`), espelhada para formar a grade inteira, mais o rabo (`RABO`) e os brilhos dos olhos (`BRILHOS`). Cada letra é um tipo de pixel: `o` contorno, `f` pelo, `b` barriga e focinho, `i` dentro da orelha, `e` olho, `w` brilho do olho, `n` nariz, `c` bochecha e `m` boca. O ponto `.` é vazio.
- `pixelsDaSkin(skin, { digitando })` é a função pura que devolve a lista de pixels `{ x, y, cor, classe? }`, com `x` e `y` entre 0 e 23 e sem pixel repetido. `desenharSkin` só transforma essa lista em SVG no navegador. Com `digitando: true` ela desenha o gato hacker (headset, notebook e patas que digitam).
- Pelagens ficam em `PADROES`: cada uma decide, para cada pixel de pelo, se ele leva a cor `pelo`, a `sombra` ou outra. Acessórios ficam em `ACESSORIOS`: cada um é uma função que devolve os pixels desenhados por cima, em coordenadas da grade.

Para criar uma skin, acrescente o objeto no fim de `SKINS`: a página inicial, o topo e o desafio hacker usam a lista sozinhos. Se precisar de uma pelagem ou acessório novo, escreva a função em `PADROES` ou `ACESSORIOS` e use o nome dela no objeto.

O `tests/skins.test.js` valida as skins: ids únicos, nome, descrição e cores, pixels dentro da grade com cores hexadecimais e sem repetição (também na pose digitando), desenhos diferentes entre as skins e pelo menos 3 com acessório. Duas verificações fixam o número atual (exatamente 6 skins e 6 cores de pelo diferentes), então ao criar a sétima atualize esses números no teste, no mesmo Pull Request.

## Créditos das APIs

- [httpbin.org](https://httpbin.org/): rotas que devolvem o pedido, exigem token, redirecionam e respondem qualquer status.
- [JSONPlaceholder](https://jsonplaceholder.typicode.com/): API falsa de posts, usada no 404 e no 201.
- [HTTP Cats](https://http.cat/): a imagem do gato de cada código.

## Documentação

- [Especificação](docs/superpowers/specs/2026-11-28-request-cat-design.md)
- [Complemento da especificação: ajustes antes da entrega](docs/superpowers/specs/2026-11-28-request-cat-v1-ajustes-design.md)
- [Complemento da especificação: dicas, "Saiba mais", "Sobre o projeto" e página de estudos](docs/superpowers/specs/2026-11-28-request-cat-estudos-design.md)
- [Complemento da especificação: trilhas, Rota dos Pedidos nova e Oficina de Tags](docs/superpowers/specs/2026-11-28-request-cat-trilhas-design.md)
- [Complemento da especificação: progressão em fila, nomes das abas e gatos na trilha](docs/superpowers/specs/2026-11-29-request-cat-progressao-design.md)
- [Decisões de arquitetura (ADRs)](docs/adr/)
- [Como contribuir](CONTRIBUTING.md)
- [Histórico de mudanças](CHANGELOG.md)

## Licença

[MIT](LICENSE)
