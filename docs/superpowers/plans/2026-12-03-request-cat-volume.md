# Request Cat: controle de volume. Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** O clique no botão de som (do topo e da contagem) abre um painel com um controle deslizante de volume e um botão de silenciar. O volume fica salvo e vale para todo som.

**Architecture:**
- `js/sons.js` ganha um `GainNode` mestre com `definirVolume(v)`.
- `js/progresso.js` ganha `volume`.
- Um componente `painelVolume` (em `js/casca.js` ou num módulo novo) é usado pelos dois botões.
- `main.js` tem uma função única, `aplicarSom({ ligado, volume })`, que mantém tudo em sincronia.

**Tech Stack:** JS puro, Web Audio, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-03-request-cat-volume-design.md`.

## Global Constraints

- **Branch e commits:**
  - branch `feat/volume`, saindo de `feat/editor-de-codigo` (mesma versão 1.2.0; o autor faz o merge do editor antes);
  - Conventional Commits em português, com o trailer `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`;
  - `npm test` passa antes de cada commit.
- **Código:**
  - DOM só via `el()`; vanilla, sem dependências;
  - módulo novo entra no import map (`?v=1.2.0`).
- **Som:**
  - nenhum som fica mais alto do que hoje (o teto de 0,15 por nota vezes o volume mestre, que vai no máximo a 1);
  - as trilhas em laço param ao silenciar e retomam uma vez só ao ativar;
  - mudar o volume afeta na hora o que está tocando.
- **Acessibilidade:**
  - o botão de abrir tem `aria-expanded` e `aria-controls`;
  - o controle deslizante tem rótulo e `aria-valuetext`;
  - Esc fecha o painel e devolve o foco; dentro da contagem, Esc fecha só o painel;
  - o painel não prende o foco;
  - contraste de pelo menos 4,5:1, foco visível, `prefers-reduced-motion`, 320px sem rolagem horizontal.
- **Progresso:**
  - `volume` vai de 0 a 1, com padrão 1;
  - lixo vira 1;
  - a trava de salvamento dos desafios é respeitada (salva depois).
- **Ambiente:** um servidor já roda em `http://localhost:8000`. Nunca iniciar, parar ou matar servidores, python ou Chrome. Chrome headless só via CDP, fechado com `Browser.close`.

## Review Focus

1. **Esc com o painel aberto dentro da contagem** fecha só o painel. O desafio continua, e o evento `cancel` do `<dialog>` não encerra. Confirmação no navegador.
2. **Volume no meio de uma trilha:** muda o ganho mestre ao vivo, sem reiniciar a trilha nem tocar duas. Silenciar com o controle em 0 e voltar retoma uma vez só. Teste com o contexto falso e confirmação no navegador.
3. **Progresso antigo ou com lixo em `volume`:** carrega como 1, sem quebrar. Teste puro.
4. **Painel em 320px**, nos dois lugares (topo e contagem): cabe na tela, não cobre o próprio botão e fecha ao clicar fora. Confirmação no navegador.
5. **Os dois controles em sincronia** com o painel aberto e fechado. Confirmação no navegador.

---

### Task 36: Controle de volume

**Files:**
- Modify: `js/sons.js` (ganho mestre, `definirVolume`, `volume()`), `js/progresso.js` (`volume`), `js/main.js` (`aplicarSom`, os dois botões, o painel, Esc dentro do diálogo), `js/tela.js` (botão de som da contagem vira botão de abrir o painel), `js/casca.js` ou `js/volume.js` (componente `painelVolume`), `index.html` (se mudar o botão do topo ou o import map), `css/componentes.css`
- Modify: `README.md`, `CONTRIBUTING.md`, `CHANGELOG.md` (dentro de `## [1.2.0]`)
- Test: `tests/sons.test.js`, `tests/progresso.test.js`, `tests/tela.test.js` ou `tests/volume.test.js`

**Interfaces:**
- **`sons`:**
  - `definirVolume(v)` limita `v` a 0–1 e aplica no ganho mestre (com uma rampa curta, ~30 ms);
  - `volume()` devolve o valor atual;
  - todos os `nota()` se ligam ao ganho mestre, e não direto ao destino.
- **`export function rotuloVolume(ligado, volume)`:** devolve "Volume: sem som" ou "Volume: 60%".
- **`export function iconeVolume(ligado, volume)`:** devolve 🔇, 🔈, 🔉 ou 🔊 (limites 0, 33 e 66%).
- **`painelVolume({ ligado, volume, aoMudarVolume, aoAlternar })`:** devolve `{ elemento, atualizar(ligado, volume), abrir(), fechar(), aberto() }`.
- **`main.js`:**
  - `aplicarSom({ ligado, volume })` é a função única de sincronia;
  - ela atualiza `sons`, o progresso (com `salvar()`), os dois botões e os dois painéis;
  - ela também cuida de parar e retomar a trilha, como a `alternarSom` de hoje.

- [ ] **Step 1: Testes que falham.**
  - `definirVolume` limita 0–1, e as notas passam pelo ganho mestre (contexto falso).
  - `rotuloVolume` e `iconeVolume` nos limites 0, 33, 34, 66, 67 e 100.
  - Progresso:
    - sem `volume` → 1;
    - `volume: 'x'` → 1;
    - `volume: 2` → 1;
    - `volume: 0.4` fica.
  - Volume 0 → `ligado: false`; subir a partir de 0 religa (pela regra pura do `aplicarSom`, se ela for extraída).
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Implementar, incluindo os textos da documentação.
- [ ] **Step 4:** PASS. No navegador, a 320px e a 1280px:
  - o painel do topo abre e fecha (Esc, clique fora), as setas mudam o volume e o ícone acompanha;
  - na contagem, o painel abre no ícone do canto, e Esc fecha só o painel (o desafio continua);
  - mudar o volume com a trilha tocando altera o ganho mestre (`AudioContext` instrumentado) sem reiniciar a trilha;
  - silenciar e reativar retoma uma vez só;
  - os dois controles ficam em sincronia;
  - o volume fica salvo depois de recarregar.
- [ ] **Step 5:** Commit em `feat/volume`: `feat: controle de volume com painel deslizante`.
