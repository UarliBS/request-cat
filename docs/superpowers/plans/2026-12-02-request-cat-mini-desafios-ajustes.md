# Request Cat: mais trilhas, som, minimizar e "Mini desafios". Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:**
- Duas trilhas originais novas, sorteadas a cada cronômetro.
- Um botão de som na tela da contagem.
- Minimizar a tela para uma contagem flutuante.
- O nome "Mini desafios" no rodapé e "Gato hacker" no diálogo, com um gato hacker em pixel art.

**Architecture:**
- As trilhas novas são presets em `js/sons.js`.
- O sorteio é uma função pura em `js/hacker.js`.
- A sessão do desafio (`js/modo-hacker.js` e `js/main.js`) ganha o estado "minimizado".
- O diálogo modal continua sendo a tela aberta.
- A contagem flutuante é um botão fixo, criado com `el()`.

**Tech Stack:** HTML/CSS/JS puros, Web Audio, `node --test` (Node 24).

**Spec:** `docs/superpowers/specs/2026-12-02-request-cat-mini-desafios-ajustes-design.md`.

## Global Constraints

- **Branches e commits:**
  - as branches saem em sequência a partir de `tarefa/31-docs-1-1`: `tarefa/32-musicas-e-som`, depois `tarefa/33-minimizar`;
  - Conventional Commits em português, com o trailer `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`;
  - `npm test` passa antes de cada commit.
- **Código:**
  - DOM só via `el()`, sem `innerHTML`; vanilla, sem dependências;
  - módulo novo entra no import map (`?v=1.1.0`, com o teste `tests/modulos.test.js`).
- **Som:**
  - as músicas são **originais**: não copiam nem parafraseiam nenhuma obra;
  - o ganho de cada nota é no máximo 0,15, e a música fica em ~0,06–0,08;
  - nenhum som continua depois de vencer, perder, desistir, apertar Esc ou fechar.
  - **Minimizar não para nada.**
- **Acessibilidade:**
  - `<dialog>` com foco preso quando aberto, e o foco volta a quem abriu;
  - contraste de pelo menos 4,5:1 (cor nova vira token e entra em `tests/contraste.test.js`);
  - `prefers-reduced-motion`, no máximo 3 piscadas por segundo, e 320px sem rolagem horizontal.
- **Progresso:** a trava de salvamento e a restauração continuam valendo com a tela minimizada, inclusive no `pagehide`.
- **Textos:**
  - pt-BR, sem "provoque"/"provocou", sem o nome do autor;
  - rodapé "Mini desafios" e título do diálogo "Gato hacker".
- **Servidor e navegador:** já há um servidor rodando em `http://localhost:8000`. Nunca iniciar, parar ou matar servidores, python ou Chrome. Chrome headless só via CDP, fechado com `Browser.close`.

## Review Focus

1. **Minimizar:** o desafio não pode ser encerrado sem querer (o evento `close` do `<dialog>` hoje chama `encerrarDesafio`). Depois de minimizar, o cronômetro, a música e a trava continuam. Teste puro do estado da sessão e confirmação no navegador, na Task 33.
2. **Vencer ou perder com a tela minimizada:** o diálogo reabre com o resultado e a contagem some. Não pode sobrar nenhuma contagem ou música órfã. Task 33.
3. **Religar o som no meio:** retoma a mesma trilha, uma vez só, sem tocar duas em paralelo. Desligar no meio para tudo. Task 32.
4. **Sorteio:** nunca repete a última trilha; com uma só trilha, não trava. Teste puro na Task 32.
5. **Contagem em 320px:** não cobre os botões principais; é um botão acessível; os marcos continuam anunciados. Task 33.

---

### Task 32: Duas trilhas novas, sorteio, botão de som e nomes/ícone

**Files:**
- Modify: `js/sons.js` (presets `perseguicao` e `infiltracao`), `js/hacker.js` (`sortearTrilha`), `js/main.js` (sorteio em todo cronômetro; botão de som da contagem sincronizado; retomar música), `js/tela.js` e/ou `js/modo-hacker.js` (botão de som na tela da contagem; título "Gato hacker"), `index.html` (rodapé "Mini desafios" com o gato em pixel art), `js/skins.js` ou um módulo novo (arte do gato hacker), `css/componentes.css`
- Test: `tests/sons.test.js`, `tests/hacker.test.js`, `tests/modo-hacker.test.js`, `tests/tela.test.js`

**Interfaces:**
- Produces:
  - `export const TRILHAS_ESPIAO = ['espiao', 'perseguicao', 'infiltracao']`;
  - `export function sortearTrilha(ultima, aleatorio = Math.random)`: devolve um nome ≠ `ultima` (se houver mais de uma trilha);
  - `export function desenharGatoHacker({ tamanho })`: SVG pixel art de um gato hacker de headset, com `aria-hidden` na hora de usar;
  - `dialogoTimer(..., { aoAlternarSom, somLigado })`: renderiza o botão de som (`aria-pressed`, rótulo "Desativar som"/"Ativar som"), e devolve `atualizarSom(ligado)` para manter os dois botões sincronizados;
  - em `main.js`, uma função única `alternarSom()`, usada pelos dois botões:
    - atualiza o progresso e ambos os botões;
    - para a música ao desligar;
    - ao religar durante um cronômetro ativo, chama `tocarLaco(trilhaAtual)` uma vez e acelera se já estiver nos 10 s finais.
- Rodapé: `#botao-modo-hacker` passa a mostrar o gato em pixel art e o texto "Mini desafios". O id pode continuar o mesmo (os testes dependem dele) ou mudar junto com os testes.
- Título da lista: "Gato hacker".

- [ ] **Step 1: Testes que falham.**
  - `sortearTrilha`:
    - com `aleatorio` fixo, devolve as 3 trilhas;
    - nunca devolve `ultima`;
    - com uma só trilha, não trava.
  - Presets:
    - `tocarLaco('perseguicao')` e `tocarLaco('infiltracao')` agendam osciladores;
    - o ganho de cada nota é no máximo 0,15.
  - Textos:
    - o `index.html` tem "Mini desafios" no `<footer>` e não tem 🕵️;
    - o título da lista é "Gato hacker".
  - `desenharGatoHacker` devolve um elemento SVG (pode ser teste da grade pura, como em `skins.js`).
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `npm test` → PASS. No navegador, com o `AudioContext` instrumentado como na Task 28:
  - cada cronômetro inicia uma trilha sorteada, diferente da anterior;
  - o botão de som da contagem desliga a música na hora, e o botão do topo muda junto;
  - religar retoma uma vez só;
  - rodapé e título aparecem com os nomes novos e o gato pixel art, a 320px e a 1280px.
- [ ] **Step 5:** Commit em `tarefa/32-musicas-e-som`: `feat: duas trilhas novas sorteadas, botão de som e Mini desafios`.

---

### Task 33: Minimizar para uma contagem flutuante + documentação

**Files:**
- Modify: `js/modo-hacker.js` e/ou `js/main.js` (estado minimizado; contagem flutuante; reabrir; fim minimizado), `js/tela.js` (botão "Minimizar" na tela da contagem; a tela reaberta guarda a resposta digitada), `css/componentes.css`, `css/animacoes.css`
- Modify: `index.html` + `css/componentes.css` (ordem do topo: logo à esquerda; à direita perfil, XP, 🗑️, 🔊, com o som encostado no canto; a ordem do DOM acompanha a visual; 320px continua cabendo)
- Modify: `README.md`, `CONTRIBUTING.md`, `CHANGELOG.md` (dentro de `## [1.1.0]`; trocar "🕵️ Modo hacker" pelos nomes novos na tela e citar as 3 trilhas)
- Test: `tests/modo-hacker.test.js`, `tests/tela.test.js`

**Interfaces:**
- Produces:
  - função pura de estado da tela do desafio, por exemplo `export function estadoTela(atual, evento)`, com os estados `'aberta' | 'minimizada' | 'fim'` e os eventos `'minimizar' | 'restaurar' | 'vencer' | 'perder' | 'encerrar'`. Os testes mostram que:
    - `minimizar` não encerra;
    - `vencer` e `perder` vindos de `minimizada` levam a `fim`, que reabre;
  - minimizar fecha o `<dialog>` **sem** chamar `encerrarDesafio`. Use uma flag lida pelo handler de `close`, ou troque a ordem com cuidado, e documente;
  - a contagem flutuante é um `button` fixo no canto inferior esquerdo, com `desenharGatoHacker` e o número;
    - nome acessível: "Abrir o desafio, faltam N segundos";
    - uma região `aria-live` para os marcos;
    - destaque de urgência a partir dos 10 s;
  - reabrir usa `showModal()` com o mesmo conteúdo (o campo de resposta mantém o texto) e põe o foco na tela;
  - Esc com a tela aberta encerra, como hoje. Com a tela minimizada, não afeta o desafio.

- [ ] **Step 1: Testes que falham.**
  - `estadoTela`: as transições acima.
  - Fonte:
    - o handler de `close` não chama `encerrarDesafio` quando minimizado;
    - o `pagehide` continua encerrando e restaurando mesmo com a tela minimizada.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Implementar. Atualizar README, CONTRIBUTING e CHANGELOG (1.1.0) com as trilhas sorteadas, o botão de som, o minimizar e os nomes novos.
- [ ] **Step 4:** PASS. No navegador, a 320px e a 1280px:
  - minimizar mantém o cronômetro rodando, e a contagem flutuante atualiza;
  - editar o localStorage com a tela minimizada vence no `xp`, a tela reabre sozinha com "Hackeado!" e a contagem some;
  - deixar o tempo acabar minimizado reabre com "Preso!", e a música para;
  - reabrir mantém o texto digitado num desafio de resposta;
  - a contagem não cobre "Enviar requisição" em 320px;
  - Esc com a tela aberta encerra o desafio.
  - topo na ordem perfil, XP, 🗑️, 🔊, e o Tab segue essa ordem, a 320px e a 1280px.
- [ ] **Step 5:** Commit em `tarefa/33-minimizar`: `feat: minimizar o desafio para uma contagem flutuante`.
