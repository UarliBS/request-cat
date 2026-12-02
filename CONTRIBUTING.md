# Como contribuir

## Branches e Pull Requests

- A `main` é protegida: nada de commit direto (exceto o commit inicial).
- Crie uma branch a partir da `main`. O nome depende da fase do projeto:
  - **Construção inicial (até a v1.0.0):** `tarefa/N-nome-curto`, por exemplo `tarefa/1-desafios-e-verificacao`.
  - **Depois da v1.0.0:** `feat/<nome>`, `fix/<nome>` ou `docs/<nome>`, por exemplo `feat/desafio-429`.
- Nos dois casos, abra um Pull Request para a `main` no github.com, preenchendo o modelo de PR.
- O check "testes" do CI precisa estar verde (`npm test`).
- No Windows, o `.gitattributes` mantém os arquivos com fim de linha LF (`* text=auto eol=lf`), mesmo com `core.autocrlf=true`. Vários testes leem o código-fonte e esperam LF. Se o `npm test` falhar só na sua máquina logo depois de clonar ou atualizar, rode `git rm -r --cached . -q` e `git reset --hard` (com a árvore limpa) para regravar a cópia local.
- Quem mantém o projeto faz o merge no github.com.

## Commits

Use [Conventional Commits](https://www.conventionalcommits.org/pt-br/), em português:

```
feat: adiciona desafio 429
fix: corrige mensagem de tempo limite
docs: atualiza README
chore: ajusta workflow
```

## Como adicionar um desafio

Os desafios da Rota dos Pedidos são dados em `js/desafios.js` (para os outros tipos de fase e para trilhas novas, veja as seções abaixo). O guia completo, com um bloco comentado e o significado de cada campo de `verificar`, está no README, em [Como adicionar um desafio novo](README.md#como-adicionar-um-desafio-novo).

Resumo:

1. Copie um bloco da lista `DESAFIOS` e troque os campos.
2. Teste a requisição no site rodando localmente (`python -m http.server 8000`).
3. Rode `npm test`: o teste de dados confere o formato de todos os blocos.
4. Abra o Pull Request, por exemplo na branch `feat/desafio-429`.

Todo desafio com verificação também precisa de:

- **`saibaMais`:** lista de 2 ou 3 parágrafos curtos, abertos no botão "Saiba mais". É contexto (o que significa, onde aparece, um exemplo), não a solução.
- **`estudo`:** o id da seção de `estudos.html` que o "Saiba mais" linka. Precisa estar em `SECOES_ESTUDO`, no `js/estudos.js`.
- **Dicas só de conceito:** exatamente 3, da mais vaga à mais clara, sem URL, sem host e sem o método pronto como instrução. O nome de um método só pode aparecer quando ele é o conceito ensinado. O guarda `semResposta`, em `tests/regras.js`, barra `https://`, o host, a URL da fase e trechos da rota; para um desafio novo, acrescente as palavras da rota em `PROIBIDAS`. O resto fica com a revisão humana.

## Como criar uma fase de cada tipo

Toda fase é um objeto com os campos comuns `id`, `tipo`, `nivel`, `titulo`, `objetivo`, `cenario`, `dicas` (exatamente 3, só de conceito), `passoAPasso` (2 ou mais), `saibaMais` (2 ou 3 parágrafos) e `estudo` (id de `SECOES_ESTUDO`). O campo `selo` (texto curto, opcional) aparece no nó da trilha. O `tipo` decide o resto. O motor (`js/trilhas/index.js`) trata `pedido`, `escolha` e `codigo`. O `id` precisa ser único entre **todas** as trilhas, porque o progresso guarda as estrelas numa tabela só.

### `pedido` (Rota dos Pedidos)

O aluno monta uma requisição de verdade. É o bloco de `DESAFIOS` descrito no README, em [Como adicionar um desafio novo](README.md#como-adicionar-um-desafio-novo): `codigo`, `inicial` (com `metodo: ''` para o aluno escolher o método), `verificar`, `altGato` e os demais campos. O que fica salvo no progresso é o pedido que resolveu.

### `escolha`

O aluno escolhe uma opção e clica em "Conferir". Campos próprios:

- `pergunta`: a pergunta que vira a legenda do grupo de opções.
- `opcoes`: 3 ou 4 itens `{ valor, texto, explicacao }`. **Toda opção tem explicação**, a certa e as erradas: a errada diz por que aquela opção não serve, e o aluno pode tentar de novo sem perder estrelas (só a ajuda custa).
- `resposta`: o `valor` da opção certa.

Fica salvo `{ opcao }`. Exemplo completo: `tag-nav`, em `js/trilhas/tags.js`.

### `codigo`

O aluno escreve ou conserta um trecho de HTML. Campos próprios:

- `rotulo`: o rótulo da caixa de texto.
- `inicial`: o HTML que já vem na caixa (opcional; use nas fases de "consertar").
- `regras`: lista de `{ descricao, conferir }`. A `descricao` é o que aparece em "O que ainda falta" quando a regra falha; `conferir(arvore)` devolve `true` ou `false` (se lançar erro, conta como falha).
- `solucao`: o HTML completo. O motor não lê esse campo: os testes o usam para provar que as regras aceitam a solução, e o passo a passo o mostra via `comSolucao`.

A `arvore` é a árvore simples de `js/fases/arvore.js` (`{ tag, atributos, filhos, texto }`). Os ajudantes puros são `todos(arvore, tag)`, `primeiro(arvore, tag)`, `temAtributo(no, nome)`, `dentroDe(arvore, tagFilho, tagPai)` e `porId(arvore, id)`. Cuidados ao escrever regras:

- **Texto visível:** a árvore começa no `<html>`, e o `texto` de cada nó é o `textContent`, que inclui o conteúdo do `<head>` (como o `<title>`). Uma regra sobre o texto que o aluno vê deve olhar dentro de `primeiro(a, 'body')`, não da raiz.
- **Várias formas certas:** aceite todas as formas válidas (por exemplo, `for` ligado ao `id` **ou** o campo dentro do `<label>`) e não exija a ordem nem o texto exatos.
- **Descrição clara:** quem lê "O que ainda falta" tem de entender o que fazer sem ver a regra.

Fica salvo `{ codigo }`, o último HTML que acertou. O HTML do aluno nunca entra no DOM do app: veja a segurança da prévia na [ADR 0008](docs/adr/0008-motor-de-trilhas.md).

### Guarda de respostas e testes de dados

- **`PROIBIDAS`, em `tests/regras.js`:** acrescente uma entrada com o `id` da fase. Nas fases de HTML, escreva a resposta **em forma de tag ou de atributo** (`'<nav'`, `'type="date"'`, `'for="'`): isso barra a entrega da resposta sem proibir a palavra do conceito ("navegação", "rodapé") nas dicas.
- **Testes de dados:** a fase entra sozinha nos testes de formato (`tests/trilhas.test.js` e `tests/fases.test.js`). Nas fases da Oficina de Tags, acrescente em `tests/oficina.test.js` uma solução que passa e pelo menos um erro típico que falha, e confira que o `inicial` de uma fase de consertar **não** passa.

## Como adicionar uma trilha nova

1. Crie `js/trilhas/<nome>.js` exportando `{ id, nome, rotuloAba, exige, niveis, fases, boasVindas }`: `rotuloAba` é o texto curto da aba ("Trilha 3"), `exige` (opcional) é o id da trilha que precisa estar completa para esta abrir (sem ele, vale a anterior de `TRILHAS`), `niveis` é `{ 1: 'Nível 1 · ...', 2: '...' }` e `boasVindas` é `{ titulo, paragrafos }`. As fases abrem em fila, na ordem de `fases`.
2. Nos ids das fases use um **prefixo da trilha** (como `tag-` na Oficina), porque os ids são únicos entre todas as trilhas.
3. Importe a trilha em `js/trilhas/index.js` e acrescente-a em `TRILHAS`: a ordem da lista é a ordem das abas, e a primeira é a padrão.
4. Se a trilha precisar de um tipo de fase novo, crie o módulo em `js/fases/`, acrescente o tipo em `TIPOS` e trate-o em `js/main.js` e em `js/progresso.js` (como o resolvido desse tipo é validado e guardado).
5. Acrescente as entradas em `PROIBIDAS` (`tests/regras.js`) e rode `npm test`.
6. Cada módulo novo (a trilha, um tipo de fase) ganha a sua entrada no import map de `index.html` (veja "Versão dos módulos"); o `tests/modulos.test.js` avisa se faltar.

## Gatos dos níveis e a fila

- Cada nível do mapa ganha um gato decorativo vindo de `gatoDoNivel(indice)` em `js/tela.js` (skin `SKINS[indice % SKINS.length]`, lado alternando). O `indice` conta só os níveis da trilha, sem o laboratório. Ao mexer no CSS (`.trilha__gato`), mantenha `aria-hidden`, posição absoluta (sem empurrar os nós), sem rolagem horizontal a 320px e a animação desligada em `prefers-reduced-motion`.
- A fila de liberação mora em `js/progresso.js`: `faseLiberada` (uma fase abre quando a anterior está concluída) e `trilhaLiberada` (a trilha abre quando a `trilhaExigida`, a de `exige` ou a anterior de `TRILHAS`, está completa). Não duplique essa regra na tela: o aviso da trilha bloqueada também usa `trilhaExigida`.

## Som e volume

- Todo som (efeitos, trilhas em laço e sirene) passa pelo ganho mestre de `criarSons`, em `js/sons.js`; nenhuma nota vai direto ao `destination`. O teto de 0,15 por nota é o 100%: o volume mestre vai de 0 a 1, então nada fica mais alto do que antes.
- `definirVolume(v)` limita a 0–1 e faz uma rampa curta (~30 ms) no ganho mestre: muda o que está tocando sem reiniciar a trilha. Silenciar (`alternar()`) continua parando os laços.
- O painel (`painelVolume`, em `js/volume.js`) não guarda estado: ele chama `aoMudarVolume`/`aoAlternar`, a regra pura `proximoSom` decide (volume 0 silencia, subir a partir de 0 reativa) e `aplicarSom`, em `js/main.js`, aplica nos sons, grava no progresso (`som` e `volume`, pela trava de salvamento) e atualiza os dois painéis. Ao criar outro controle de som, use o mesmo caminho.
- O modo vem da media query `CONSULTA_MOUSE` (`(hover: hover) and (pointer: fine)`) e acompanha as mudanças dela:
  - **mouse:** o botão é um liga/desliga (`aria-pressed`; clique, Enter e Espaço chamam `aoAlternar`). Passar o mouse (ou o foco do teclado, `:focus-visible`) mostra só o controle, sem o Silenciar e sem mover o foco; ele fica aberto com o mouse no botão ou no controle e fecha `ESPERA_FECHAR` (300 ms) depois de sair dos dois (WCAG 1.4.13);
  - **toque:** o botão abre e fecha o painel completo (`aria-expanded`), com o Silenciar.
  - No modo mouse, um toque com o dedo ou a caneta (`acaoDoClique`, pelo `pointerType` do clique) também abre o painel completo: em notebooks com tela de toque, o controle fica ao alcance do dedo.
- O painel não é um diálogo: não prende o foco, fecha com Esc (o foco que estava no controle volta ao botão), com clique fora e com o foco saindo. Os ouvintes do documento (Esc e clique fora) só existem com ele aberto; `pararTrilha` chama `destruir()` no da contagem (fecha e solta também o ouvinte da media query). O Esc só é segurado quando é do painel (`segurarEsc`): aberto só pelo mouse, com o foco num campo de código, o painel fecha e o Esc segue para o campo. Dentro da contagem o Esc fecha só o painel: o painel segura a tecla e o `cancel` do `#dialogo` confere `painelSom.aberto()` antes de encerrar o desafio.
- O clique de confirmação do volume passa por `criarLimitador(150)`: segurar a seta não repete o som a cada passo.

## Ajudas de edição dos campos de código

- `js/editor.js` liga as ajudas a um `<textarea>` com `ligarEditor(campo, { modo })`, em três modos: `cabecalhos`, `json` (corpo da Rota) e `html` (Oficina). A tabela do que cada modo faz está na [spec](docs/superpowers/specs/2026-12-03-request-cat-editor-design.md).
- A regra mora no núcleo puro `aoTeclar({ texto, inicio, fim }, tecla, { modo, shift })`, que devolve o novo estado ou `null` (o navegador cuida da tecla). Teste regra nova em `tests/editor.test.js`, com o cursor marcado por `|`.
- **Sem lista de sugestões** e sem completar nomes de tag ou de cabeçalho: várias fases ensinam justamente qual usar. Fechar uma tag que o aluno já digitou pode.
- A casca aplica só o trecho que mudou com `execCommand('insertText')` (o Ctrl+Z continua funcionando) e, sem ele, `setRangeText` + `input`. A tecla e o fechamento automático vão em dois passos, para o primeiro Ctrl+Z tirar só o fechamento. Nada é interceptado durante composição (IME), com `key === 'Unidentified'` ou `keyCode` 229 (teclados virtuais do celular) nem com Ctrl, Alt ou Meta (só o AltGr passa); por isso, no celular e com o `{`/`[` do Option no Mac, as ajudas ficam desligadas e o campo funciona normalmente.
- Digitar o fechamento à mão não pode duplicar: `</` aproveita o `</nome>` que já está à direita (ou na linha de baixo, a partir de uma linha em branco), mas só quando esse fechamento é mesmo da tag (com `<div><div>x|</div>` o `</div>` da direita é da de fora e um novo entra; o mesmo vale para o `>` não repetir). O `nome>` que o jogador digita depois de um `</` completado é engolido (o `eco` do núcleo); se vier uma letra diferente no meio, o que foi engolido volta como texto antes dela. O `>` só fecha a tag no fim do texto ou antes de espaço ou de `<` (consertar `<h1>` para `<h2>` não fecha nada). Aspas só pulam a da direita quando fecham um texto aberto na linha.
- Limites conhecidos (sem análise completa de HTML): dentro de `<script>`/`<style>` o `</` completa a tag aberta mais recente, e `x<y` seguido de `>` no texto é lido como tag. `)`, `]` e `}` pulam o fechamento da direita mesmo que ele tenha sido digitado à mão.
- Sem prender o teclado: nos modos com Tab, Esc solta o campo e o Tab seguinte sai. O aviso de teclado entra por `aria-describedby`; para mexer nesse atributo use `somarDescricao`/`tirarDescricao` de `js/dom.js`, que não apagam os ids que já estão lá.

## Versão dos módulos

O GitHub Pages deixa cada arquivo no cache por 10 minutos. Para o navegador não misturar um módulo novo com um antigo depois de uma atualização, todos saem com a mesma versão na URL (`?v=`):

- `index.html` tem um import map com **todos** os módulos de `js/` que o `js/main.js` carrega (inclusive `js/trilhas/` e `js/fases/`), cada um apontando para `./js/<arquivo>.js?v=<versão>`, e o `src` do `js/main.js` já sai com `?v=`;
- `estudos.html` carrega `js/estudos.js?v=<versão>` (ele não importa nada, então não precisa de import map);
- a versão é a do `package.json`. **A cada versão publicada**, troque o `version` do `package.json` e todos os `?v=` dos dois HTML; o `tests/modulos.test.js` confere que nenhum módulo ficou de fora ou com outra versão.

Se mesmo assim os módulos não carregarem, um script pequeno no `<head>` de `index.html` troca o "Carregando" por "O jogo não carregou. Recarregue a página (no computador, Ctrl+Shift+R).". Ele é a exceção à regra do `el()`: roda antes dos módulos e só usa `textContent`.

## Como adicionar uma seção nos estudos

A página `estudos.html` é HTML escrito à mão. Para uma seção nova:

1. Acrescente um `<section id="meu-tema" class="estudo" aria-labelledby="t-meu-tema">` com um `<h2 id="t-meu-tema">` dentro do `<article>`, na posição desejada.
2. Acrescente o link `<a href="#meu-tema">` no sumário (`<nav aria-label="Sumário">`), na mesma ordem.
3. Acrescente `'meu-tema'` em `SECOES_ESTUDO`, no `js/estudos.js`: é a lista que o destaque do sumário usa.
4. Mantenha o conteúdo em HTML estático (nada que dependa de JS para aparecer), com `alt` nas imagens e links relativos.

## Como adicionar um desafio hacker

Os desafios do Modo hacker (na tela, o botão "Mini desafios" do rodapé e a lista "Gato hacker") moram em `DESAFIOS_HACKER`, em `js/hacker.js`. Cada item tem:

- `id` (único; os mini desafios também entram em `IDS_MINI_DESAFIOS`), `nome`, `falha`, `missao` e `tempo` (segundos);
- `tipo`: `'storage'` (o motor chama `venceu(storage)` a cada 500 ms; leia o progresso com `carregarProgresso`, nunca o JSON cru) ou `'resposta'` (o jogador digita e o motor compara com `resposta`, aparada);
- `restaurar`: `true` nos desafios que mexem no storage (o progresso da memória é gravado de novo no fim, por qualquer caminho) e `false` nos de resposta. Só o reinício apaga de verdade;
- `licao`: `explorou` e `projetoReal` (e, opcional, `estudo` com o id de uma seção de `estudos.html`).

Limites de texto (conferidos em `tests/hacker.test.js`): `falha` com uma frase e até 70 caracteres, sem quebra de linha; `missao` com até 2 frases; `explorou` e `projetoReal` com até 3 frases cada. Não revele a resposta na missão nem na lição.

Onde plantar o segredo: em `js/modo-hacker.js`, no código que o navegador baixa, com um comentário dizendo que está errado de propósito (como `abrirCofre`, `API_KEY` e `SEGREDO_BASE64`), ou no HTML do diálogo (como o `display: none` do `escondido`). Os segredos são sempre falsos. Se o desafio tem terminal próprio, acrescente o texto em `TERMINAL_HACKER`.

Testes a acrescentar: em `tests/hacker.test.js`, o formato do item (campos, ids únicos, limites de texto) e o `venceu` ou a `resposta` certa e errada; em `tests/modo-hacker.test.js`, que o storage é restaurado. Se criar um módulo novo em `js/`, ponha-o no import map de `index.html` (veja "Versão dos módulos"; o `tests/modulos.test.js` confere).

**Todo loop precisa ser parado.** O cronômetro e a trilha sorteada (`sortearTrilha`, em `js/hacker.js`, entre espião, perseguição e infiltração, tocada por `comecarTrilha`) terminam por `pararTrilha`/`encerrarDesafio`, em `js/main.js`, em todo caminho de saída (vitória, derrota, desistência, Esc, `pagehide`). O som passa sempre por `aplicarSom({ ligado, volume })`, a função única dos dois painéis de volume (o do topo e o da contagem). O giroflex é só uma animação CSS e some junto com o conteúdo do diálogo. Ao criar um caminho novo, chame `encerrarDesafio()`.

**Minimizar não encerra.** O estado da tela vem de `estadoTela(atual, evento)`, em `js/modo-hacker.js` (`'aberta'`, `'minimizada'` ou `'fim'`). Fechar o `<dialog>` encerra o desafio, então `minimizar()` liga a flag `minimizando` antes do `dialogo.close()`, e o handler de `close` a lê e sai sem chamar `encerrarDesafio`. Nenhum outro caminho deve ligar essa flag. Todo fim de cronômetro novo (vitória ou derrota) chama `mostrarFim(evento)`, que tira a contagem flutuante e reabre o diálogo se ele estava minimizado.

## Como adicionar uma skin

As skins ficam em `js/skins.js`. O passo a passo, com os campos de cada skin e a convenção da grade de pixels, está no README, em [Como adicionar uma skin nova](README.md#como-adicionar-uma-skin-nova). Rode `npm test`: o `tests/skins.test.js` valida o formato (e fixa o número de skins, que precisa ser atualizado junto).

## Como registrar um ADR

1. Copie `docs/adr/0000-modelo.md` para `docs/adr/NNNN-titulo-curto.md`, com o próximo número.
2. Preencha as seções (Contexto, Decisão, Alternativas consideradas, Consequências).
3. Se a decisão substituir outra, marque a antiga como "Substituído por NNNN".
4. Cite o ADR no Pull Request.
