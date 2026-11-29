# Request Cat: três trilhas. Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:**
- Ajustar a Rota dos Pedidos: método em branco, "Próxima fase" e Nível 3 de cabeçalhos.
- Generalizar o jogo num motor de trilhas, com a Oficina de Tags.
- Se der tempo, a Toca do Hacker.

**Architecture:**
- Cada trilha é um módulo de dados em `js/trilhas/`, listado em `js/trilhas/index.js`.
- O motor (estrelas, ajuda, níveis, "Próxima fase", "Saiba mais", progresso) é um só.
- Cada fase tem um `tipo`, e cada tipo tem a sua área de interação e a sua conferência pura (`js/fases/`).
- O HTML do jogador vira uma árvore simples, conferida por regras puras, e é mostrado num iframe com `sandbox`.

**Tech Stack:** HTML5, CSS, JS puro (módulos ES), `node --test` no Node 24, `crypto.subtle`, sem build e sem dependências.

**Spec:** `docs/superpowers/specs/2026-11-28-request-cat-trilhas-design.md`. Complementa as specs anteriores em `docs/superpowers/specs/`.

## Global Constraints

- **Ordem de entrega:**
  - bloco A (Tasks 19–21), bloco B (Tasks 22–24), bloco C (Task 25), docs (Task 26);
  - cada task termina com `npm test` passando e o site funcionando;
  - uma branch por task (`tarefa/<N>-<nome>`), cada uma saindo da branch da task anterior. O autor faz os merges na ordem;
  - Conventional Commits em português, com o trailer `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- **Código:**
  - vanilla, sem dependências, sem build;
  - no app, o DOM é montado com o helper `el()` de `js/tela.js`, sem `innerHTML`;
  - o HTML do jogador só vai para o `srcdoc` de um `<iframe sandbox>` **sem** `allow-scripts`;
  - os ids de fase atuais (`'200'`, `'404'`, `'201'`, `'405'`, `'401'`, `'302'`) **não mudam**. Os ids são únicos entre todas as trilhas, e os novos têm prefixo (`tag-`, `flag-`).
- **Acessibilidade:**
  - contraste de pelo menos 4,5:1: toda cor nova de texto vira token em `:root` de `css/base.css` e entra em `tests/contraste.test.js`;
  - `prefers-reduced-motion`; teclado; foco visível; 320px sem rolagem horizontal da página.
- **Regras de estrelas e XP**, as mesmas em todas as trilhas:
  - sem ajuda vale 3★, com dicas 2★, com passo a passo 1★, e vale a maior ajuda usada;
  - XP = estrelas × 10;
  - replay não dá XP nem muda as estrelas;
  - "Saiba mais" não conta como ajuda.
- **Textos:**
  - dicas e `saibaMais` passam pelo `semResposta` de `tests/regras.js`;
  - na Oficina, as palavras proibidas têm sinal de tag (`<nav`, `type="date"`); na Toca, a flag e o seu miolo;
  - pt-BR, sem "provoque"/"provocou", sem o nome do autor;
  - as mensagens citam "código de status" pelo nome.
- **Servidor e navegador:**
  - um servidor estático já roda em `http://localhost:8000`. Nunca iniciar, parar ou matar servidores, python ou Chrome;
  - Chrome headless só via CDP, fechado com `Browser.close`.

## Review Focus

1. **Progresso salvo de quem já jogou a 1.0.0** (sem `trilha`, com `resolvidos` só de pedido). Tem que carregar sem perder estrelas nem XP e abrir na Rota dos Pedidos. Testes na Task 22.
2. **Lixo no localStorage**: `trilha` com id inexistente, `resolvidos` com formato de outro tipo, `concluidos` com ids de fases que não existem mais. Nada disso pode quebrar o carregamento nem a trilha. Testes na Task 22.
3. **HTML hostil do jogador** na Oficina (`<script>`, `onerror=`, `<iframe>`, `<meta http-equiv=refresh>`, texto enorme, HTML vazio ou malformado). Nada executa, a página não navega, a conferência responde. Testes na Task 23.
4. **"Próxima fase" no fim de um nível bloqueado ou da trilha**, e no replay. Nunca abre fase bloqueada; vira "Voltar à trilha". Testes na Task 20.
5. **Flag com espaços nas pontas, maiúsculas ou sem `miau{}`.** Espaços nas pontas são removidos, e o resto conta como errado. Sem `crypto.subtle` (contexto não seguro), aparece uma mensagem clara, e não uma exceção. Testes na Task 25.

---

### Task 19: Método em branco

**Files:**
- Modify: `js/desafios.js` (`inicial.metodo: ''` em 404, 201, 405, 401 e 302; o 200 continua `'GET'`), `js/tela.js` (select do método), `js/verificar.js` (`validarPedido`)
- Test: `tests/verificar.test.js`, `tests/desafios.test.js`

**Interfaces:**
- Produces:
  - `validarPedido({ metodo: '' , ... }, desafio)` → `{ ok: false, campo: 'metodo', erro: 'Escolha um método.' }`. Confere o método antes da URL;
  - `inicial.metodo` pode ser `''`.

- [ ] **Step 1: Testes que falham.**
  - Em `tests/verificar.test.js`: `validarPedido: método vazio pede para escolher`. Com `metodo: ''` e uma URL válida, espera `deepEqual` com o retorno acima.
  - Em `tests/desafios.test.js`:
    - `só o aquecimento 200 abre com método pronto`: `inicial.metodo === 'GET'` no 200, `=== ''` nas outras fases;
    - o teste atual de `inicial.metodo` passa a aceitar `''`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3: Implementar.**
  - O select ganha uma primeira opção `el('option', { value: '' , disabled: true }, 'Escolha o método')`, selecionada quando `ini.metodo === ''`.
  - "Refazer" (↻) volta para `ini.metodo`.
  - O replay continua mostrando o método salvo.
  - O erro de campo usa o mecanismo existente (`mostrarErroCampo('metodo', …)`). Confira se o campo do método já tem região de erro e `aria-invalid`; se não tiver, crie como nos outros campos.
- [ ] **Step 4:** `npm test` → PASS. No navegador, a fase 404 abre com "Escolha o método", e enviar sem escolher mostra o erro.
- [ ] **Step 5: Commit** em `tarefa/19-metodo-em-branco`: `feat: fases abrem com o método em branco`.

---

### Task 20: "Próxima fase ▶" e nome "Rota dos Pedidos"

**Files:**
- Modify: `js/tela.js` (`proximaFase`, `mostrarConquista`, título da trilha), `js/main.js`, `css/componentes.css`
- Test: `tests/tela.test.js`

**Interfaces:**
- Produces:
  - `export function proximaFase(fases, progresso, idAtualDaFase)` → `string | null`: a primeira fase **depois** de `idAtualDaFase`, na ordem de `fases`, que esteja liberada (`nivelLiberado(progresso, fase.nivel, fases)`) e não concluída. Se não houver, procura desde o começo da lista. Se não houver nenhuma, `null`. Não conta o laboratório.
  - `mostrarConquista(el, { …, aoProxima })`:
    - com `aoProxima(id)` e um próximo id, mostra o botão "Próxima fase ▶";
    - com próximo `null`, mostra "Voltar à trilha", que chama o voltar existente.
    - Recebe `{ proxima: string|null, aoProxima, aoVoltar }`.
  - Constante `NOME_ROTA = 'Rota dos Pedidos'`, mostrada como `<h2>` acima dos níveis da trilha. O `aria-label` da trilha vira `'Rota dos Pedidos'`.

- [ ] **Step 1: Testes que falham** (`tests/tela.test.js`):
  - `proximaFase: vai para a seguinte liberada e não feita`: com o progresso vazio e o id `'200'`, devolve `'404'`;
  - `proximaFase: pula as concluídas`;
  - `proximaFase: não abre nível bloqueado`: com o Nível 1 incompleto a partir da última fase do Nível 1, devolve a primeira não feita do Nível 1, e não uma do 2;
  - `proximaFase: trilha completa devolve null`;
  - `proximaFase: no replay de uma fase do meio, devolve a próxima não feita`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implementar.** Em `main.js`, `executar` passa `proxima: proximaFase(DESAFIOS, progresso, desafio.id)` e `aoProxima: (id) => escolher(id)` para `mostrarConquista`. O laboratório não ganha o botão.
- [ ] **Step 4:** PASS. No navegador, a 320px, acertar o 200 mostra "Próxima fase ▶" e o botão abre o 404. Na última fase liberada, aparece "Voltar à trilha".
- [ ] **Step 5: Commit** em `tarefa/20-proxima-fase`: `feat: botão Próxima fase e trilha Rota dos Pedidos`.

---

### Task 21: Nível 3 · Cabeçalhos

**Files:**
- Modify: `js/desafios.js` (5 fases novas, `nivel: 3`), `js/tela.js` (`NOMES_NIVEL[3] = 'Nível 3 · Cabeçalhos'`; posição e regra do laboratório em `renderTrilha` e `idAtual`), `js/main.js` (`abrirLaboratorio`/`niveisLiberados`, se dependerem do último nível), `tests/regras.js` (palavras proibidas das fases novas)
- Test: `tests/desafios.test.js`, `tests/tela.test.js`

**Interfaces:**
- Produces:
  - fases `206`, `416`, `304`, `412` e `406`, nessa ordem, com os campos e regras da tabela 3.4 da spec;
  - o laboratório libera com `nivelLiberado(progresso, 3, DESAFIOS)` (Nível 2 completo), e não "último nível + 1";
  - em `renderTrilha`, o nó do laboratório fica entre a seção do Nível 2 e a do Nível 3.

- [ ] **Step 1: Testes que falham.**
  - Em `tests/tela.test.js`:
    - `laboratório libera ao concluir o Nível 2, mesmo com o Nível 3 por fazer`;
    - `idAtual: com o Nível 2 completo e a teoria por ver, aponta para o laboratório`;
    - `idAtual: com a teoria vista, aponta para a primeira fase do Nível 3`.
    - O laboratório vem antes do Nível 3 no mapa (spec 3.4), e `idAtual` segue essa ordem.
  - Em `tests/desafios.test.js`, as fases novas passam pelos testes de formato que já existem.
  - Em `tests/regras.js`, adicione as palavras proibidas: 206/416 → `range/`, `bytes=`; 304/412 → `etag/`, `if-none-match`, `if-match`; 406 → `/image`, `text/plain`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Dados das 5 fases.**
  - `inicial`: `{ metodo: '', url: 'https://httpbin.org/' }`, sem cabeçalhos.
  - `verificar` como na tabela da spec. A URL não pode aceitar `/status/`.
  - Dicas no padrão das anteriores (conceito, sem rota nem nome de cabeçalho exato na dica 1; a dica 3 pode citar o **tipo** de cabeçalho em linguagem comum).
  - `passoAPasso` com o pedido completo.
  - `saibaMais`, `estudo: 'http'`, `altGato` (confira que `https://http.cat/{código}` existe para cada um).
- [ ] **Step 4: Conferência no navegador**, obrigatória, em `http://localhost:8000`. Resolva cada fase pelo passo a passo e confirme o status que a tela mostra.
  - Se o `fetch` não entregar 304 ou 206, siga a seção 3.4 da spec: tire a fase e anote no relatório. O nível precisa ficar com pelo menos 3 fases.
- [ ] **Step 5:** `npm test` → PASS.
- [ ] **Step 6: Commit** em `tarefa/21-nivel-cabecalhos`: `feat: Nível 3 com códigos de cabeçalho`.

---

### Task 22: Motor de trilhas

**Files:**
- Create:
  - `js/trilhas/pedidos.js`: `{ id: 'pedidos', nome: 'Rota dos Pedidos', niveis, fases: DESAFIOS, boasVindas }`. Os dados continuam em `js/desafios.js`, e cada fase ganha `tipo: 'pedido'`;
  - `js/trilhas/index.js`.
- Modify: `js/progresso.js`, `js/tela.js`, `js/main.js`, `css/componentes.css`
- Test: `tests/trilhas.test.js` (novo), `tests/progresso.test.js`, `tests/tela.test.js`

**Interfaces:**
- **Produces, `js/trilhas/index.js`:**
  - `export const TRILHAS`: lista das trilhas na ordem das abas;
  - `export function trilhaPorId(id)` → trilha, ou a primeira se o id não existir;
  - `export function acharFase(id)` → `{ trilha, fase } | null`.
- **Produces, `js/progresso.js`:**
  - padrão com `trilha: 'pedidos'`;
  - `carregarProgresso` aceita `trilha` só se for string, senão usa `'pedidos'` (o motor resolve ids desconhecidos com `trilhaPorId`);
  - `resolvidos[id]` pode ser:
    - o objeto do pedido (como hoje);
    - `{ codigo: string }`;
    - `{ opcao: string }`;
    - `{ flag: true }`.
  - Entradas inválidas são **descartadas uma a uma**, sem invalidar todas.
  - `export function definirTrilha(p, id)` → novo progresso;
  - `registrarAcerto(p, id, ajuda, resolvido)`: o 4º argumento passa a ser o `resolvido` já no formato do tipo. Para `pedido`, continua aceitando os campos crus, como hoje.
- **Produces, tela:**
  - `renderAbas(el, trilhas, idAtivo, aoTrocar)`: `role="tablist"`, botões `role="tab"` com `aria-selected` e `aria-controls`, setas esquerda/direita e Home/End, ativação automática;
  - `renderTrilha(el, trilha, progresso, aoEscolher)`: recebe a trilha inteira. Usa `trilha.niveis` e o `selo` da fase (`fase.codigo` na Rota, `fase.selo` nas outras). O laboratório só aparece na trilha `pedidos`;
  - a parte comum da tela de fase (barra Voltar e ↻, cabeça com selo, título, objetivo e cenário, "Saiba mais", botões 💡 e Passo a passo, aviso de ajuda, região de resultado, conquista e "Próxima fase") sai de `renderDesafio` para `export function renderCasca(el, fase, { concluido, aoVoltar, aoRefazer, aoSaibaMais })`. Ela devolve `{ corpo, regiao, ajudaUsada(), marcarConcluida(), ativo() }`, onde `corpo` é onde o tipo monta a sua área;
  - `renderDesafio` (tipo `pedido`) passa a usar `renderCasca` sem mudar o comportamento.
- **`main.js`:**
  - guarda a trilha ativa (`progresso.trilha`) e desenha as abas acima do mapa;
  - `escolher(id)` usa `acharFase`;
  - "Jogar" abre a trilha salva;
  - as boas-vindas vêm de `trilha.boasVindas` (`{ titulo, paragrafos }`).
  - Enquanto só existir a trilha `pedidos`, as abas aparecem com uma só aba.

- [ ] **Step 1: Testes que falham.**
  - `tests/trilhas.test.js`:
    - ids únicos entre todas as trilhas;
    - todo `tipo` conhecido;
    - todo `nivel` começa em 1, sem pular;
    - `trilhaPorId('xyz')` devolve a primeira;
    - `acharFase('404')`.
  - `tests/progresso.test.js`:
    - `progresso da 1.0.0 sem trilha carrega na Rota`;
    - `trilha inválida (número) vira pedidos`;
    - `resolvidos com uma entrada inválida descarta só ela`;
    - `registrarAcerto guarda { codigo }` e `{ opcao }`;
    - `definirTrilha`.
  - `tests/tela.test.js`: os testes existentes de `idAtual`/trilha continuam passando, com a assinatura nova onde mudou.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implementar.** Refatoração sem mudança visível na Rota, além das abas.
- [ ] **Step 4:** `npm test` → PASS. No navegador:
  - a Rota funciona igual: acerto, replay, ↻, dicas, Saiba mais, Próxima fase e desafio hacker;
  - um progresso antigo colado no localStorage carrega;
  - as abas funcionam pelo teclado.
- [ ] **Step 5: Commit** em `tarefa/22-motor-trilhas`: `refactor: motor de trilhas com abas e casca de fase comum`.

---

### Task 23: Tipos `escolha` e `codigo` (com a prévia)

**Files:**
- Create: `js/fases/arvore.js`, `js/fases/escolha.js`, `js/fases/codigo.js`
- Modify: `js/main.js` (despacho por `fase.tipo`), `css/componentes.css`
- Test: `tests/arvore.test.js`, `tests/fases.test.js`

**Interfaces:**
- **Produces, `js/fases/arvore.js`** (puro, sem DOM global):
  - `export function arvoreDe(no)`: converte um nó DOM qualquer, ou um objeto com a mesma forma, em `{ tag, atributos, filhos, texto }`:
    - `tag` vem em minúsculas;
    - `atributos` é um objeto;
    - `filhos` são só elementos;
    - `texto` é o `textContent` sem espaços nas pontas.
  - Ajudantes para as regras:
    - `todos(arvore, tag)` → lista;
    - `primeiro(arvore, tag)`;
    - `temAtributo(no, nome)`;
    - `dentroDe(arvore, tagFilho, tagPai)` → boolean;
    - `porId(arvore, id)`.
  - `export function conferirCodigo(fase, arvore)` → `{ acerto: boolean, faltando: string[] }` (as `descricao` das regras que falharam).
  - `fase.regras: Array<{ descricao: string, conferir: (arvore) => boolean }>`.
  - `analisarHtml(texto)` usa `DOMParser` e fica em `js/fases/codigo.js` (navegador).
- **Produces, `js/fases/escolha.js`:**
  - `export function conferirEscolha(fase, valor)` → `{ acerto, explicacao }`;
  - `fase.opcoes: Array<{ valor, texto, explicacao }>` e `fase.resposta: valor`;
  - `export function montarEscolha(corpo, fase, { aoConferir, concluido })`: um `fieldset` com `legend` e rádios com rótulo, mais o botão "Conferir". A explicação de uma resposta errada vai numa região `role="status"`.
- **Produces, `js/fases/codigo.js`:**
  - `export function montarCodigo(corpo, fase, { aoConferir, concluido })`:
    - um `<label>` e um `<textarea spellcheck="false">` com `fase.inicial ?? ''`;
    - o botão "Conferir";
    - a lista "O que ainda falta" (`role="status"`);
    - a prévia `el('iframe', { sandbox: '', title: 'Prévia do seu HTML', srcdoc })`, atualizada só no "Conferir".
  - O texto do jogador nunca é anexado ao DOM do app.
  - No celular a prévia fica abaixo da caixa; acima de ~900px, ao lado.
  - Limite de 20 000 caracteres no texto conferido.
- **Consumes:** `renderCasca` e `registrarAcerto(p, id, ajuda, { codigo })` / `{ opcao }` da Task 22.

- [ ] **Step 1: Testes que falham.**
  - `tests/arvore.test.js`:
    - `arvoreDe` com um nó falso aninhado;
    - `todos`, `dentroDe` e `porId`;
    - `conferirCodigo` lista só as regras que falharam;
    - `conferirCodigo` com uma árvore vazia não lança erro.
  - `tests/fases.test.js`:
    - `conferirEscolha` certo e errado, com a explicação da opção;
    - uma fase de exemplo de cada tipo (pode ficar só no teste) passa no fluxo completo de conferência.
  - **HTML hostil (Review Focus 3):**
    - teste de fonte: `js/fases/codigo.js` não contém `innerHTML`, `insertAdjacentHTML` nem `allow-scripts`, e usa `sandbox`;
    - `montarCodigo` corta acima de 20 000 caracteres.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implementar.** Em `main.js`, o despacho é por `fase.tipo`: `pedido` → `renderDesafio`, `escolha` → `renderCasca` + `montarEscolha`, `codigo` → `renderCasca` + `montarCodigo`. O acerto segue o mesmo caminho do pedido: `registrarAcerto`, `salvar`, sons, conquista, "Próxima fase", XP e redesenho da trilha.
- [ ] **Step 4:** PASS. No navegador, com uma fase de exemplo temporária ou a primeira da Task 24:
  - colar `<script>alert(1)</script><img src=x onerror=alert(2)><meta http-equiv="refresh" content="0;url=https://example.com">` não executa nada e não navega;
  - a prévia mostra o HTML;
  - a conferência lista o que falta.
- [ ] **Step 5: Commit** em `tarefa/23-tipos-escolha-codigo`: `feat: fases de escolher a tag e de escrever HTML com prévia isolada`.

---

### Task 24: Oficina de Tags (11 fases)

**Files:**
- Create: `js/trilhas/tags.js`
- Modify: `js/trilhas/index.js` (adiciona a trilha), `tests/regras.js` (palavras proibidas por fase)
- Test: `tests/trilhas.test.js`, `tests/oficina.test.js` (novo)

**Interfaces:**
- Consumes: os tipos da Task 23 e a forma de trilha da Task 22.
- Produces: `{ id: 'tags', nome: 'Oficina de Tags', niveis: { 1: 'Nível 1 · Estrutura', 2: 'Nível 2 · Formulários', 3: 'Nível 3 · Multimídia' }, fases, boasVindas }` com as 11 fases da tabela 4.3 da spec, nessa ordem e com esses ids.

- [ ] **Step 1: Testes que falham.**
  - `tests/oficina.test.js`: para cada fase `codigo`, a resposta do passo a passo, convertida numa árvore montada à mão, passa em todas as regras, e o `inicial` (nas de consertar) **falha** em pelo menos uma.
  - Formato:
    - `escolha` tem 3 ou 4 opções e `resposta` é uma delas;
    - toda fase tem `estudo` em `SECOES_ESTUDO` (`semantica`, `formularios` ou `multimidia`);
    - dicas e `saibaMais` passam em `semResposta`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Escrever as 11 fases.**
  - Textos para iniciantes.
  - Regras objetivas. Ex.: `tag-label`: existe `input[type=email][required]` com `id`, e um `label` com `for` igual a esse id.
  - Gatos por URL do http.cat.
  - Na `tag-video`, o `src` pode ser fictício.
- [ ] **Step 4:** PASS. No navegador, a 320px e a 1280px: as 11 fases resolvidas pelo passo a passo, a aba "Oficina de Tags" e "Próxima fase" ao longo dos níveis.
- [ ] **Step 5: Commit** em `tarefa/24-oficina`: `feat: trilha Oficina de Tags com 11 fases de HTML`.

---

### Task 25: Toca do Hacker (se der tempo)

**Files:**
- Create: `js/fases/flag.js`, `js/trilhas/toca.js`, `js/ctf.js`, `ctf/segredo.json`
- Modify: `index.html` (comentário da flag), `js/trilhas/index.js`, `js/main.js` (efeitos ao abrir cada fase: console, armazenamento, rede, cadeado)
- Test: `tests/toca.test.js`

**Interfaces:**
- **Produces, `js/fases/flag.js`:**
  - `export async function hashFlag(texto)` → SHA-256 hex de `texto.trim()`;
  - `export async function conferirFlag(fase, texto)` → boolean;
  - `export function montarFlag(corpo, fase, { aoConferir, concluido })`:
    - campo com rótulo "Flag", "Conferir" e uma região `role="status"`;
    - se faltar `crypto.subtle`, mostra "Abra o site por https para conferir a flag." e não lança erro.
- **Fases:**
  - `fase.hash`: SHA-256 hex da flag;
  - `fase.aoAbrir?: string`: nome do efeito em `js/ctf.js`: `'console' | 'armazenamento' | 'rede' | 'escondida' | 'cadeado'`. O `main.js` chama `efeitosCtf[fase.aoAbrir]?.(corpo)` ao abrir a fase;
  - níveis, ids e lugares das flags conforme 5.1 e 5.2 da spec. As flags fora do lugar da lição ficam montadas ou codificadas em `js/ctf.js`.

- [ ] **Step 1: Testes que falham** (`tests/toca.test.js`):
  - para cada fase, a flag lida, montada ou decodificada do lugar certo tem `hashFlag` igual a `fase.hash`:
    - comentário do `index.html`;
    - `ctf/segredo.json`;
    - Base64 do enunciado;
    - partes em `js/ctf.js`;
    - senha do cadeado;
  - `js/trilhas/toca.js` não contém `miau{`;
  - `conferirFlag` com espaços nas pontas acerta, e com maiúsculas trocadas erra.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implementar** as 7 fases, os efeitos e os textos. O `saibaMais` de cada fase traz a lição de defesa.
- [ ] **Step 4:** PASS. No navegador, ache as 7 flags pelo caminho da lição: Ctrl+U, console, inspetor, Application, aba Rede e o JS do cadeado.
- [ ] **Step 5: Commit** em `tarefa/25-toca`: `feat: trilha Toca do Hacker com 7 desafios de CTF`.

---

### Task 26: Documentação

**Files:** `README.md`, `CONTRIBUTING.md` (como criar uma fase de cada tipo e uma trilha nova), `CHANGELOG.md` (dentro da 1.0.0), `docs/adr/0008-motor-de-trilhas.md`

- [ ] **Step 1:** Atualizar os quatro documentos conforme o que foi entregue. Se a Task 25 não entrou, não citar a Toca.
- [ ] **Step 2:** `npm test` passa, e nenhum documento tem "provoc".
- [ ] **Step 3: Commit** em `tarefa/26-docs`: `docs: trilhas, motor e tipos de fase`.
