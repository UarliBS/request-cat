# Request Cat: dicas, "Saiba mais", "Sobre o projeto" e página de estudos

Complementa `2026-11-28-request-cat-design.md` e `2026-11-28-request-cat-v1-ajustes-design.md`. Onde divergem, vale este.
Pedido do autor em 28/11/2026, depois da 1.0.0 ir ao ar no GitHub Pages e antes da tag `v1.0.0` e do PDF de entrega. Entra na 1.0.0, porque a tag ainda não foi criada.

## 1. Por quê

Além de cumprir o enunciado da avaliação, o diferencial do projeto é ser uma experiência **gamificada e educativa, que sirva de exemplo em sala de aula**. Hoje o jogo ensina pouco. As dicas entregam a resposta: a 3ª dica de cada fase é praticamente o passo a passo. Também não há onde ler o contexto de cada código nem a teoria por trás (HTTP, cliente-servidor, HTML5).

Sucesso é:
- a dica ajudar a pensar sem resolver a fase;
- quem quiser entender mais achar o contexto na própria fase e numa página de estudos;
- a página de estudos mostrar, na prática, os temas de HTML5 exigidos pela avaliação.

Anti-objetivos:
- dicas que ainda entregam a URL ou o método;
- uma página de estudos montada por JS, que não funciona como documento;
- qualquer coisa que quebre a acessibilidade (contraste, `alt`, teclado), que vale nota.

## 2. Dicas reformuladas

- Continuam **exatamente 3 por fase**, da mais vaga à mais concreta, nas 6 fases com verificação (200, 404, 201, 405, 401, 302). 418, 500 e 503 são cartões de teoria do laboratório, sem dicas, e não mudam.
- As dicas explicam o **conceito** e apontam a direção. **Nunca** trazem:
  - a URL que resolve, ou um trecho dela (não pode ter `https://` nem o caminho exato da rota);
  - o método pronto como instrução ("use POST").
  - O nome de um método pode aparecer quando é o conceito ensinado, como no 405: "nem todo endereço aceita todos os métodos".
- A resposta completa fica **só no passo a passo**, que não muda.
- As regras de estrelas não mudam: dicas valem 2★, passo a passo 1★, vale a maior ajuda usada.
- Nível aprovado pelo autor, exemplo do 404:
  1. "O 404 aparece quando o endereço pedido não existe no servidor."
  2. "Os posts ficam numa lista numerada. O que acontece se você pedir um número fora dela?"
  3. "Existem só 100 posts."
- **Teste de guarda:** nenhuma dica contém `https://` nem o host da fase (ex.: `httpbin.org`, `jsonplaceholder`), e nenhuma casa com a regex `verificar.url` da própria fase. O teste não barra o resto (método como instrução, caminhos curtos). Isso fica com a revisão humana, e o autor revisa os textos no PR.
- Quem constrói escreve as 18 dicas novas seguindo o exemplo do 404.

## 3. "Saiba mais" da fase (diálogo)

- Um botão **"Saiba mais"** logo abaixo do enunciado (objetivo e cenário) das 6 fases com verificação.
- Ele abre um `<dialog>` modal que segue o padrão dos diálogos de reinício: `showModal`, foco preso, Esc fecha, botão "Fechar" e o foco volta para o "Saiba mais" ao fechar.
- É um **segundo** `<dialog>` (ex.: `#dialogo-info`), separado do `#dialogo` do reinício e do desafio hacker, para que um nunca atropele o outro. "Saiba mais" e "Sobre o projeto" usam esse mesmo diálogo. Enquanto um modal está aberto, o resto da página fica inerte, então não dá para abrir os dois ao mesmo tempo.
- **Conteúdo:**
  - título com o código e o nome (ex.: "404 Not Found");
  - 2 ou 3 parágrafos curtos: o que o código significa, quando aparece no mundo real e um exemplo concreto;
  - opcionalmente, um link "Ler mais na página de estudos", que abre a seção certa de `estudos.html` (ex.: `estudos.html#verbos`) **numa aba nova** (`target="_blank" rel="noopener noreferrer"`), para não perder a fase em andamento. Quem constrói escolhe que seção cada fase aponta.
- O texto mora num campo novo de cada desafio em `desafios.js`, como lista de parágrafos (`saibaMais: string[]`). O código continua só com dados.
- O "Saiba mais" **não conta como ajuda**: abrir não muda estrelas nem XP. É contexto, não solução, e por isso não pode conter a URL que resolve. Vale o mesmo teste de guarda das dicas.
- Os cartões de teoria (laboratório) já são leitura e não ganham "Saiba mais".

## 4. "Sobre o projeto" no rodapé

- No rodapé de todas as telas, um link ou botão **"Sobre o projeto"**.
- O nome é "Sobre o projeto", não "Sobre nós", porque o trabalho é individual. O texto fica na 1ª pessoa e **sem o nome do autor** (o nome vai só no PDF).
- Abre um `<dialog>` com o mesmo padrão de acessibilidade da seção 3, com três partes:
  - **A ideia:** nasceu de um trabalho prático de Frontend. Além de cumprir os requisitos, o diferencial é deixar o aprendizado de HTTP gamificado e educativo, para servir de exemplo em sala de aula.
  - **Como funciona:**
    - HTML, CSS e JavaScript puros, sem framework e sem build;
    - os pedidos vão de verdade para httpbin.org e JSONPlaceholder;
    - os gatos vêm do http.cat;
    - cada fase pede um código HTTP diferente;
    - o progresso, o apelido e a skin ficam no localStorage do navegador.
  - **Créditos:** os do rodapé atual.
- Em `estudos.html`, o rodapé repete os créditos em HTML estático (aceita-se a duplicação: são três links) e tem um link "Sobre o projeto" que leva de volta ao app. O diálogo só existe no app.
- No app, os créditos do diálogo são montados com `el()`. O rodapé do `index.html` continua estático. O botão do rodapé funciona em qualquer tela, inclusive no carregamento.

## 5. Página de estudos (`estudos.html`)

### Acesso
- É um arquivo próprio na raiz, ao lado do `index.html`.
- Na home, um link **"📚 Estudar antes de jogar"** (texto final a critério de quem constrói) fica **abaixo da `section.inicio`**, fora do formulário de apelido.
- A página não aparece na trilha nem no topo das outras telas. Só a home leva até ela.
- Na página, um "← Voltar ao início" leva para `index.html`. Quem tem apelido salvo cai na trilha, como hoje.

### Forma
- Estilo documentação:
  - um `<header>` com o logo;
  - um `<nav>` com o sumário (lista de links para cada seção, em `aria-label="Sumário"`);
  - o `<main>` com um `<article>` e uma `<section id=…>` com `<h2>` por categoria;
  - `<h3>` nos subtemas;
  - um `<footer>`.
- **HTML estático, escrito à mão.** O conteúdo não pode depender de JS para aparecer. JS opcional só para melhorias (destacar a seção atual no sumário, a mensagem do formulário de exemplo), num arquivo próprio `js/estudos.js` (módulo, sem script inline).
- O site fica no GitHub Pages sob `/request-cat/`, então os links entre `index.html` e `estudos.html` são sempre relativos (`estudos.html`, `./`).
- Reaproveita o CSS do app (`css/base.css`, as fontes e as cores com contraste de pelo menos 4,5:1). Pode ter um CSS próprio, `css/estudos.css`.
- Responsiva até 320px:
  - no celular, o sumário fica no topo;
  - em telas largas, pode virar coluna lateral fixa (`position: sticky`).
- Exemplos de código em `<pre><code>`, com rolagem horizontal própria, sem estourar a página.

### Categorias, nesta ordem e cada uma em sua seção
1. **Arquitetura cliente-servidor** (`#cliente-servidor`):
   - quem é o cliente e quem é o servidor;
   - o ciclo pedido e resposta;
   - um diagrama simples em HTML/CSS ou SVG inline, com texto alternativo;
   - o exemplo do próprio Request Cat (navegador → httpbin).
2. **Protocolo HTTP** (`#http`):
   - o que é;
   - a anatomia de um pedido (método, URL, cabeçalhos, corpo) e de uma resposta (status, cabeçalhos, corpo), com um exemplo de texto cru;
   - as famílias de status (1xx a 5xx), ligando aos códigos do jogo.
3. **HTTPS** (`#https`):
   - a diferença para o HTTP;
   - TLS em linguagem simples (cadeado, criptografia, certificado);
   - por que o jogo só usa `https://`.
4. **Verbos HTTP** (`#verbos`):
   - GET, POST, PUT, PATCH e DELETE, cada um com uma explicação e um exemplo `fetch` com async/await contra o JSONPlaceholder;
   - HEAD e OPTIONS em uma linha cada;
   - uma tabela-resumo: verbo, para quê, tem corpo?, idempotente?
5. **HTML5** (`#html5`): o que mudou em relação ao HTML antigo (doctype curto, novas tags, APIs) e a estrutura mínima de um documento.
6. **Estrutura semântica** (`#semantica`):
   - `header`, `nav`, `main`, `article`, `section`, `aside`, `footer`, `figure`/`figcaption`;
   - por que isso importa (leitor de tela, SEO);
   - exemplo "div soup" × semântico.
   - A própria página serve de exemplo.
7. **Formulários** (`#formularios`):
   - `form`, `label` ligado ao campo, tipos de `input`, `required` e validação nativa, `fieldset`/`legend`;
   - um **formulário de exemplo funcional** na página (sem envio real: `submit` mostra uma mensagem), com explicação.
8. **Multimídia** (`#multimidia`):
   - `img` com `alt`, `figure`, `picture`/`srcset`, `audio` e `video` com `controls`, e `track` de legendas;
   - exemplos **reais**: um gato do http.cat em `<figure>` com `alt` e legenda;
   - `<audio>`, `<video>` e `<track>` aparecem como exemplos de código comentados, **sem arquivos de mídia no repositório**, para não pesar nem exigir licenças. Mídia de verdade embutida é só o gato do http.cat.

- O texto é para iniciantes:
  - parágrafos curtos, em português, com tom amigável e um gato de vez em quando;
  - os termos técnicos são explicados na primeira vez que aparecem.

## 6. Restrições que continuam valendo

- Vanilla, sem build e sem dependências novas. Os testes continuam com `node --test`.
- DOM do app pelo helper `el()`, sem `innerHTML`. A `estudos.html` é HTML estático, então isso não se aplica a ela.
- Contraste de pelo menos 4,5:1. Se surgirem cores novas, elas entram em `tests/contraste.test.js`.
- `prefers-reduced-motion` respeitado.
- Textos sem "provoque"/"provocou".
- README e CHANGELOG atualizados (entra na 1.0.0). CONTRIBUTING explica o campo `saibaMais` e como adicionar uma seção nos estudos.
- Uma branch e um PR por tarefa, como antes.

## 7. Abordagens consideradas

- **Página de estudos:**
  - **A, escolhida:** `estudos.html` estática. É documento de verdade, com link direto por seção, e funciona sem JS.
  - **B, descartada:** tela montada por JS dentro do app, que é pior para leitura, links e impressão.
- **"Saiba mais":**
  - **A, descartada:** `<details>` inline.
  - **B, escolhida pelo autor:** `<dialog>` por cima da fase, igual aos diálogos existentes.

## 8. Fora do escopo

Busca na página de estudos, quiz, mais fases, tradução, modo escuro novo, backend.

## 9. Decisões minhas (podem ser revistas)

- "Sobre o projeto" no lugar de "Sobre nós", na 1ª pessoa e sem nome.
- "Saiba mais" não conta como ajuda e não mexe em estrelas.
- O link para os estudos só aparece na home. Dentro do diálogo "Saiba mais", o link para a seção certa é opcional.
- A ordem das categorias vai do conceito ao código: cliente-servidor → HTTP → HTTPS → verbos → HTML5 → semântica → formulários → multimídia.
- Teste automático que impede dica e "Saiba mais" de conter `https://`, o host ou a URL que resolve.
- Um segundo `<dialog>` só para informação, separado do diálogo de reinício e hacker.
- O link para os estudos dentro do "Saiba mais" abre em aba nova.
- `<audio>`/`<video>` só como exemplo de código, sem arquivos de mídia.
- `js/estudos.js` como módulo próprio para o formulário de exemplo e o destaque do sumário.
- Os créditos são duplicados em `estudos.html` (HTML estático).
