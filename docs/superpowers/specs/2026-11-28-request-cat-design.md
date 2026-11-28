# Request Cat: treino prático de códigos HTTP (documento do projeto)

> Data: 28/11/2026 · Entrega da faculdade: **segunda, 30/11/2026**
> Nome escolhido: **Request Cat**.

## 1. Intenção e por quê

Um site em que o aluno **aprende os códigos de status HTTP provocando cada um deles de verdade**. Cada código vira um desafio: o aluno monta a requisição, o servidor responde com aquele código, e o site confirma o acerto e mostra o gato correspondente da http.cat.

O site atende a dois objetivos:

1. **Trabalho prático da disciplina de Frontend** (3,0 pontos). O site precisa cumprir todos os requisitos do enunciado (seção 4).
2. **Ser útil de verdade**: a ideia é que o professor use o site com outras turmas. Por isso o conteúdo precisa ser fácil de ampliar e o site precisa funcionar bem num laboratório com muitos alunos.

O diferencial é o visual: **bonito, animado, com clima de jogo retrô e efeitos sonoros**, com o jeito de usar inspirado no Duolingo.

## 2. Objetivos, fora do escopo e o que seria um fracasso

**Objetivos (primeira versão, até 30/11)**
- Uma trilha de fases com **6 desafios reais** (níveis 1 e 2) e um **laboratório de teoria** com 3 códigos (nível 3).
- Cada desafio com três modos de ajuda à escolha do aluno: **sem ajuda**, **dicas** (liberadas uma a uma) e **passo a passo**.
- Um formulário no próprio site para montar a requisição: método, URL e, quando o desafio pedir, cabeçalho e corpo.
- Depois de cada envio, o site mostra o `fetch` e o `curl` equivalentes, para quem quiser repetir na própria IDE ou no terminal.
- O progresso fica salvo no navegador do aluno (`localStorage`).
- Animações e sons 8-bit, com o som **desligado por padrão**.
- Publicado no GitHub Pages.

**Fora do escopo agora (ficam para depois da entrega)**
- A área de CTF (desafios de corrigir código).
- Colar um `curl`/`fetch` feito fora do site para o site verificar.
- Login, progresso por aluno visto pelo professor, ranking. Tudo isso exige um servidor ou banco de dados (Firebase/Supabase), e o GitHub Pages não oferece isso.
- Música de fundo.

**O que seria um fracasso, mesmo funcionando**
- Ficar bonito mas difícil de ler, ou reprovar no contraste. Acessibilidade conta nota.
- Ficar complexo a ponto de não terminar até segunda. Na dúvida, menos desafios e bem acabados.
- Uma sala cheia de bipes ao mesmo tempo, por isso o som começa desligado.
- Desafios "falsos", em que o aluno só digita o número do código. Sempre que existir uma rota que reage de verdade, o cenário precisa ser real.

## 3. Restrições

- Site estático no **GitHub Pages**, sem servidor próprio. O aluno vê todo o código no navegador, e isso é aceitável porque é um ambiente de treino, sem nota.
- O código fica num repositório público no GitHub. A dona ou o dono do projeto já tem conta.
- Prazo de cerca de 2 dias.
- O enunciado exige: HTML5 semântico, Flexbox/Grid, site responsivo (celular e computador), JS ES6+ com **módulos**, arrow functions e manipulação do DOM, `fetch` com **async/await**, **tratamento de erro** e **indicador de carregamento**, contraste adequado, `alt` nas imagens, versionamento com Git e deploy.

## 4. Como cada requisito da nota é atendido

| Critério (pontos) | Onde aparece |
|---|---|
| Interface e responsividade (0,8) | Tags semânticas (`header`, `main`, `nav`, `section`, `article`, `footer`); layout em Grid e Flexbox; a trilha e o desafio se adaptam a celular e computador |
| Lógica e DOM (0,7) | Módulos ES6, arrow functions, eventos nos botões e formulário, tela atualizada pelo JS (trilha, dicas, resultado) |
| Consumo da API (1,0) | `fetch` + `async/await` em httpbin.org e JSONPlaceholder; resposta exibida (status, cabeçalhos, corpo); gato da http.cat; estado de carregamento; tratamento de erros (ver 6.4) |
| Ferramentas e deploy (0,5) | Repositório Git com commits ao longo do trabalho; GitHub Pages |

## 5. Abordagens consideradas

1. **HTML, CSS e JS puros com módulos nativos do navegador, sem ferramentas extras** ✅ *escolhida*
   - Nada para instalar e deploy direto no GitHub Pages.
   - A manipulação do DOM fica à vista, o que é bom para a nota.
   - Pode receber o Vite depois sem reescrever nada, se o projeto crescer.
2. **O mesmo com o Vite.** Traz conforto no desenvolvimento, mas exige o Node e configuração extra de deploy. Com o prazo curto, o risco não compensa.
3. **React.** Descartado. Esconde a manipulação do DOM, que vale nota, e é complexo demais para o tamanho do projeto.

**Escolha:** a opção 1. Ela foi escolhida depois de confirmar que não limita a continuação do projeto: o limite real vem do GitHub Pages não ter servidor, e isso vale para qualquer uma das três.

## 6. O que já foi decidido

### 6.1 APIs (todas testadas em 28/11, todas liberam acesso direto do navegador)

- **httpbin.org**: responde com o código real e tem rotas que reagem ao que você envia.
- **JSONPlaceholder** (`jsonplaceholder.typicode.com`): simula criar e buscar posts.
- **http.cat**: imagem do gato de cada código (`https://http.cat/{código}`), usada numa `<img>` com `alt` descritivo. **Atenção:** a http.cat sempre responde 200 com uma imagem, então ela ilustra o resultado mas não é a fonte do código de status.

### 6.2 Desafios da primeira versão

| Nível | Código | O aluno precisa... | Requisição que resolve | Como o site verifica |
|---|---|---|---|---|
| 1 · O básico | 200 OK | fazer uma requisição GET que dá certo | `GET httpbin.org/get` | `status === 200` |
| 1 | 404 Not Found | pedir um recurso que não existe | `GET jsonplaceholder…/posts/99999` | `status === 404` |
| 1 | 201 Created | criar um post | `POST jsonplaceholder…/posts` com corpo JSON | `status === 201` |
| 2 · Na prática | 405 Method Not Allowed | usar o método errado numa rota | `POST httpbin.org/get` | `status === 405` |
| 2 | 401 Unauthorized | acessar uma rota protegida sem token | `GET httpbin.org/bearer` sem `Authorization` | `status === 401` |
| 2 | 302 Found | seguir um redirecionamento | `GET httpbin.org/redirect-to?url=/get` | `response.redirected === true` (ver nota) |
| 3 · Teoria | 418, 500, 503 | estudar o cenário e ver o código acontecer | `GET httpbin.org/status/{código}` | `status === código` |

- **Nota sobre o 302:** o `fetch` do navegador segue redirecionamentos sozinho e não deixa o JS ver o 302. O site confere então que **houve** um redirecionamento (`response.redirected`) e explica isso ao aluno, o que também é uma lição útil.
- **Nota sobre o 401:** usar `/bearer` e não `/basic-auth`, porque `/basic-auth` pode fazer o navegador abrir uma janela de login nativa.
- Um desafio já concluído pode ser jogado de novo.

**A verificação confere o caminho, não só o código.** Cada desafio em `desafios.js` guarda, além do código esperado, o **método** exigido e um **padrão de URL** (domínio + caminho) aceito. Exemplo:

```js
{
  id: "405", nivel: 2, titulo: "Método errado",
  objetivo: "Faça o servidor recusar o método.",
  verificar: { status: 405, metodo: "POST", url: /^https:\/\/httpbin\.org\/get\/?$/ },
  dicas: ["...", "...", "..."], passoAPasso: ["...", "..."],
}
```

- Se o status bater mas o caminho não (por exemplo `httpbin.org/status/404` no desafio 404), o site mostra: *"Deu 404, mas pelo atalho 😼 Tente provocar o erro de verdade."* O desafio não conta como concluído.
- O campo de URL é livre e já vem preenchido com o domínio da API do desafio. Uma URL de outro domínio recebe um aviso antes do envio ("este desafio usa httpbin.org"), para evitar erros de CORS que pareceriam falha de rede.

**Nível 3 · Laboratório de teoria (418, 500, 503).** É uma tela mais leve, separada da trilha principal, que abre ao concluir o nível 2:
- Um cartão por código, com a explicação do cenário real em que ele aparece. O cartão deixa claro que não dá pra provocar esse código de verdade aqui.
- Um botão "ver acontecer" faz `GET httpbin.org/status/{código}` e mostra a resposta e o gato, com o mesmo carregamento e o mesmo tratamento de erro.
- Não tem modos de ajuda nem estrelas. Cada código visto dá uma quantidade pequena de XP, uma vez só.

### 6.3 Estrutura do código (separação pensada para o projeto crescer)

```
index.html
css/      estilos (variáveis de cor no :root, layout, animações)
js/
  main.js        inicia o site e liga os eventos
  desafios.js    SÓ DADOS: a lista de desafios (texto, dicas, passo a passo, verificação)
  api.js         faz as requisições (fetch + async/await + erros + tempo limite)
  progresso.js   salvar/ler o progresso no localStorage (com try/catch)
  tela.js        desenha a trilha, o desafio e o resultado no DOM
  sons.js        efeitos 8-bit gerados com a Web Audio API
README.md        como rodar e como o professor adiciona um desafio novo
```

O README precisa explicar **como adicionar um desafio novo** apenas preenchendo um bloco em `desafios.js`, porque é isso que torna o site reaproveitável pelo professor.

### 6.4 Carregamento e erros

- Durante a requisição: o botão fica desativado, aparece uma animação de "carregando" e toca um som de espera, se o som estiver ligado.
- **O servidor respondeu com outro código:** não é erro do site. O site mostra "o servidor respondeu X, o desafio pede Y" e libera tentar de novo.
- **Falha de rede, sem internet ou API fora do ar:** mensagem amigável na tela, com botão "tentar de novo".
- **Tempo limite** (≈10 s via `AbortController`): mensagem de que a API está demorando.
- **URL inválida no formulário:** aviso antes de enviar.

### 6.5 Visual (aprovado nos modelos)

- **O jeito de usar do Duolingo** (trilha de fases, botões gordinhos que afundam ao clicar, barra de progresso, mensagem de acerto com destaque) **com as cores do fliperama neon** (fundo roxo-escuro `#0d0221`, linhas de TV antiga, rosa `#ff2a6d`, ciano `#05d9e8`, verde `#39ff14`, amarelo `#ffd319`).
- Fontes: **Press Start 2P** nos títulos e selos de código; **Nunito** no texto, para facilitar a leitura.
- **Contraste conferido:** o texto do botão rosa é escuro (5,5:1), porque branco dá só 3,6:1. As demais combinações ficam entre 7:1 e 14:1.
- Animações (gato balançando, brilho no acerto, fase atual pulsando) respeitam `prefers-reduced-motion`.
- Navegação por teclado com foco visível. O resultado da requisição é anunciado para leitores de tela (`aria-live`).

### 6.6 Sons

- Gerados por código com a **Web Audio API**: sem arquivos e sem problema de direitos autorais.
- Momentos com som: clique, envio/carregando, acerto (melodia de vitória), erro (som grave curto), dica aberta, fase desbloqueada.
- **Começa desligado.** O botão 🔇/🔊 fica fixo e bem visível no topo, e a escolha é salva.

## 7. Decisões minhas (podem ser revistas)

- **Sem vidas/corações:** no lugar deles, **estrelas por desafio** de acordo com a ajuda usada (sem ajuda = 3 ⭐, dicas = 2 ⭐, passo a passo = 1 ⭐) e XP acumulado. Num ambiente de treino, perder vidas só desanima.
- Os níveis abrem em sequência: concluir todos os desafios de um nível desbloqueia o próximo.
- A verificação confere método e URL, além do código, para impedir o atalho `/status/{código}` nos desafios reais (seção 6.2).
- O nível 3 vira um laboratório de teoria mais leve, sem modos de ajuda nem estrelas (seção 6.2).
- São 6 desafios reais + 3 cartões de teoria. Se o tempo apertar, o primeiro corte é o laboratório.

## 8. O que fica a critério de quem constrói

- Os textos de cada desafio, as dicas e o passo a passo, seguindo a tabela 6.2.
- Os detalhes exatos das animações e de cada som.
- O layout no computador (por exemplo, a trilha ao lado do desafio ou em telas separadas), desde que funcione bem no celular.
- O formato da mensagem de cada commit.
