# Request Cat: ajudas de edição nos campos de código. Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fechamento de tags e pares, recuo automático e Tab para recuar nos campos de cabeçalhos, corpo (Rota) e código (Oficina), sem lista de sugestões. Sai como versão 1.2.0.

**Architecture:**
- **`js/editor.js`** tem duas partes:
  - um núcleo puro: funções sobre `{ texto, inicio, fim }` que devolvem um novo estado ou `null`;
  - `ligarEditor(textarea, { modo })`: uma casca que escuta `keydown` e aplica o resultado com histórico de desfazer.
- **`js/tela.js`** (cabeçalhos e corpo) e **`js/fases/codigo.js`** (código) chamam `ligarEditor`.

**Tech Stack:** JS puro (módulos ES), `node --test` (Node 24).

**Spec:** `docs/superpowers/specs/2026-12-03-request-cat-editor-design.md`.

## Global Constraints

- **Branches e commits:**
  - branch `feat/editor-de-codigo` (regra do CONTRIBUTING depois da v1.0.0), saindo da `main` atual;
  - Conventional Commits em português, com o trailer `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`;
  - `npm test` passa antes de cada commit.
- **Código:**
  - vanilla, sem dependências, sem build;
  - DOM só via `el()`, sem `innerHTML`;
  - o módulo novo entra no import map, com versão `?v=1.2.0`;
  - `package.json` em `1.2.0`;
  - CHANGELOG com `## [1.2.0] - 2026-12-03`.
- **Acessibilidade:**
  - sem prender o teclado (WCAG 2.1.2): nos modos com Tab, Esc solta o campo e o Tab seguinte sai dele;
  - aviso ligado ao campo por `aria-describedby`;
  - contraste de pelo menos 4,5:1.
- **Edição:**
  - o desfazer (Ctrl+Z) continua funcionando (`execCommand('insertText')`, com `setRangeText` como plano B);
  - toda mudança dispara `input`;
  - nada é interceptado em `isComposing` ou com `key === 'Unidentified'`.
- **Escopo:** sem lista de sugestões e sem completar nomes de tag ou de cabeçalho (decisão do autor). Fechar uma tag que o jogador já digitou é permitido.
- **Textos:** pt-BR, sem "provoque"/"provocou", sem o nome do autor.
- **Ambiente:** um servidor já roda em `http://localhost:8000`. Nunca iniciar, parar ou matar servidores, python ou Chrome. Chrome headless só via CDP, fechado com `Browser.close`.

## Review Focus

1. **Desfazer:** depois de um fechamento automático, Ctrl+Z desfaz como o jogador espera e não corrompe o texto. Conferência no navegador.
2. **Teclado:**
   - Tab no campo de código recua o texto;
   - Esc seguido de Tab sai do campo;
   - Shift+Tab desfaz o recuo;
   - no campo de cabeçalhos, o Tab sai normalmente.

   Testes puros e conferência no navegador.
3. **Fechamento de tag:**
   - não acontece em tag sem fechamento (`img`, `br`, `input`…), em `</x>`, `<!doctype>` nem dentro de atributo entre aspas;
   - `</` completa a tag certa com tags aninhadas;
   - não duplica se o fechamento já estiver à direita.

   Testes puros.
4. **Pares:**
   - não abrem par no meio de palavra (`don't`) nem antes de texto colado;
   - Backspace entre um par vazio apaga os dois;
   - digitar o fechamento que já está à direita só avança o cursor.

   Testes puros.
5. **Celular e IME:** nada interceptado com teclado virtual ou durante composição; o campo continua funcionando. Teste da casca com eventos falsos.

---

### Task 35: Editor de código (núcleo puro, casca, ligação nos 3 campos) + 1.2.0

**Files:**
- Create: `js/editor.js`, `tests/editor.test.js`
- Modify: `js/tela.js` (cabeçalhos: `modo: 'cabecalhos'`; corpo: `modo: 'json'`), `js/fases/codigo.js` (`modo: 'html'`), `css/componentes.css` (estilo do aviso, se precisar), `index.html` (import map e `?v=1.2.0`), `estudos.html` (`?v=1.2.0`), `package.json` (`1.2.0`)
- Modify: `README.md`, `CONTRIBUTING.md`, `CHANGELOG.md` (`## [1.2.0] - 2026-12-03`)

**Interfaces:**
- **Produces:**
  - `export function aoTeclar(estado, tecla, { modo, shift })` → novo estado ou `null`, com `estado = { texto, inicio, fim }` e `tecla` vinda de `KeyboardEvent.key` (`'Enter'`, `'Tab'`, `'Backspace'`, `'>'`, `'/'`, `'"'`, `'{'`…). Ela concentra as regras da tabela da spec.
  - `export function tagsAbertas(textoAntes)` → pilha das tags ainda abertas (para o `</`).
  - `export const TAGS_VAZIAS` (as tags sem fechamento da spec).
  - `export function ligarEditor(textarea, { modo })`, a casca:
    - no `keydown`, quando não há composição nem `Unidentified` e não há Ctrl, Alt ou Meta (menos Shift), chama `aoTeclar`;
    - se vier um estado, faz `preventDefault` e aplica a diferença com `execCommand('insertText')`, ou `setRangeText` + `input`, ajustando a seleção;
    - controla o "Esc solta o Tab";
    - cria o aviso de teclado e liga ao campo com `aria-describedby`, somando aos ids que já existem.

- [ ] **Step 1: Testes que falham** (`tests/editor.test.js`), com o cursor marcado por `|` em ajudantes de teste:
  - **Pares:**
    - `{` → `{|}`;
    - `"` em `don|` não abre par;
    - `}` com `{|}` só avança;
    - Backspace em `{|}` → `|`;
    - com seleção `a[bc]`, digitar `"` → `a"bc"`.
  - **Enter:**
    - `{|}` → `{\n  |\n}`;
    - `  a|` → `  a\n  |`;
    - `<nav>|</nav>` → `<nav>\n  |\n</nav>`;
    - no modo `cabecalhos`, Enter só mantém o recuo (que é zero).
  - **Tab:**
    - Tab → 2 espaços;
    - Shift+Tab tira até 2 espaços do começo da linha;
    - com várias linhas selecionadas, recua todas;
    - no modo `cabecalhos`, devolve `null`.
  - **Tags:**
    - `>` em `<nav|` → `<nav>|</nav>`;
    - `>` em `<img src="x"|` → não fecha;
    - `>` em `</nav|` → `null`;
    - `>` em `<!doctype html|` → `null`;
    - `>` dentro de `<a title="x|` → `null` (dentro de aspas);
    - se o fechamento já está à direita, não duplica;
    - `/` em `<ul><li>texto<|` → `</li>`;
    - `tagsAbertas('<ul><li>a</li><li>')` → `['ul','li']`.
  - **Casca** (com `textarea` e eventos falsos):
    - `isComposing` e `Unidentified` → não chama `preventDefault`;
    - Esc seguido de Tab → não intercepta o Tab;
    - dispara `input`.
  - **Versão:**
    - o import map tem `./js/editor.js?v=1.2.0`;
    - `package.json` em `1.2.0` (o `modulos.test.js` cobre).
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementar o núcleo, a casca e a ligação nos 3 campos, mais a versão e a documentação.
- [ ] **Step 4:** `npm test` → PASS. No navegador, em 320px e 1280px:
  - na Oficina, digitar `<nav>` fecha sozinho, Enter recua, `</` completa e Ctrl+Z desfaz;
  - no corpo da Rota, `{` e Enter recuam certo;
  - nos cabeçalhos, o Tab sai do campo;
  - Esc seguido de Tab sai do campo de código;
  - a validação e a prévia continuam atualizando;
  - enviar uma requisição com corpo JSON digitado com as ajudas funciona.
- [ ] **Step 5:** Commit em `feat/editor-de-codigo`: `feat: ajudas de edição nos campos de código (1.2.0)`.
