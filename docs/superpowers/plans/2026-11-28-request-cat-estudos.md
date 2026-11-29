# Request Cat: dicas, "Saiba mais", "Sobre o projeto" e estudos. Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fazer o jogo ensinar mais e entregar menos:
- dicas que não resolvem a fase;
- contexto de cada fase num diálogo "Saiba mais";
- "Sobre o projeto" no rodapé;
- uma página de estudos estática, em formato de documentação.

**Architecture:**
- Os dados novos (`saibaMais`, `estudo`) entram nos blocos de `js/desafios.js`.
- Os diálogos informativos ganham um segundo `<dialog id="dialogo-info">`, preenchido por funções puras de `js/tela.js` e ligado em `js/main.js`.
- A página de estudos é um `estudos.html` estático com CSS e JS próprios, testado lendo o arquivo como texto.

**Tech Stack:** HTML5, CSS, JavaScript puro em módulos ES, testes com `node --test` (Node 24), sem build e sem dependências.

**Spec:** `docs/superpowers/specs/2026-11-28-request-cat-estudos-design.md` (complementa `2026-11-28-request-cat-design.md` e `2026-11-28-request-cat-v1-ajustes-design.md`).

## Global Constraints

- **Branches e commits:**
  - uma branch e um PR por tarefa (`tarefa/<N>-<nome>`), a partir da `main` atualizada; o autor abre e faz o merge no github.com;
  - Conventional Commits em português, com o trailer `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- **Testes e CSS:**
  - `npm test` (`node --test "tests/**/*.test.js"`) passa antes de cada commit;
  - contraste de pelo menos 4,5:1: toda cor nova de texto vira token em `:root` de `css/base.css` e entra em `tests/contraste.test.js`;
  - `prefers-reduced-motion` respeitado em qualquer animação nova.
- **Código:**
  - no app, o DOM é montado com o helper `el()` de `js/tela.js`, sem `innerHTML`; `estudos.html` é HTML estático escrito à mão;
  - vanilla, sem dependências, sem build;
  - links entre páginas sempre relativos (o site roda em `/request-cat/` no GitHub Pages).
- **Textos:**
  - nenhum texto contém "provoque"/"provocou";
  - os textos do site ficam sem o nome do autor.
- **Dicas e "Saiba mais":**
  - nunca contêm `https://`, nem o host da fase (`httpbin`, `jsonplaceholder`), nem algo que case com `verificar.url` da fase;
  - não dão o método como instrução;
  - "Saiba mais" **não conta como ajuda**: não mexe em estrelas, XP nem no aviso de ajuda.
- **Diálogos informativos:**
  - usam `#dialogo-info`, nunca o `#dialogo` do reinício e do desafio hacker;
  - `showModal`, Esc fecha e o foco volta para o botão que abriu.
- **Página de estudos:**
  - só é linkada da home, abaixo da `section.inicio`;
  - o conteúdo aparece sem JavaScript.

## Review Focus

1. **Foco ao fechar o `#dialogo-info` (Esc ou "Fechar").** O foco tem que voltar para o botão que abriu ("Saiba mais" ou "Sobre o projeto"), não para o 🗑️, que é o que o handler do `#dialogo` faz hoje. Teste na Tarefa 16.
2. **"Saiba mais" numa fase já concluída (replay) e no meio de uma tentativa.** Abrir e fechar não pode limpar o formulário, a resposta nem o aviso de ajuda, e não muda estrelas. Teste na Tarefa 16 (`aoSaibaMais` não passa pelo registro de ajuda).
3. **`estudos.html` a 320px.** `<pre>` e `<table>` rolam dentro do próprio bloco, e a página nunca rola na horizontal. Teste na Tarefa 15 (o CSS tem `overflow-x: auto` nesses blocos).
4. **Link direto `estudos.html#verbos`.** O `<h2>` da seção não fica escondido atrás de um cabeçalho fixo (`scroll-margin-top`), e todo `#` do sumário e de `estudo` existe na página. Testes nas Tarefas 15 e 16.
5. **Formulário de exemplo sem JS.** Enviar não leva a lugar nenhum perigoso nem a uma página inexistente: o `<form>` não tem `action` externa. Com JS, o `submit` mostra uma mensagem numa região `role="status"`. Teste na Tarefa 15.

---

### Tarefa 14: Dicas reformuladas

**Files:**
- Modify: `js/desafios.js` (campo `dicas` das 6 fases de `DESAFIOS`; comentário do topo)
- Modify: `tests/desafios.test.js`; Create: `tests/regras.js`
- Add: `docs/superpowers/specs/2026-11-28-request-cat-estudos-design.md` e este plano (já existem no disco, sem commit)

**Interfaces:**
- Produces: `DESAFIOS[i].dicas` continua `string[]` com 3 itens. Nenhuma assinatura muda.

- [ ] **Step 1: Escrever o teste de guarda que falha**

Em `tests/desafios.test.js`, dentro do `for (const x of DESAFIOS)`:

```js
test(`desafio ${x.id}: dicas não entregam a resposta`, () => {
  for (const d of x.dicas) {
    assert.ok(!/https?:\/\//i.test(d), `dica com URL: ${d}`);
    assert.ok(!/httpbin|jsonplaceholder/i.test(d), `dica com o host: ${d}`);
    assert.ok(!x.verificar.url.test(d), `dica casa com a URL da fase: ${d}`);
  }
});
```

Escreva as três regras como `export function semResposta(texto, desafio)` em `tests/regras.js` (helper, fora do glob `*.test.js`) e use-a no teste acima. A Tarefa 16 reaproveita a mesma regra para o `saibaMais`.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL nas 3ªs dicas atuais (ex.: 404, "Tente GET em https://jsonplaceholder…").

- [ ] **Step 3: Reescrever as 18 dicas**

Em `js/desafios.js`, para 200, 404, 201, 405, 401 e 302:
- as dicas vão da mais vaga à mais concreta e explicam o conceito;
- sem URL, host ou rota exata;
- sem "use GET/POST…" como instrução;
- o nome do método só aparece quando é o conceito ensinado (405).

O 404 fica exatamente assim (aprovado pelo autor):

```js
dicas: [
  'O 404 aparece quando o endereço pedido não existe no servidor.',
  'Os posts ficam numa lista numerada. O que acontece se você pedir um número fora dela?',
  'Existem só 100 posts.',
],
```

O `passoAPasso` não muda. Atualize no comentário do topo a descrição de `dicas`: "exatamente 3 dicas, da mais vaga à mais concreta, que explicam o conceito sem dar URL nem método (o passo a passo é quem resolve)".

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Expected: tudo PASS.

- [ ] **Step 5: Commit**

```bash
git checkout -b tarefa/14-dicas
git add js/desafios.js tests/desafios.test.js tests/regras.js docs/superpowers/specs/2026-11-28-request-cat-estudos-design.md docs/superpowers/plans/2026-11-28-request-cat-estudos.md
git commit -m "feat: dicas explicam o conceito sem entregar a resposta"
```

---

### Tarefa 15: Página de estudos

**Files:**
- Create: `estudos.html`, `css/estudos.css`, `js/estudos.js`
- Modify: `js/tela.js` (`renderInicio`: link abaixo da `section.inicio`), `css/componentes.css` (estilo do link)
- Modify: `css/base.css` e `tests/contraste.test.js`, se surgirem cores novas
- Create: `tests/estudos.test.js`

**Interfaces:**
- Produces: `export const SECOES_ESTUDO = ['cliente-servidor', 'http', 'https', 'verbos', 'html5', 'semantica', 'formularios', 'multimidia']` em `js/estudos.js`. As ids das `<section>` de `estudos.html` estão nessa ordem. A Tarefa 16 usa a lista para validar `estudo` de cada desafio.
- `js/estudos.js` é módulo e só melhora a página. Nada nele pode ser necessário para ver o conteúdo, e ele não importa nada de `main.js`. As funções que mexem no DOM rodam só se `document` existir, para o teste poder importar a constante no Node.

- [ ] **Step 1: Escrever `tests/estudos.test.js`, que falha**

Lê `estudos.html` e `css/estudos.css` com `readFileSync` e importa `SECOES_ESTUDO`. Testes:
- `estudos.html: documento pt-BR com landmarks` confere:
  - `<html lang="pt-BR">`, `<meta name="viewport"`, `<title>`;
  - exatamente um `<main`, um `<nav aria-label="Sumário"` e um `<article`.
- `estudos.html: seções na ordem do SECOES_ESTUDO` confere:
  - as ids de `<section id="…">`, extraídas em ordem, são `deepEqual` a `SECOES_ESTUDO`;
  - cada seção tem um `<h2`.
- `estudos.html: sumário aponta para todas as seções`: os `href="#…"` dentro do `<nav` são, em ordem, as mesmas ids.
- `estudos.html: toda imagem tem alt`: cada `<img` tem `alt="` não vazio.
- `estudos.html: links relativos e voltar ao início`: tem `href="./"` ou `href="index.html"`, e nenhum `href="/` absoluto.
- `estudos.html: formulário de exemplo não envia para fora`:
  - existe um `<form`;
  - ele não tem `action="http`;
  - existe um elemento com `role="status"`.
- `estudos.html: carrega js/estudos.js como módulo` (`<script type="module" src="js/estudos.js">`) e os CSS `css/base.css` e `css/estudos.css`.
- `estudos.css: pre e tabela rolam dentro do bloco`: casa `/pre[^{]*\{[^}]*overflow-x:\s*auto/`. Tabela: um seletor que embrulha a tabela, com `overflow-x: auto`.
- `estudos.css: seções não somem atrás do topo`: tem `scroll-margin-top`.
- `estudos.html: sem "provoc"`: `!/provoc/i`.
- `home linka os estudos`: `js/tela.js` contém `estudos.html`.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL (`estudos.html` não existe).

- [ ] **Step 3: Escrever `estudos.html`**

Conteúdo conforme a seção 5 da spec, com as 8 categorias na ordem de `SECOES_ESTUDO`:
- **Cliente-servidor:** com um diagrama (SVG inline com `<title>`, ou HTML/CSS com texto equivalente).
- **HTTP:** anatomia de pedido e resposta em texto cru; famílias 1xx a 5xx ligadas aos códigos do jogo.
- **HTTPS:** em linguagem simples.
- **Verbos:** GET, POST, PUT, PATCH e DELETE, cada um com um `fetch` async/await em `<pre><code>`; HEAD e OPTIONS em uma linha cada; e uma tabela-resumo com `<caption>` e `<th scope>`, embrulhada para rolar.
- **HTML5.**
- **Semântica:** com um exemplo "div soup" × semântico.
- **Formulários:** com um formulário de exemplo funcional (`label for`, `required`, `fieldset`/`legend`, tipos de input).
- **Multimídia:**
  - um gato do http.cat em `<figure>` com `alt` e `<figcaption>`;
  - `<audio>`, `<video>`, `<track>` e `picture`/`srcset` só como código, sem arquivos de mídia.

Estrutura e textos:
- `<header>` com o logo do app linkando `./`, um "← Voltar ao início" e o `<nav>` de sumário.
- `<footer>` com os créditos do `index.html` copiados e um link "Sobre o projeto" para `./`.
- Os textos são para iniciantes, em parágrafos curtos, e explicam cada termo na primeira vez.

- [ ] **Step 4: Escrever `css/estudos.css`**

- Usa os tokens de `css/base.css`.
- Sumário no topo até ~900px e coluna lateral `position: sticky` acima disso.
- `pre` e o embrulho da tabela com `overflow-x: auto`.
- `section` com `scroll-margin-top`.
- Sem rolagem horizontal da página a 320px.
- Respeita `prefers-reduced-motion` (ex.: `scroll-behavior: smooth` só sem redução).

- [ ] **Step 5: Escrever `js/estudos.js`**

- Exporta `SECOES_ESTUDO`.
- Se `document` existir:
  - intercepta o `submit` do formulário de exemplo (`preventDefault`) e escreve na região `role="status"` uma mensagem como "Formulário válido! Num site de verdade, os dados iriam para o servidor.";
  - marca com `aria-current="true"` o link do sumário da seção visível (via `IntersectionObserver`, se existir).

- [ ] **Step 6: Link na home**

- Em `renderInicio`, `el_` passa a receber `secao` e, abaixo dela, um `el('p', { class: 'inicio__estudos' }, el('a', { href: 'estudos.html', class: 'botao …' }, '📚 Estudar antes de jogar'))`. O emoji vai num `span` com `aria-hidden`.
- O retorno de `renderInicio` não muda.
- O estilo vai em `css/componentes.css`.

- [ ] **Step 7: Rodar e ver passar**

Run: `npm test`
Expected: tudo PASS.

Depois:
- confira no navegador (`http://localhost:8000/estudos.html`, servidor já rodando, sem iniciar nem parar servidores) a 320px e a 1280px;
- confira que a página funciona com JS desligado;
- confira que o link da home abre a página.

- [ ] **Step 8: Commit**

```bash
git checkout main && git pull && git checkout -b tarefa/15-estudos
git add estudos.html css/estudos.css js/estudos.js js/tela.js css/componentes.css tests/estudos.test.js
git commit -m "feat: página de estudos com HTTP, HTTPS, verbos e HTML5"
```

---

### Tarefa 16: "Saiba mais" da fase

**Files:**
- Modify: `js/desafios.js` (campos `saibaMais` e `estudo` nas 6 fases; comentário do topo)
- Modify: `index.html` (`<dialog id="dialogo-info" class="dialogo"></dialog>` ao lado do `#dialogo`)
- Modify: `js/tela.js` (`renderDesafio` e o novo `dialogoInfo`), `js/main.js`, `css/componentes.css`
- Modify: `tests/desafios.test.js`, `tests/tela.test.js`

**Interfaces:**
- Consumes: `SECOES_ESTUDO` de `js/estudos.js` (Tarefa 15) e `semResposta` de `tests/regras.js` (Tarefa 14).
- Produces:
  - Campos dos desafios:
    - `desafio.saibaMais: string[]` com 2 ou 3 parágrafos;
    - `desafio.estudo: string`, uma id de `SECOES_ESTUDO`.
  - `renderDesafio(el, desafio, aoEnviar, aoVoltar, { concluido, aoSaibaMais })`: com `aoSaibaMais`, aparece o botão "Saiba mais" logo depois do `cenario`, dentro do `header.desafio__cabeca`. O clique chama `aoSaibaMais(desafio, botao)` e não toca no estado da ajuda.
  - `export function conteudoSaibaMais(desafio)`, pura. Retorna `{ titulo: \`${desafio.codigo} · ${desafio.titulo}\`, paragrafos: desafio.saibaMais, link: { href: \`estudos.html#${desafio.estudo}\`, texto: 'Ler mais na página de estudos' } }`.
  - `export function dialogoInfo(d, { titulo, paragrafos, link, depois = [], aoFechar })`: preenche `d` via `preencherDialogo` com um botão "Fechar". O link abre com `target="_blank" rel="noopener noreferrer"`. Tarefa 17 reaproveita a função.
  - Em `main.js`, `abrirInfo(conteudo, origem)`:
    - abre `#dialogo-info` com `showModal`;
    - no `close`, limpa o diálogo e devolve o foco para `origem`;
    - no `cancel`, fecha.
    - Se `#dialogo` já estiver aberto, não faz nada.

- [ ] **Step 1: Escrever os testes que falham**

Em `tests/desafios.test.js`, para cada desafio:
- `saibaMais` é array de 2 a 3 textos cheios;
- todos passam em `semResposta`;
- `SECOES_ESTUDO.includes(x.estudo)`.

Em `tests/tela.test.js`:
- `conteudoSaibaMais: título com o código, parágrafos do desafio e link para a seção de estudos`, com `DESAFIOS.find(d => d.id === '404')`: o `titulo` começa com `'404'`, `paragrafos` é `deepEqual` a `saibaMais`, e `link.href === 'estudos.html#' + estudo`.
- `main.js: diálogo informativo devolve o foco a quem abriu`: lê `js/main.js` como texto e confere que ele usa `dialogo-info` e que o handler de `close` desse diálogo não chama `botaoReiniciar.focus`. Separe o handler pela variável do diálogo.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL (`saibaMais` indefinido, `conteudoSaibaMais` não exportado).

- [ ] **Step 3: Escrever `saibaMais` e `estudo` das 6 fases**

Cada uma tem 2 ou 3 parágrafos curtos: o que o código significa, quando aparece no mundo real e um exemplo. As seções sugeridas são estas, e quem constrói pode ajustar:

| Fase | `estudo` |
|---|---|
| 200 | `http` |
| 404 | `http` |
| 201 | `verbos` |
| 405 | `verbos` |
| 401 | `https` |
| 302 | `http` |

Documente os dois campos no comentário do topo.

- [ ] **Step 4: Implementar `conteudoSaibaMais`, `dialogoInfo`, o botão e a ligação em `main.js`**

- O botão é `el('button', { type: 'button', class: 'botao desafio__saiba-mais' }, 'Saiba mais')`.
- `main.js` passa `aoSaibaMais` nas fases da trilha. O laboratório não recebe.
- O estilo vai em `css/componentes.css`, reaproveitando `.dialogo`.

- [ ] **Step 5: Rodar e ver passar**

Run: `npm test`
Expected: tudo PASS.

No navegador:
- numa fase nova e numa concluída, abra e feche com Esc e com "Fechar";
- confira que o foco volta ao "Saiba mais" e que o formulário e as estrelas continuam iguais;
- confira que o link abre `estudos.html#…` numa aba nova, na seção certa.

- [ ] **Step 6: Commit**

```bash
git checkout main && git pull && git checkout -b tarefa/16-saiba-mais
git add js/desafios.js index.html js/tela.js js/main.js css/componentes.css tests/desafios.test.js tests/tela.test.js
git commit -m "feat: botão Saiba mais com o contexto de cada fase"
```

---

### Tarefa 17: "Sobre o projeto" no rodapé

**Files:**
- Modify: `index.html` (botão no `footer.rodape`)
- Modify: `js/tela.js` (`TEXTOS_SOBRE`, `conteudoSobre()`), `js/main.js`, `css/componentes.css`
- Modify: `tests/tela.test.js`

**Interfaces:**
- Consumes: `dialogoInfo` e `abrirInfo` (Tarefa 16).
- Produces:
  - `export const TEXTOS_SOBRE = { titulo: 'Sobre o projeto', ideia: string[], comoFunciona: string[], creditos: string }`;
  - `export function conteudoSobre()`, que monta as partes para o `dialogoInfo`, com `<h3>` "A ideia", "Como funciona" e "Créditos" em `depois`. Os links dos créditos são montados com `el()`.

- [ ] **Step 1: Escrever os testes que falham**

Em `tests/tela.test.js`:
- `TEXTOS_SOBRE segue o spec`:
  - `titulo === 'Sobre o projeto'`;
  - `ideia` menciona "gamificad" e "sala de aula";
  - `comoFunciona` menciona `localStorage`, `httpbin`, `JSONPlaceholder` e `http.cat`.
- `TEXTOS_SOBRE não traz o nome do autor`: o JSON dos textos não contém "Warllen" nem "Barreiros".
- `index.html tem o botão Sobre o projeto no rodapé`: lê o arquivo e confere um `<button` com `id="botao-sobre"` dentro de `<footer`.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL.

- [ ] **Step 3: Implementar**

- Os textos seguem a seção 4 da spec, na 1ª pessoa e sem nome.
- `main.js` liga `#botao-sobre` a `abrirInfo(conteudoSobre(), botaoSobre)`. O botão funciona em qualquer tela, inclusive no carregamento.
- O estilo do botão no rodapé tem cara de link e contraste de pelo menos 4,5:1.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Expected: tudo PASS.

No navegador:
- abra e feche com Esc e confira que o foco volta ao botão do rodapé;
- teste a 320px.

- [ ] **Step 5: Commit**

```bash
git checkout main && git pull && git checkout -b tarefa/17-sobre
git add index.html js/tela.js js/main.js css/componentes.css tests/tela.test.js
git commit -m "feat: Sobre o projeto no rodapé"
```

---

### Tarefa 18: Documentação

**Files:**
- Modify: `README.md`, `CHANGELOG.md` (dentro de `## [1.0.0] - 2026-11-30`), `CONTRIBUTING.md`
- Create: `docs/adr/0007-pagina-de-estudos-estatica.md`

**Interfaces:** nenhuma.

- [ ] **Step 1:** Atualizar os documentos:
  - **README:**
    - as dicas novas;
    - o "Saiba mais", que não conta como ajuda;
    - o "Sobre o projeto";
    - a página de estudos (link e categorias);
    - a estrutura de arquivos com `estudos.html`, `css/estudos.css` e `js/estudos.js`.
  - **CONTRIBUTING:**
    - os campos `saibaMais` e `estudo`;
    - a regra das dicas (sem URL, host nem método);
    - como adicionar uma seção nos estudos: `<section id>`, o link no sumário e `SECOES_ESTUDO`.
  - **CHANGELOG:** as 4 novidades.
  - **ADR 0007:** por que `estudos.html` é estática e não uma tela do app (alternativas e consequências, no formato das ADRs existentes).
- [ ] **Step 2:** `npm test` passa e o README não tem "provoc".
- [ ] **Step 3: Commit**

```bash
git checkout main && git pull && git checkout -b tarefa/18-docs
git add README.md CHANGELOG.md CONTRIBUTING.md docs/adr/0007-pagina-de-estudos-estatica.md
git commit -m "docs: estudos, Saiba mais, Sobre o projeto e dicas novas"
```
