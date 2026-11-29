# Request Cat: três trilhas (Rota dos Pedidos, Oficina de Tags e Toca do Hacker)

Complementa `2026-11-28-request-cat-design.md`, `2026-11-28-request-cat-v1-ajustes-design.md` e `2026-11-28-request-cat-estudos-design.md`. Onde divergem, vale este.

O pedido do autor veio em 28/11/2026, depois de testar a versão publicada no celular. A entrega é segunda, 30/11/2026, e a tag `v1.0.0` ainda não foi criada, então tudo entra na 1.0.0.

## 1. Por quê

O diferencial do projeto é ser **gamificado e educativo, para servir de exemplo em sala de aula**. Testando no celular, o autor achou três problemas:
- o formulário já abre com o método certo, o que entrega parte da resposta;
- falta um jeito de seguir para a próxima fase sem voltar à trilha;
- o jogo cobre só HTTP, enquanto a página de estudos também ensina HTML5, semântica, formulários e multimídia.

O autor quer, nesta ordem de prioridade:
1. os ajustes;
2. mais fases na trilha atual;
3. uma segunda trilha sobre os temas de HTML dos estudos;
4. se der tempo, uma trilha de CTF educativo.

**Sucesso** é cada uma das três trilhas ensinar um assunto. A Rota dos Pedidos ensina HTTP e cabeçalhos, a Oficina de Tags ensina HTML semântico e a Toca do Hacker ensina onde um site deixa informação à vista. Todas usam o mesmo sistema de estrelas, dicas e "Próxima fase", e funcionam bem no celular.

**Anti-objetivos:**
- cada trilha com a sua cópia da lógica de estrelas e ajuda;
- HTML do jogador executando script no site;
- flags que se acham só procurando no arquivo de dados;
- quebrar o que já funciona (progresso salvo, desafio hacker, acessibilidade).

**Ordem de entrega (prazo):** os blocos A, B e C (seções 3 a 5) são entregáveis independentes, nesta ordem. Cada um termina com testes passando e o site publicável. Se o tempo acabar, o bloco C (Toca) fica de fora sem prejuízo.

## 2. Abordagens consideradas

- **A, escolhida pelo autor: um motor de trilha só, com um arquivo de dados por trilha.**
  - Estrelas, dicas, passo a passo, "Saiba mais", níveis, "Próxima fase" e progresso ficam num lugar só.
  - Cada fase declara um `tipo`: `pedido` (a Rota de hoje), `escolha` e `codigo` (Oficina), `flag` (Toca).
- **B, descartada: uma tela separada por trilha, copiando a atual.** Triplica a lógica, e cada correção precisaria ser feita três vezes.

## 3. Bloco A: ajustes e a Rota dos Pedidos

### 3.1 Nomes
- A trilha atual passa a se chamar **"Rota dos Pedidos"**.
- Os níveis continuam "Nível 1 · O básico" e "Nível 2 · Na prática", e ganham o "Nível 3 · Cabeçalhos" (3.4).

### 3.2 Método em branco
- Ao abrir uma fase do tipo `pedido` ainda não concluída, o campo de método vem **sem método escolhido**: uma opção inicial "Escolha o método", com valor vazio.
- Enviar sem escolher mostra o erro de campo "Escolha um método." no padrão de erro de campo de hoje (`aria-invalid` e mensagem ligada ao campo).
- **Exceção:** o 200 continua abrindo com GET e a URL prontos, porque é o aquecimento (decisão anterior do projeto).
- Fase concluída (replay) abre com o pedido salvo, como hoje, e "Refazer" (↻) volta o método para o vazio.
- O laboratório não muda.

### 3.3 "Próxima fase ▶"
- Depois de um acerto, junto da conquista (estrelas e XP), aparece um botão **"Próxima fase ▶"**.
- Ele abre a próxima fase **liberada e ainda não concluída** da mesma trilha, na ordem da trilha.
- Se não houver nenhuma (trilha completa ou próximo nível bloqueado), o botão vira **"Voltar à trilha"**.
- No acerto, o foco continua onde está hoje. O botão é o próximo elemento focável depois da conquista.
- Vale para todos os tipos de fase e para as três trilhas.

### 3.4 Nível 3 · Cabeçalhos (5 fases novas)

O que este nível ensina: **os cabeçalhos do pedido mudam a resposta.** Os 5 códigos foram testados em 28/11:
- todos saem de rotas reais do httpbin.org;
- o pré-voo de CORS devolve `access-control-allow-headers` com `range`, `if-none-match`, `if-match` e `accept` para a origem `https://uarlibs.github.io`;
- um GET com `If-None-Match` voltou `304` com `access-control-allow-origin`.

| id | Como acerta (vai só no passo a passo) | Verificação |
|---|---|---|
| 206 | GET `https://httpbin.org/range/{n}` com `Range: bytes=0-3` | status 206, GET, URL `/range/\d+` |
| 416 | GET `/range/10` com `Range` além do fim (ex.: `bytes=50-60`) | status 416, GET, URL `/range/\d+` |
| 304 | GET `/etag/{x}` com `If-None-Match: {x}` | status 304, GET, URL `/etag/[^/]+` |
| 412 | GET `/etag/{x}` com `If-Match` diferente de `{x}` | status 412, GET, URL `/etag/[^/]+` |
| 406 | GET `/image` com `Accept: text/plain` | status 406, GET, URL `/image/?` |

- Cada fase tem objetivo, cenário, 3 dicas (regras da spec de estudos: sem `https://`, sem host, sem trecho da rota, sem o método como instrução), passo a passo, `saibaMais` (2 a 3 parágrafos), `estudo: 'http'` e `altGato`.
- **Gatos:** http.cat tem 206, 304, 406, 412 e 416. O construtor confere cada URL antes.
- **Riscos que o construtor confirma no navegador, não só no curl:**
  - o `fetch` entrega o **304** para a página quando o próprio script mandou `If-None-Match`, e não um 200 do cache;
  - a resposta 206 com corpo binário curto não quebra a exibição do corpo.
  - Se algum dos 5 não funcionar no navegador, ele sai do nível e isso vira uma decisão anotada.
- Para mandar cabeçalhos, o jogador usa o campo de cabeçalhos que já existe. Os cabeçalhos ficam em branco nessas fases (o método também, por 3.2).
- **Laboratório:** continua liberando ao concluir o Nível 2 e não bloqueia o Nível 3. O Nível 3 também libera ao concluir o Nível 2. No mapa (lista linear, como hoje), o nó do laboratório vem logo depois da seção do Nível 2 e antes da seção do Nível 3, e é nessa ordem que o teclado percorre.
- **Se uma das 5 falhar no navegador**, o Nível 3 sai com as que funcionam (no mínimo 3). Menos de 3 vira pergunta ao autor.
- **Quem já terminou tudo** vê o Nível 3 e as trilhas novas como não feitos. É o esperado, e o desafio hacker não muda.

## 4. Bloco B: motor de trilha e Oficina de Tags

### 4.1 Motor
- **Dados:** cada trilha é um módulo, com `{ id, nome, niveis: { [n]: nome }, fases: [...] }`:
  - `js/trilhas/pedidos.js`, que é o conteúdo atual de `DESAFIOS`, ou um reexport dele;
  - `js/trilhas/tags.js`;
  - `js/trilhas/toca.js`.
- **Ids:** os ids das fases são **únicos entre todas as trilhas**, porque o progresso continua uma tabela só em `concluidos`. Os ids atuais (`'200'`, `'404'`…) **não mudam**, para não perder o progresso salvo. As novas usam prefixo, como `tag-nav` ou `flag-fonte`.
- **Campos comuns de toda fase:** `id`, `tipo`, `nivel`, `titulo`, `objetivo`, `cenario`, `dicas` (3), `passoAPasso`, `saibaMais`, e `estudo` opcional.
  - O `selo` é o código HTTP na Rota, e um rótulo curto nas outras (ex.: `<nav>`, `🚩1`).
  - O gato da resposta só existe no tipo `pedido`.
- **Regras únicas para todas as trilhas:**
  - estrelas por ajuda (3 sem ajuda, 2 com dicas, 1 com passo a passo, vale a maior);
  - XP;
  - replay sem XP nem estrelas novas;
  - níveis liberados quando o nível anterior **da mesma trilha** está completo;
  - "Saiba mais" que não conta como ajuda;
  - "Próxima fase".
- **XP** é um total só, somado das três trilhas e mostrado no topo como hoje.
- **Desafio hacker:** a regra de "progresso vazio" continua sem fases concluídas e com 0 XP, contando as três trilhas.
- **Escolha de trilha:**
  - acima do mapa, três abas acessíveis (`role="tablist"`, setas do teclado): "Rota dos Pedidos", "Oficina de Tags" e "Toca do Hacker";
  - a aba escolhida fica salva no progresso (`trilha`);
  - "Jogar" na home abre a última trilha;
  - as três trilhas ficam liberadas desde o começo, porque são independentes;
  - o painel de boas-vindas da direita muda o texto conforme a trilha;
  - até o bloco C entrar, aparecem só duas abas.
- **Progresso antigo** (sem `trilha`) carrega normalmente: a aba fica na Rota dos Pedidos.
- **`resolvidos`** guarda, por tipo:
  - `pedido`: os campos do formulário, como hoje;
  - `codigo`: o texto digitado;
  - `escolha`: a opção escolhida;
  - `flag`: nada, porque abrir a fase concluída mostra só "Flag encontrada ✔".
  - A validação de `resolvidos` em `carregarProgresso` aceita esses formatos, e o que vier inválido é descartado sem quebrar o carregamento.

### 4.2 Tipos de fase da Oficina
- **`escolha`:**
  - 3 ou 4 opções num grupo de rádio acessível, mais o botão "Conferir";
  - a resposta errada mostra por que aquela opção não serve (um texto por opção) e deixa tentar de novo, sem perder estrelas;
  - a certa conta acerto.
- **`codigo`:**
  - uma caixa de texto (`<textarea>`, fonte mono, com rótulo) mais o botão "Conferir";
  - a caixa abre vazia ou com um código inicial (`inicial`). Nas fases de **consertar**, o código inicial vem cheio de problemas;
  - o jogo lê o texto com `DOMParser` (`text/html`), converte para uma **árvore simples** (`{ tag, atributos, filhos, texto }`) e aplica as **regras** da fase;
  - cada regra é `{ descricao, conferir(arvore) → boolean }`, e cada uma que falhar aparece numa lista "O que ainda falta";
  - acerto é todas as regras passarem.
  - A conversão da árvore e as regras são **funções puras**, testadas no Node com árvores montadas à mão. O `DOMParser` só roda no navegador.
- **Prévia:**
  - ao lado da caixa (abaixo dela no celular), um `<iframe sandbox>` **sem** `allow-scripts` e com `srcdoc` mostra como o trecho fica;
  - é atualizada ao clicar em "Conferir", e não a cada tecla;
  - o HTML do jogador **nunca** entra no DOM do app.

### 4.3 Fases da Oficina (proposta minha; o construtor pode ajustar textos e regras)

| Nível | id | Tipo | O que pede |
|---|---|---|---|
| 1 · Estrutura | `tag-nav` | escolha | Qual tag para o menu principal do site? (`nav`) |
| 1 | `tag-main` | escolha | Onde fica o conteúdo principal, que só existe uma vez por página? (`main`) |
| 1 | `tag-article` | escolha | Um post de blog que faz sentido sozinho? (`article`) |
| 1 | `tag-esqueleto` | codigo | Monte `header` (com `h1`), `nav`, `main` e `footer` |
| 1 | `tag-div-soup` | codigo (consertar) | Troque as `div class="topo/menu/conteudo/rodape"` pelas tags semânticas |
| 2 · Formulários | `tag-label` | codigo | Campo de e-mail obrigatório com `label` ligado por `for`/`id`, `type="email"` e `required` |
| 2 | `tag-tipo-data` | escolha | Qual `type` para a data de nascimento? (`date`) |
| 2 | `tag-fieldset` | codigo (consertar) | Grupo de rádios sem rótulo: precisa de `fieldset` + `legend` e um `label` por rádio |
| 3 · Multimídia | `tag-alt` | codigo (consertar) | Imagens sem `alt`: toda `img` precisa de `alt` (a decorativa pode ter `alt=""`) |
| 3 | `tag-figure` | codigo | Imagem com legenda: `figure` > `img[alt]` + `figcaption` |
| 3 | `tag-video` | codigo | `video` com `controls` e `track kind="captions"` |

- Cada fase tem 3 dicas (sem dar o código pronto), passo a passo (aqui pode dar o código), `saibaMais` e `estudo`, apontando para `semantica`, `formularios` ou `multimidia`.
- As imagens dos exemplos usam um gato do http.cat por URL. Nenhum arquivo de mídia novo entra no repositório. Na fase do `video`, o `src` pode ser um nome fictício, porque a regra confere só a estrutura.

## 5. Bloco C: Toca do Hacker (CTF educativo, se der tempo)

### 5.1 Níveis e tipo `flag`
- Dois níveis, liberados em ordem: **"Nível 1 · Olhe com atenção"** (`flag-fonte`, `flag-escondida`, `flag-base64`) e **"Nível 2 · Ferramentas do navegador"** (`flag-console`, `flag-armazenamento`, `flag-rede`, `flag-cadeado`).
- O formato é `miau{...}`. O jogador digita a flag num campo com rótulo e clica em "Conferir".
- A conferência compara o **SHA-256** (hex) do texto digitado, sem espaços nas pontas, com o `hash` da fase, usando `crypto.subtle.digest`. **A flag em texto puro não fica no arquivo de dados.**
- Flag errada mostra "Essa não é a flag" e deixa tentar de novo.
- Dicas, passo a passo e estrelas funcionam como nas outras trilhas. Aqui o passo a passo diz **onde** olhar e como, mas não traz a flag.
- O `saibaMais` de cada fase tem a lição de **defesa** (o que um site de verdade não deve deixar exposto).

### 5.2 Fases (aprovadas pelo autor)

| id | Onde a flag está | Lição |
|---|---|---|
| `flag-fonte` | comentário HTML no `index.html` | o código-fonte (Ctrl+U) é público |
| `flag-console` | um `console.log` quando a fase abre | o console mostra o que o site imprime |
| `flag-escondida` | elemento com `display: none` no cartão da fase | esconder com CSS não protege nada |
| `flag-armazenamento` | metade no localStorage (chave `request-cat:flag`), metade num cookie (`flag2`), gravadas ao abrir a fase | tudo que o site guarda no navegador fica à vista |
| `flag-base64` | um texto em Base64 no enunciado | codificar não é criptografar |
| `flag-rede` | resposta de um arquivo estático do próprio site (`ctf/segredo.json`), buscado em silêncio quando a fase abre | a aba Rede mostra todo pedido que a página faz |
| `flag-cadeado` | um "cadeado" com senha conferida em JavaScript (`js/ctf.js`); a senha certa revela a flag | validação só no navegador não protege nada |

- A fase 6 da lista aprovada era um "cabeçalho de resposta". Troquei pela aba Rede (`flag-rede`), porque o GitHub Pages não deixa configurar cabeçalhos e, no httpbin, a flag teria que ir na própria URL. A lição é a mesma: o DevTools mostra tudo que o site recebe.
- A chave `request-cat:flag` e o cookie **não interferem** no desafio hacker, que olha só `request-cat:progresso`. Se o jogador apagar tudo, a fase grava de novo ao abrir.
- **Onde a flag aparece em texto:**
  - Ela só aparece em texto puro onde a lição manda olhar: o comentário do `index.html`, o elemento escondido, o `ctf/segredo.json`.
  - Nas fases em que a lição não é "ler o arquivo" (console, armazenamento, base64, cadeado), o código monta a flag em partes ou a guarda codificada. Assim, procurar `miau{` no repositório não resolve a trilha inteira.
  - No cadeado, a flag é derivada da senha (ex.: `miau{` + senha + `}`), e a senha fica em Base64 no `js/ctf.js`.
  - O arquivo de dados guarda só os hashes.
- Um teste confere que o hash de cada fase é o SHA-256 da flag do lugar certo: lê o arquivo, extrai ou monta a flag e calcula o hash no Node.

## 6. Restrições que continuam valendo

- Vanilla, sem build, sem dependências novas. `node --test` continua (Node 24 tem `crypto.subtle`).
- No app, o DOM é montado com `el()`, sem `innerHTML`. O HTML do jogador só vai para o `srcdoc` do iframe com sandbox.
- Contraste de pelo menos 4,5:1, com cores novas como token e no teste; `prefers-reduced-motion`; teclado; foco visível; funciona em 320px.
- Dicas e `saibaMais` passam pelo `semResposta` (helper de teste em `tests/regras.js`).
  - Na Oficina e na Toca, cada fase declara as suas palavras proibidas.
  - Na Oficina, é a tag-resposta **com sinal de tag**: `<nav`, `<main`, `type="date"`. Assim, "navegação" e outras palavras do conceito podem aparecer.
  - Na Toca, a flag e o seu miolo.
  - O `saibaMais` explica o conceito sem escrever a resposta nesse formato.
  - O passo a passo pode dar a resposta.
- Textos em pt-BR, sem "provoque"/"provocou" e sem o nome do autor. As mensagens citam "código de status" pelo nome, como na mudança anterior.
- README, CONTRIBUTING (como criar uma fase de cada tipo), CHANGELOG (1.0.0) e uma ADR nova para o motor de trilhas.
- Uma branch e um PR por tarefa. Branches em sequência; o autor faz os merges na ordem.

## 7. Fora do escopo

Ranking, contas, backend, editor com destaque de sintaxe, CTF com servidor próprio, trilha de HTTPS ou cliente-servidor (o conteúdo já está nos estudos).

## 8. Decisões minhas (podem ser revistas)

- O 200 continua abrindo pronto (aquecimento). As outras fases de pedido abrem com o método em branco, **inclusive o 405**.
- Sem próxima fase, "Próxima fase" vira "Voltar à trilha".
- O laboratório fica entre o Nível 2 e o Nível 3 e não bloqueia o Nível 3.
- Os ids antigos não mudam. Os novos têm prefixo por trilha.
- As três trilhas ficam liberadas desde o começo. A aba escolhida fica salva.
- Na Oficina, resposta errada não custa estrela. Só a ajuda custa.
- A prévia atualiza ao clicar em "Conferir", não a cada tecla.
- As 11 fases da Oficina da tabela 4.3 são proposta minha.
- Na Toca, a fase "cabeçalho de resposta" virou "aba Rede" (5.2).
- As flags são guardadas como SHA-256. Fase de flag concluída não guarda a flag.
- A Toca tem dois níveis em ordem: "Olhe com atenção" e "Ferramentas do navegador".
- As flags fora do lugar da lição ficam montadas ou codificadas, para um grep não resolver a trilha.
- As palavras proibidas da Oficina têm sinal de tag (`<nav`), para não barrar "navegação".
- Se uma fase do Nível 3 falhar no navegador, o nível sai com as outras (no mínimo 3).
