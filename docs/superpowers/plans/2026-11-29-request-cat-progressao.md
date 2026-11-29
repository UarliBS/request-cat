# Request Cat: progressão em fila, abas e gatos. Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:**
- As fases liberam em fila e as bloqueadas mostram 🔒.
- A Trilha 2 fica bloqueada até a Trilha 1 estar completa.
- As abas passam a se chamar "Trilha 1" e "Trilha 2", e a aba ativa perde o sublinhado.
- Um gato animado aparece ao lado de cada nível.

**Architecture:** A regra de liberação vira duas funções puras em `js/progresso.js`, usadas por todas as telas: o mapa, o `escolher`, "Próxima fase", `idAtual` e as abas. Os gatos usam `desenharSkin` de `js/skins.js` e a animação é CSS.

**Tech Stack:** HTML/CSS/JS puros, `node --test` (Node 24).

**Spec:** `docs/superpowers/specs/2026-11-29-request-cat-progressao-design.md`. Complementa `2026-11-28-request-cat-trilhas-design.md`.

## Global Constraints

- **Branches e commits:**
  - as branches ficam em sequência sobre `tarefa/25-docs`: `tarefa/26-progressao`, depois `tarefa/27-gatos`;
  - Conventional Commits em português, com o trailer `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`;
  - `npm test` passa antes de cada commit.
- **Código:** DOM só via `el()` (`js/dom.js`), sem `innerHTML`, vanilla e sem dependências.
- **Acessibilidade:**
  - contraste de pelo menos 4,5:1, e toda cor nova vira token em `css/base.css` e entra em `tests/contraste.test.js`;
  - a aba ativa não pode depender só da cor (WCAG 1.4.1);
  - `prefers-reduced-motion` para a animação;
  - no máximo 3 piscadas por segundo;
  - 320px sem rolagem horizontal da página.
- **Progresso:** o progresso salvo continua valendo. Fase concluída nunca perde estrelas nem acesso.
- **Textos:** pt-BR, sem "provoque"/"provocou", sem o nome do autor.
- **Servidor e navegador:** um servidor já roda em `http://localhost:8000`. Nunca iniciar, parar ou matar servidores, python ou Chrome. Chrome headless só via CDP, fechado com `Browser.close`.

## Review Focus

1. **Progresso salvo fora de ordem** (ex.: 404 feito, 200 não; fases da Trilha 2 feitas com a Trilha 1 incompleta). As concluídas continuam abertas com as estrelas, e a próxima liberada é a primeira não feita depois de uma feita. Teste na Task 26.
2. **`trilha: 'tags'` salvo com a Trilha 2 bloqueada.** Abre na Trilha 1, sem erro. Teste na Task 26.
3. **Clique ou "Próxima fase" para uma fase bloqueada**, por exemplo um botão antigo na tela ou um id chamado direto. O `escolher` recusa. Teste na Task 26 (função pura) e confirmação no navegador.
4. **Aba bloqueada pelo teclado.** Continua focável com as setas, o leitor de tela anuncia "bloqueada", e o painel mostra o aviso. Confirmação no navegador, Task 26.
5. **Gatos em 320px e com `prefers-reduced-motion`.** Sem rolagem horizontal e sem animação. Confirmação no navegador, Task 27.

---

### Task 26: Progressão em fila e abas

**Files:**
- Modify: `js/progresso.js`, `js/tela.js` (`renderTrilha`, `idAtual`, `proximaFase`), `js/casca.js` (`renderAbas`), `js/main.js` (`escolher`, abas, aviso de trilha bloqueada, `niveisLiberados`/"Nível desbloqueado!"), `js/trilhas/*.js` (`rotuloAba`, `exige`), `css/componentes.css`
- Test: `tests/progresso.test.js`, `tests/tela.test.js`, `tests/trilhas.test.js`

**Interfaces:**
- **Produces, `js/progresso.js`:**
  - `export function faseLiberada(p, fases, id)` → boolean. É `true` se a fase já estiver concluída, se for a primeira de `fases`, ou se a anterior em `fases` estiver concluída. Para ids fora de `fases`, devolve `false`;
  - `export function trilhaCompleta(p, trilha)` → todas as `trilha.fases` concluídas;
  - `export function trilhaLiberada(p, trilhas, id)` → a primeira trilha é sempre `true`. As outras exigem que a trilha de `trilha.exige` esteja completa, ou a anterior em `trilhas` se não houver `exige`;
  - `nivelLiberado` continua existindo (o laboratório usa) e mantém a assinatura.
- **Produces, trilhas:** `pedidos` com `rotuloAba: 'Trilha 1'`; `tags` com `rotuloAba: 'Trilha 2'` e `exige: 'pedidos'`.
- **`renderAbas`:** mostra `rotuloAba`. A aba bloqueada mostra 🔒 (`aria-hidden`) e tem o nome acessível "Trilha 2, bloqueada". Ela continua na lista e focável, sem `disabled`.
- **Painel da trilha bloqueada:** em vez do mapa, mostra um `<p>` "Termine a Trilha 1 para liberar a Oficina de Tags.", montado com os nomes das trilhas.
- **Progresso salvo com `trilha` bloqueada:** a trilha ativa vira a primeira liberada.
- **Nó bloqueado:** mostra o texto `🔒` (`aria-hidden`) no lugar do código/selo, fica `disabled`, e o `aria-label` termina em "bloqueado".
- **`escolher(id)`:** ignora id de fase não liberada ou de trilha bloqueada.
- **Aba ativa:**
  - remover `text-decoration: underline` de `.aba[aria-selected="true"]`;
  - usar fundo preenchido mais borda grossa (ou outra forma visível), com o texto passando no contraste.

- [ ] **Step 1: Testes que falham.**
  - `faseLiberada`:
    - progresso vazio: só a primeira fase;
    - com a 1ª fase feita, a 2ª libera;
    - progresso fora de ordem (404 feito, 200 não): 404 aberta, 201 aberta (vem depois de uma feita), 200 aberta (primeira);
    - id inexistente: `false`.
  - `trilhaLiberada`: `tags` fica bloqueada até todas as fases de `pedidos` estarem feitas.
  - `idAtual` e `proximaFase` seguem a fila, e `proximaFase` nunca devolve fase bloqueada.
  - Os testes de `nivelLiberado` e do laboratório continuam passando.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3: Implementar** conforme as interfaces acima.
- [ ] **Step 4:** `npm test` → PASS. No navegador, a 320px:
  - progresso vazio: só a fase 200 abre, e as outras mostram 🔒;
  - a aba "Trilha 2" aparece bloqueada e mostra o aviso;
  - um progresso salvo fora de ordem funciona;
  - as setas do teclado passam pela aba bloqueada;
  - a aba ativa não tem sublinhado e tem outro sinal visível.
- [ ] **Step 5: Commit** em `tarefa/26-progressao`: `feat: fases liberam em fila e a Trilha 2 depende da Trilha 1`.

---

### Task 27: Gatos animados nos níveis + documentação

**Files:**
- Modify: `js/tela.js` (`renderTrilha`: um gato por nível), `css/componentes.css`, `css/animacoes.css`
- Modify: `README.md`, `CHANGELOG.md` (1.0.0), `CONTRIBUTING.md` (`rotuloAba`, `exige`, a fila)
- Test: `tests/tela.test.js`

**Interfaces:**
- Consumes: `SKINS` e `desenharSkin(skin, { tamanho })` de `js/skins.js`.
- **Produces:**
  - `export function gatoDoNivel(indice)` → skin `SKINS[indice % SKINS.length]` e lado `indice % 2 === 0 ? 'esquerda' : 'direita'`, no formato `{ skin, lado }`. O `indice` conta todos os níveis da trilha;
  - no mapa, cada seção de nível ganha `el('span', { class: \`trilha__gato trilha__gato--${lado}\`, 'aria-hidden': 'true' }, desenharSkin(skin, { tamanho: 56 }))`.
  - **CSS:**
    - animação leve (`balancar` existente, ou nova de flutuar/piscar), sem piscar mais de 3 vezes por segundo;
    - `@media (prefers-reduced-motion: reduce)` desliga a animação;
    - no celular, o gato fica menor (~40px) e encostado na lateral do título do nível, sem empurrar os nós e sem rolagem horizontal.

- [ ] **Step 1: Testes que falham.** `gatoDoNivel`: skins diferentes para os índices 0 a 5, lado alternando, e o índice 6 volta à skin 0.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implementar** os gatos e o CSS. Atualizar README, CHANGELOG e CONTRIBUTING com a fila, a Trilha 2 bloqueada, as abas "Trilha 1/2" e os gatos.
- [ ] **Step 4:** PASS. No navegador:
  - a 320px e a 1280px, os gatos alternam de lado e não há rolagem horizontal;
  - com `prefers-reduced-motion` emulado pelo CDP (`Emulation.setEmulatedMedia`), os gatos ficam parados.
- [ ] **Step 5: Commit** em `tarefa/27-gatos`: `feat: gatos animados ao lado de cada nível`.
