# Request Cat Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Site estático "Request Cat", em que o aluno provoca códigos HTTP reais montando requisições, com visual retrô neon no estilo Duolingo, sons 8-bit e progresso salvo no navegador.

**Architecture:** HTML/CSS/JS puros com módulos ES nativos, sem build. A lógica pura (validação, verificação, progresso, geração de `fetch`/`curl`, cliente da API) fica em módulos testados com `node --test`. Conteúdo (`desafios.js`), tela (`tela.js`) e sons (`sons.js`) são separados, e o `main.js` só faz a ligação entre eles. Deploy direto no GitHub Pages.

**Tech Stack:** HTML5, CSS3 (Grid/Flexbox, custom properties), JavaScript ES2022 (módulos, async/await, `fetch`, `AbortController`, Web Audio API), Node 24 só para testes (`node:test`, sem dependências), Git, GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-11-28-request-cat-design.md`

## Global Constraints

- Nome do site: **Request Cat**. Idioma da interface: português do Brasil.
- Sem dependências de runtime e sem etapa de build. O `package.json` existe só para `"type": "module"` e para o script `test`.
- APIs: `https://httpbin.org`, `https://jsonplaceholder.typicode.com`, imagens em `https://http.cat/{código}` (sempre com `alt` descritivo).
- Cores: fundo `#0d0221`, rosa `#ff2a6d`, ciano `#05d9e8`, verde `#39ff14`, amarelo `#ffd319`, texto `#e0e0ff`, superfície `#1a0b3d`. O texto sobre o rosa é `#0d0221`, **nunca branco**. Todo par texto/fundo precisa ter contraste ≥ 4,5:1.
- Fontes: Press Start 2P (títulos e selos de código) e Nunito 700/900 (texto), via Google Fonts.
- Som **desligado por padrão**, com botão 🔇/🔊 fixo e visível no topo e a escolha salva.
- Animações desativadas sob `prefers-reduced-motion: reduce`.
- Tempo limite de requisição: 10 000 ms.
- Estrelas: sem ajuda = 3, dicas = 2, passo a passo = 1. XP = 10 × estrelas ganhas. Cada código de teoria visto dá +5 XP, uma vez só.
- `localStorage` sempre dentro de try/catch. O site precisa funcionar mesmo sem ele.
- Mensagens de commit em português, no padrão Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`, `ci:`), terminando com a linha de attribution exigida pela sessão.
- **Fluxo Git:** cada Task é feita numa branch própria (`tarefa/N-nome-curto`) criada a partir da `main` atualizada. Ao final da Task: `npm test` verde, `git push -u origin <branch>`, e o texto do PR (título + resumo + como testar + attribution) é entregue ao usuário. **O usuário abre e faz o merge do PR pelo site** (sem `gh`). A próxima Task só começa depois de `git checkout main && git pull` mostrar o merge da anterior.
- Toda decisão de arquitetura nova tomada durante a execução vira um ADR em `docs/adr/` (formato abaixo), no mesmo PR.
- Cada PR que muda o comportamento visível acrescenta uma linha à seção `[Não lançado]` do `CHANGELOG.md`.

## Review Focus

1. **URL digitada "torta"** (sem `https://`, com espaços, com `/` no final, método em minúsculas). É normalizada antes de enviar, e o desafio continua sendo aceito. O teste fica na Task 1.
2. **Corpo JSON inválido ou cabeçalho mal formatado** no formulário. Aparece um aviso no campo e nada é enviado, sem quebrar o site. O teste fica na Task 1.
3. **`localStorage` bloqueado ou com JSON corrompido.** O site abre com o progresso zerado e não quebra. O teste fica na Task 2.
4. **Sem internet ou API fora do ar.** Aparece a mensagem de rede com "tentar de novo" e o botão Enviar volta a funcionar. O teste fica na Task 3, e a verificação manual na Task 5.
5. **Clique duplo em Enviar durante o carregamento.** Só uma requisição é feita. A verificação manual fica na Task 5.

---

## File Structure

```
index.html                 casca semântica (header, nav, main, footer) e pontos de montagem
css/base.css               tokens de cor/fonte no :root, reset, tipografia, foco visível
css/componentes.css        botões 3D, chips, cartões, trilha, formulário, resultado; layout Grid/Flex responsivo
css/animacoes.css          keyframes (bob, glow, pop, carregando) + prefers-reduced-motion
js/desafios.js             SÓ DADOS: DESAFIOS e TEORIA
js/verificar.js            validarPedido, verificarTentativa (puro)
js/codigo.js               gerarFetch, gerarCurl (puro)
js/progresso.js            estado salvo: carregar, salvar, registrar, desbloqueios (puro + storage injetável)
js/api.js                  enviarRequisicao com timeout e ErroApi (fetch injetável)
js/sons.js                 criarSons() com Web Audio
js/tela.js                 renderização no DOM
js/main.js                 liga tudo
tests/*.test.js            node --test
package.json, .gitignore, README.md
```

---

### Task 0: Repositório, documentação base, ADRs e CI

Esta é a única Task commitada direto na `main`, porque cria a própria `main`.

**Files:**
- Create: `.gitignore`, `package.json`, `README.md` (versão inicial), `CONTRIBUTING.md`, `CHANGELOG.md`, `LICENSE` (MIT), `.github/workflows/testes.yml`, `.github/pull_request_template.md`, `docs/adr/0000-modelo.md`, `docs/adr/0001` a `0005`, `tests/sanidade.test.js`
- Já existem e entram no primeiro commit: `docs/superpowers/specs/2026-11-28-request-cat-design.md`, `docs/superpowers/plans/2026-11-28-request-cat.md`

- [ ] **Step 1:** `git init -b main`. `.gitignore` com `.superpowers/`, `node_modules/`, `.DS_Store`, `Thumbs.db`. `package.json` com `{"name":"request-cat","version":"0.1.0","private":true,"type":"module","scripts":{"test":"node --test tests/"}}`.
- [ ] **Step 2:** Criar `tests/sanidade.test.js`, com um teste que afirma `1 + 1 === 2`, para o CI ter algo a rodar. Rodar `npm test`. Esperado: PASS.
- [ ] **Step 3: ADRs.** O formato de `docs/adr/0000-modelo.md` tem estas seções: Título, Status (Aceito / Substituído por NNNN), Data, Contexto, Decisão, Alternativas consideradas, Consequências. Escrever, cada um em português, curto e com data de 28/11/2026:
  - `0001-html-css-js-sem-build.md`: as 3 abordagens do spec, seção 5.
  - `0002-apis-httpbin-jsonplaceholder-httpcat.md`: a http.cat sempre devolve 200, por isso a fonte dos códigos é httpbin/JSONPlaceholder (spec 6.1).
  - `0003-verificacao-por-metodo-e-url.md`: bloqueia o atalho `/status/{código}`, além do 302 via `response.redirected` e do 401 via `/bearer` (spec 6.2).
  - `0004-progresso-no-localstorage-sem-backend.md`: é um ambiente de treino. Login e ranking exigiriam Firebase/Supabase no futuro.
  - `0005-sons-com-web-audio.md`: sem arquivos de áudio e desligado por padrão, pensando no laboratório com muitos alunos.
- [ ] **Step 4: Documentação.**
  - `README.md`: nome, uma linha de descrição, status "em desenvolvimento", como rodar (`python -m http.server 8000`), como testar (`npm test`) e links para spec, ADRs e CONTRIBUTING.
  - `CONTRIBUTING.md`: fluxo de branches/PR, padrão de commits, "como adicionar um desafio" (só o esqueleto, que a Task 8 completa) e como registrar um ADR.
  - `CHANGELOG.md` no formato Keep a Changelog, com `[Não lançado]`.
  - `.github/pull_request_template.md` com as seções: O que muda / Como testar / Checklist (testes passando, CHANGELOG, ADR se houve decisão).
- [ ] **Step 5: CI.** `.github/workflows/testes.yml`: dispara em `push` e `pull_request` para a `main`, `runs-on: ubuntu-latest`, `actions/checkout@v4`, `actions/setup-node@v4` com `node-version: 24`, e `npm test`.
- [ ] **Step 6:** Commit `chore: estrutura inicial, documentação, ADRs e CI`.
- [ ] **Step 7 (precisa do usuário):**
  - O usuário cria no github.com o repositório **público** `request-cat`, **sem** README/licença/.gitignore, e informa a URL.
  - Depois: `git remote add origin <url>` e `git push -u origin main`. O usuário faz o login no navegador quando o Git pedir.
  - Conferir na aba Actions que o workflow rodou verde.
- [ ] **Step 8 (opcional, recomendado):** orientar o usuário a proteger a `main` em Settings → Branches (exigir PR e o check "testes" verde).

---

### Task 1: Base do projeto, dados dos desafios e verificação

**Files:**
- Create: `js/desafios.js`, `js/verificar.js`
- Modify: `tests/sanidade.test.js` (apagar, porque agora há testes reais)
- Test: `tests/verificar.test.js`, `tests/desafios.test.js`

**Interfaces:**
- Produces:
  - Tipo `Pedido = { metodo: string, url: string, cabecalhos: Record<string,string>, corpo: string }`
  - Tipo `Desafio = { id: string, codigo: number, nivel: 1|2, titulo: string, objetivo: string, cenario: string, inicial: { metodo: string, url: string, cabecalhos?: string, corpo?: string }, verificar: { status: number, metodos: string[], url: RegExp, redirecionado?: true }, dicas: [string,string,string], passoAPasso: string[], altGato: string }`
  - Tipo `Teoria = { id: string, codigo: number, titulo: string, cenario: string, url: string, altGato: string }`
  - `export const DESAFIOS: Desafio[]`, `export const TEORIA: Teoria[]` em `js/desafios.js`
  - `validarPedido(bruto: { metodo, url, cabecalhosTexto, corpo }, desafio?: Desafio): { ok: true, pedido: Pedido } | { ok: false, campo: 'url'|'cabecalhos'|'corpo', erro: string }`
  - Tipo `Resposta = { status: number, statusText: string, redirecionado: boolean, url: string, cabecalhos: Record<string,string>, corpo: string }`
  - `verificarTentativa(desafio: Desafio, pedido: Pedido, resposta: Resposta): { resultado: 'acerto'|'atalho'|'diferente', esperado: number, recebido: number }`

- [ ] **Step 1:** `git checkout main && git pull && git checkout -b tarefa/1-desafios-e-verificacao`.

- [ ] **Step 2: Escrever os testes que falham em `tests/verificar.test.js`**

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validarPedido, verificarTentativa } from '../js/verificar.js';
import { DESAFIOS } from '../js/desafios.js';
const d = id => DESAFIOS.find(x => x.id === id);
const resp = (status, extra = {}) => ({ status, statusText: '', redirecionado: false, url: '', cabecalhos: {}, corpo: '', ...extra });

test('normaliza url sem https, com espaços, e método minúsculo', () => {
  const r = validarPedido({ metodo: 'post', url: '  httpbin.org/get ', cabecalhosTexto: '', corpo: '' });
  assert.equal(r.ok, true);
  assert.equal(r.pedido.url, 'https://httpbin.org/get');
  assert.equal(r.pedido.metodo, 'POST');
});
test('url inválida → erro no campo url', () => {
  assert.deepEqual(validarPedido({ metodo: 'GET', url: 'http://', cabecalhosTexto: '', corpo: '' }).campo, 'url');
});
test('domínio fora do desafio → erro no campo url', () => {
  const r = validarPedido({ metodo: 'GET', url: 'https://google.com', cabecalhosTexto: '', corpo: '' }, d('200'));
  assert.equal(r.ok, false); assert.equal(r.campo, 'url'); assert.match(r.erro, /httpbin\.org/);
});
test('cabeçalhos "Nome: valor" por linha; linha sem ":" → erro', () => {
  const ok = validarPedido({ metodo: 'GET', url: 'httpbin.org/get', cabecalhosTexto: 'Authorization: Bearer x\nX-A: 1', corpo: '' });
  assert.deepEqual(ok.pedido.cabecalhos, { Authorization: 'Bearer x', 'X-A': '1' });
  assert.equal(validarPedido({ metodo: 'GET', url: 'httpbin.org/get', cabecalhosTexto: 'quebrado', corpo: '' }).campo, 'cabecalhos');
});
test('corpo JSON inválido com Content-Type json → erro no corpo', () => {
  const r = validarPedido({ metodo: 'POST', url: 'jsonplaceholder.typicode.com/posts', cabecalhosTexto: 'Content-Type: application/json', corpo: '{title:' });
  assert.equal(r.campo, 'corpo');
});
test('acerto para a solução de cada desafio real', () => {
  const casos = [
    ['200', 'GET', 'https://httpbin.org/get', resp(200)],
    ['404', 'GET', 'https://jsonplaceholder.typicode.com/posts/99999', resp(404)],
    ['201', 'POST', 'https://jsonplaceholder.typicode.com/posts', resp(201)],
    ['405', 'POST', 'https://httpbin.org/get/', resp(405)],
    ['401', 'GET', 'https://httpbin.org/bearer', resp(401)],
    ['302', 'GET', 'https://httpbin.org/redirect-to?url=/get', resp(200, { redirecionado: true })],
  ];
  for (const [id, metodo, url, r] of casos)
    assert.equal(verificarTentativa(d(id), { metodo, url, cabecalhos: {}, corpo: '' }, r).resultado, 'acerto', id);
});
test('atalho /status/404 no desafio 404 → atalho', () => {
  const p = { metodo: 'GET', url: 'https://httpbin.org/status/404', cabecalhos: {}, corpo: '' };
  assert.equal(verificarTentativa(d('404'), p, resp(404)).resultado, 'atalho');
});
test('código diferente → diferente, com esperado e recebido', () => {
  const p = { metodo: 'GET', url: 'https://httpbin.org/get', cabecalhos: {}, corpo: '' };
  assert.deepEqual(verificarTentativa(d('405'), p, resp(200)), { resultado: 'diferente', esperado: 405, recebido: 200 });
});
test('302 sem redirecionamento → diferente', () => {
  const p = { metodo: 'GET', url: 'https://httpbin.org/get', cabecalhos: {}, corpo: '' };
  assert.equal(verificarTentativa(d('302'), p, resp(200)).resultado, 'diferente');
});
```

E em `tests/desafios.test.js`: os ids de `DESAFIOS` são exatamente `['200','404','201','405','401','302']`, nessa ordem, com níveis `[1,1,1,2,2,2]`. Os ids de `TEORIA` são `['418','500','503']`. Todo desafio tem 3 dicas, `passoAPasso.length >= 2` e `altGato` não vazio.

- [ ] **Step 3: Rodar `npm test`.** Esperado: FAIL, porque os módulos ainda não existem.

- [ ] **Step 4: Escrever `js/desafios.js`** com estas regras de verificação (os textos ficam a critério de quem constrói, em português, curtos e no tom de jogo):

| id | nivel | inicial.url | verificar |
|---|---|---|---|
| 200 | 1 | `https://httpbin.org/` | status 200, metodos `['GET']`, url `/^https:\/\/httpbin\.org\/get\/?(\?.*)?$/` |
| 404 | 1 | `https://jsonplaceholder.typicode.com/` | status 404, `['GET']`, `/^https:\/\/jsonplaceholder\.typicode\.com\/posts\/\d+\/?$/` |
| 201 | 1 | `https://jsonplaceholder.typicode.com/` | status 201, `['POST']`, `/^https:\/\/jsonplaceholder\.typicode\.com\/posts\/?$/` |
| 405 | 2 | `https://httpbin.org/get` | status 405, `['POST','PUT','PATCH','DELETE']`, `/^https:\/\/httpbin\.org\/get\/?$/` |
| 401 | 2 | `https://httpbin.org/` | status 401, `['GET']`, `/^https:\/\/httpbin\.org\/bearer\/?$/` |
| 302 | 2 | `https://httpbin.org/` | status 200, `['GET']`, `/^https:\/\/httpbin\.org\/(redirect-to\?.+\|redirect\/\d+)$/`, `redirecionado: true` |

`TEORIA`: 418, 500 e 503, com `url: https://httpbin.org/status/{código}`. O `cenario` de cada um explica onde esse código aparece na vida real. O 201 tem `inicial.cabecalhos: 'Content-Type: application/json'` e um exemplo de `corpo` em JSON. O `cenario` do 302 explica que o `fetch` segue o redirecionamento sozinho.

- [ ] **Step 5: Implementar `js/verificar.js`.**
  - Normalização: `trim`; prefixar `https://` quando não houver esquema; validar com `new URL`; método em maiúsculas.
  - Domínio permitido: o host de `desafio.inicial.url`. A mensagem de erro cita esse host.
  - "Bateu o código": `status === verificar.status` e, se `verificar.redirecionado`, também `resposta.redirecionado === true`.
  - "Bateu o caminho": o método está em `metodos` e a URL casa com a regex.
  - Código e caminho batem → `acerto`. Só o código bate → `atalho`. Senão → `diferente`.

- [ ] **Step 6: Rodar `npm test`.** Esperado: PASS.

- [ ] **Step 7: Commit:** `git add . && git commit -m "feat: dados dos desafios e verificação das tentativas"`

---

### Task 2: Progresso e geração de código fetch/curl

**Files:**
- Create: `js/progresso.js`, `js/codigo.js`
- Test: `tests/progresso.test.js`, `tests/codigo.test.js`

**Interfaces:**
- Consumes: `Pedido`, `DESAFIOS` (Task 1)
- Produces:
  - Tipo `Progresso = { concluidos: Record<string, 1|2|3>, teoriaVista: string[], xp: number, som: boolean }`
  - `CHAVE = 'request-cat:progresso'`
  - `carregarProgresso(storage = globalThis.localStorage): Progresso`. O padrão é `{ concluidos:{}, teoriaVista:[], xp:0, som:false }` quando o storage falta, lança erro ou tem JSON inválido.
  - `salvarProgresso(p: Progresso, storage = globalThis.localStorage): void`. Nunca lança erro.
  - `registrarAcerto(p, id, ajuda: 'sem'|'dicas'|'passo'): { progresso: Progresso, estrelas: number, xpGanho: number }`. Puro. Guarda a melhor nota de estrelas e o XP é a diferença × 10.
  - `registrarTeoria(p, id): { progresso, xpGanho }`. Dá +5 só na primeira vez.
  - `nivelLiberado(p, nivel: number, desafios = DESAFIOS): boolean`. O nível 1 está sempre liberado. O nível n exige todos os desafios do nível n−1 concluídos. O laboratório usa `nivelLiberado(p, 3)`.
  - `gerarFetch(pedido: Pedido): string` e `gerarCurl(pedido: Pedido): string`

- [ ] **Step 1: Escrever os testes que falham.**
  - `progresso.test.js`:
    - Storage falso (`{ getItem, setItem }` com um Map): ida e volta preserva o objeto.
    - `getItem` que lança erro → o padrão.
    - `getItem` devolvendo `'{quebrado'` → o padrão.
    - `setItem` que lança erro → `salvarProgresso` não lança.
    - `registrarAcerto(vazio,'200','dicas')` → estrelas 2, xpGanho 20. Em seguida `'sem'` → estrelas 3, xpGanho 10. Em seguida `'passo'` → estrelas continuam 3, xpGanho 0.
    - `registrarTeoria` duas vezes → xpGanho 5, depois 0.
    - `nivelLiberado`: nível 2 é false até 200, 404 e 201 estarem concluídos. Nível 3 é false até 405, 401 e 302 estarem concluídos.
  - `codigo.test.js`:
    - `gerarFetch({metodo:'GET',url:'https://httpbin.org/get',cabecalhos:{},corpo:''})` contém `await fetch('https://httpbin.org/get'` e não contém `body`.
    - Com POST, cabeçalho `Content-Type: application/json` e corpo `{"a":1}`: contém `method: 'POST'`, `'Content-Type': 'application/json'` e `body:`.
    - `gerarCurl` com os mesmos dados → `curl -i -X POST 'https://…/posts' -H 'Content-Type: application/json' -d '{"a":1}'`.
    - `gerarCurl` com GET → `curl -i 'https://httpbin.org/get'`, sem `-X`.
    - Aspa simples no corpo é escapada no curl como `'\''`.
- [ ] **Step 2: Rodar `npm test`.** Esperado: FAIL.
- [ ] **Step 3: Implementar `js/progresso.js` e `js/codigo.js`** com as assinaturas acima.
- [ ] **Step 4: Rodar `npm test`.** Esperado: PASS.
- [ ] **Step 5: Commit:** `git commit -am "feat: progresso salvo e geração de fetch/curl"` (fazer `git add` dos arquivos novos antes).

---

### Task 3: Cliente da API com carregamento, erros e tempo limite

**Files:**
- Create: `js/api.js`
- Test: `tests/api.test.js`

**Interfaces:**
- Consumes: `Pedido`, `Resposta` (Task 1)
- Produces:
  - `class ErroApi extends Error { tipo: 'rede'|'tempo' }`
  - `enviarRequisicao(pedido: Pedido, { tempoLimite = 10000, fetchFn = globalThis.fetch } = {}): Promise<Resposta>`. Status ≠ 2xx **não** é erro: só resolve com a `Resposta`. O corpo é lido como texto, os cabeçalhos viram um objeto simples, e o `body` só é enviado quando `corpo !== ''` e o método não é GET/HEAD.

- [ ] **Step 1: Escrever os testes que falham** com um `fetchFn` falso.
  - Uma resposta falsa `{ status: 404, statusText: 'Not Found', redirected: false, url: 'u', headers: new Headers({'content-type':'text/plain'}), text: async () => 'x' }` → resolve com `{ status: 404, redirecionado: false, cabecalhos: {'content-type':'text/plain'}, corpo: 'x' }`.
  - Um `fetchFn` que rejeita com `TypeError('Failed to fetch')` → rejeita com `ErroApi` e `tipo === 'rede'`.
  - Um `fetchFn` que só rejeita quando `opts.signal` dispara o abort, com `tempoLimite: 20` → `ErroApi` com `tipo === 'tempo'`.
  - Um GET com `corpo: 'abc'` → o `fetchFn` recebe `opts.body === undefined`.
- [ ] **Step 2: Rodar `npm test`.** Esperado: FAIL.
- [ ] **Step 3: Implementar com `AbortController` e `setTimeout`,** limpando o timer no `finally`.
- [ ] **Step 4: Rodar `npm test`.** Esperado: PASS.
- [ ] **Step 5: Commit:** `"feat: cliente da API com timeout e tratamento de erros"`

---

### Task 4: Casca HTML e visual neon responsivo

**Files:**
- Create: `index.html`, `css/base.css`, `css/componentes.css`, `css/animacoes.css`
- Test: `tests/contraste.test.js`

**Interfaces:**
- Produces, para a Task 5:
  - `index.html` com `<header>` (logo "Request Cat" + `<span id="xp">` + `<button id="botao-som" aria-pressed="false" aria-label="Ativar som">🔇</button>`), `<main id="app">`, `<footer>` com crédito para http.cat, httpbin e JSONPlaceholder. Carrega `<script type="module" src="js/main.js">`.
  - Classes CSS: `.botao` (3D, `.botao--rosa`, `.botao--ciano`), `.chip` e `.chip--ativo`, `.trilha`, `.no` (`.no--feito`, `.no--atual`, `.no--bloqueado`), `.desafio`, `.campo` e `.campo--erro`, `.dica`, `.resultado` (`.resultado--acerto`, `.resultado--atalho`, `.resultado--diferente`, `.resultado--erro`), `.carregando`, `.codigo-gerado`, `.cartao-teoria`, `.estrelas`.
  - Tokens no `:root`: `--fundo`, `--superficie`, `--texto`, `--texto-suave`, `--rosa`, `--ciano`, `--verde`, `--amarelo`, `--borda`.

- [ ] **Step 1: Escrever o teste que falha em `tests/contraste.test.js`.**
  - O teste lê `css/base.css`, extrai os valores hex dos tokens e calcula a razão de contraste WCAG.
  - Afirma ≥ 4,5 para: texto/fundo, texto/superfície, texto-suave/superfície, rosa/fundo, ciano/fundo, verde/superfície, amarelo/superfície e fundo/rosa (texto do botão rosa).
- [ ] **Step 2: Rodar `npm test`.** Esperado: FAIL.
- [ ] **Step 3: Escrever o HTML e os três CSS.**
  - Mobile-first. A partir de `min-width: 900px`, Grid com a trilha à esquerda (≈320px) e o desafio à direita.
  - Linhas de TV antiga no `body` via `repeating-linear-gradient`.
  - `:focus-visible` com contorno ciano de 3px.
  - Botões 3D: `box-shadow` inferior que some no `:active` com `translateY(4px)`.
  - `texto-suave` = `#a99fd0`.
- [ ] **Step 4: Rodar `npm test`.** Esperado: PASS.
- [ ] **Step 5: Verificação manual.**
  - Subir o site com `python -m http.server 8000` e abrir `http://localhost:8000`.
  - No DevTools, em 375px e 1280px, a casca aparece sem rolagem horizontal, com as fontes carregadas.
- [ ] **Step 6: Commit:** `"feat: casca semântica e visual neon responsivo"`

---

### Task 5: Trilha, tela do desafio e fluxo completo

**Files:**
- Create: `js/tela.js`, `js/main.js`

**Interfaces:**
- Consumes: tudo das Tasks 1 a 4. Os sons entram na Task 7 através de `sons.tocar(nome)`. Até lá, o `main.js` usa um objeto `{ tocar(){} }` provisório.
- Produces:
  - `renderTrilha(el, desafios, progresso, aoEscolher: (id) => void)`
  - `renderDesafio(el, desafio, aoEnviar: (bruto, ajuda) => void, aoVoltar: () => void): { mostrarCarregando(), mostrarResultado(verificacao, resposta, pedido), mostrarErroCampo(campo, erro), mostrarErroApi(erro: ErroApi, tentarDeNovo) }`
  - `mostrarConquista(el, { estrelas, xpGanho, desbloqueou: boolean })`

- [ ] **Step 1: Implementar o `renderTrilha`.**
  - Três seções de nível ("Nível 1 · O básico", "Nível 2 · Na prática", "Laboratório · Teoria").
  - Cada nó é um `<button>` com o código, o estado (`.no--feito` com estrelas, `.no--atual` ou `.no--bloqueado` desativado) e um `aria-label` como "Desafio 405, bloqueado".
- [ ] **Step 2: Implementar o `renderDesafio`.**
  - Selo com o código, título, objetivo e três chips de ajuda (Sem ajuda / Dicas / Passo a passo).
  - **Dicas** libera uma dica por clique ("Mostrar dica 2/3"). **Passo a passo** mostra a lista inteira.
  - A ajuda registrada é a maior usada na tentativa (`passo` > `dicas` > `sem`).
  - Formulário: `<select>` de método (GET, POST, PUT, PATCH, DELETE), URL pré-preenchida com `inicial.url`, `<details>` "Cabeçalhos e corpo" com dois `<textarea>` pré-preenchidos com `inicial`, e o botão Enviar.
- [ ] **Step 3: Implementar o fluxo no `main.js`.**
  - Sequência do envio: `validarPedido`, depois `mostrarErroCampo` em caso de erro. Senão: `mostrarCarregando` (botão desativado, animação `.carregando`, som `carregando`), `enviarRequisicao`, `verificarTentativa`, `mostrarResultado`.
  - Em caso de `ErroApi`: `mostrarErroApi` com o texto de "sem conexão" ou de "a API está demorando" e o botão "Tentar de novo".
  - O `mostrarResultado` exibe:
    - status recebido e `statusText`, a imagem `https://http.cat/{status}` com `alt` "Gato ilustrando o código {status} {statusText}", e os cabeçalhos e o corpo, este cortado em 2 000 caracteres;
    - o `fetch` e o `curl` gerados, cada um com botão "Copiar" (`navigator.clipboard`, com try/catch);
    - a mensagem conforme o resultado: acerto, "Deu {status}, mas pelo atalho 😼 Tente provocar o erro de verdade." ou "O servidor respondeu {recebido}, o desafio pede {esperado}.";
    - no 302, o texto "302 → 200 (o fetch seguiu o redirecionamento)".
  - O resultado fica numa região `aria-live="polite"`.
  - No acerto: `registrarAcerto`, `salvarProgresso`, `mostrarConquista` (estrelas, "+{xp} XP", "Nível desbloqueado!" se mudou), e atualiza o `#xp` e a trilha.
- [ ] **Step 4: Verificação manual em `http://localhost:8000`.**
  - Resolver os 6 desafios com as soluções da Task 1. Cada um mostra a mensagem de acerto e o gato certo.
  - `/status/404` no desafio 404 mostra "pelo atalho".
  - Domínio errado mostra o aviso no campo sem enviar (Review Focus 1).
  - JSON inválido no 201 mostra o aviso no corpo (Review Focus 2).
  - DevTools → Network → Offline e Enviar mostram a mensagem de rede, e "Tentar de novo" funciona depois de voltar a ficar online (Review Focus 4).
  - Clique duplo rápido em Enviar faz uma requisição só na aba Network (Review Focus 5).
  - Recarregar a página mantém o progresso e o XP.
  - Tudo funciona só com teclado (Tab, Enter, Espaço) e em 375px.
- [ ] **Step 5: Commit:** `"feat: trilha, tela do desafio e fluxo de requisição"`

---

### Task 6: Laboratório de teoria

**Files:**
- Modify: `js/tela.js`, `js/main.js`

**Interfaces:**
- Consumes: `TEORIA`, `registrarTeoria`, `nivelLiberado(p, 3)`, `enviarRequisicao`
- Produces: `renderLaboratorio(el, teoria, progresso, aoVer: (id) => void, aoVoltar)`, que devolve `{ mostrarCarregando(id), mostrarResposta(id, resposta), mostrarErroApi(id, erro, tentarDeNovo) }`

- [ ] **Step 1: Implementar.**
  - Um `.cartao-teoria` por código, com selo, título, cenário e o aviso "Aqui não dá pra provocar esse código de verdade, só ver ele acontecer."
  - Botão "Ver acontecer", que faz `GET` em `teoria.url` com o mesmo carregamento e o mesmo tratamento de erro.
  - O resultado mostra o status e o gato.
  - Na primeira vez, aplica `registrarTeoria` e mostra "+5 XP".
  - Sem estrelas e sem modos de ajuda. O nó da trilha fica bloqueado até `nivelLiberado(p, 3)`.
- [ ] **Step 2: Verificação manual.**
  - Com o nível 2 incompleto, o laboratório está bloqueado. Com o nível completo, os três cartões funcionam.
  - Ver o 418 duas vezes dá XP só na primeira.
- [ ] **Step 3: Commit:** `"feat: laboratório de teoria (418, 500, 503)"`

---

### Task 7: Sons 8-bit e botão de som

**Files:**
- Create: `js/sons.js`
- Modify: `js/main.js`

**Interfaces:**
- Produces: `criarSons(ligadoInicial: boolean): { tocar(nome: 'clique'|'carregando'|'acerto'|'erro'|'dica'|'desbloqueio'): void, ligado(): boolean, alternar(): boolean }`

- [ ] **Step 1: Implementar.**
  - Criar o `AudioContext` de forma preguiçosa, só no primeiro `tocar` com o som ligado (o navegador exige um gesto do usuário antes).
  - Cada som é uma sequência de notas com `OscillatorNode` (`square`/`triangle`) e um envelope curto no `GainNode`. Volume máximo de 0,15.
  - `acerto`: arpejo ascendente C5–E5–G5–C6. `erro`: duas notas graves descendentes, `sawtooth`, 120 ms cada. `desbloqueio`: fanfarra de 5 notas.
  - Com o som desligado, `tocar` não faz nada. Se a Web Audio não existir, tudo vira no-op.
- [ ] **Step 2: Ligar ao `main.js`.**
  - `criarSons(progresso.som)`.
  - O `#botao-som` alterna o som, atualiza o ícone 🔇/🔊, o `aria-pressed` e o `aria-label`, e salva `progresso.som`.
  - Chamar `tocar` em cada momento da tabela do spec, seção 6.6.
- [ ] **Step 3: Verificação manual.**
  - Primeira visita: o ícone é 🔇 e nada toca.
  - Depois de ligar, cada momento toca o seu som. A escolha continua depois de recarregar.
- [ ] **Step 4: Commit:** `"feat: efeitos sonoros 8-bit com botão de som"`

---

### Task 8: README, deploy e texto da entrega

**Files:**
- Create: `README.md`

- [ ] **Step 1: Escrever o `README.md`.**
  - O que é o site e o link do deploy.
  - Como rodar localmente (`python -m http.server 8000`) e os testes (`npm test`).
  - **Como adicionar um desafio novo**, com um exemplo de bloco comentado de `desafios.js` e o significado de cada campo de `verificar`.
  - Créditos das APIs.
- [ ] **Step 2: Rodar `npm test`.** Esperado: tudo PASS. Commit: `"docs: README com guia para novos desafios"`.
- [ ] **Step 3:** Mover `[Não lançado]` para `[1.0.0] - 2026-11-30` no CHANGELOG, mudar a versão do `package.json` para `1.0.0`, abrir o PR e fazer o merge.
- [ ] **Step 4 (precisa do usuário): ativar o GitHub Pages.**
  - No repositório, em Settings → Pages → Source: "Deploy from a branch", branch `main`, pasta `/ (root)`.
  - Esperar o link `https://<usuario>.github.io/request-cat/` ficar disponível.
- [ ] **Step 5: Verificar no ar.**
  - Abrir o link publicado e resolver o desafio 200.
  - Conferir que o CSS, as fontes, os gatos e o som carregam. Os caminhos são relativos, sem `/` no início.
- [ ] **Step 6:** Na `main` atualizada: `git tag -a v1.0.0 -m "Entrega da avaliação prática"` e `git push origin v1.0.0`. Atualizar o link do deploy no README num PR pequeno `docs:`.
- [ ] **Step 7: Redigir o parágrafo do PDF de entrega** (API escolhida + propósito) e entregar ao usuário junto com os dois links. O nome completo, ele mesmo preenche.
