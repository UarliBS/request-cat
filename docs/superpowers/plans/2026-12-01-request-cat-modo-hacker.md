# Request Cat: Modo hacker e trilha de espião. Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trilha sonora original de espião nos cronômetros, a frase "Você não conseguiu hackear a tempo." na derrota, e um "🕵️ Modo hacker" no rodapé com 6 mini desafios de segurança, cada um com lição "num projeto real". Tudo isso sai como versão 1.1.0.

**Architecture:**
- `js/sons.js` ganha um laço com controle (`tocarLaco`).
- `js/hacker.js` vira um motor genérico de cronômetro mais a lista `DESAFIOS_HACKER`. Continua puro, com storage, relógio e intervalo injetados.
- As telas do Modo hacker ficam num módulo novo, `js/modo-hacker.js`, montado com `el()`.
- `js/main.js` orquestra a trava de salvamento, a restauração, os sons e o foco.
- O progresso ganha `hackeados`.

**Tech Stack:** HTML/CSS/JS puros (módulos ES), Web Audio, `node --test` (Node 24).

**Spec:** `docs/superpowers/specs/2026-12-01-request-cat-modo-hacker-design.md`. Complementa as specs anteriores.

## Global Constraints

- **Branches e commits:** uma branch por task, empilhadas a partir da `main` (`tarefa/28-espiao` → `tarefa/29-motor-hacker` → `tarefa/30-modo-hacker` → `tarefa/31-docs-1-1`). Commits em Conventional Commits em português, com o trailer `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. `npm test` passa antes de cada commit.
- **Código:**
  - DOM só via `el()` de `js/dom.js`, sem `innerHTML`. Vanilla, sem dependências, sem build.
  - Todo módulo novo entra no import map do `index.html`. O teste `tests/modulos.test.js` cobra isso.
  - A versão sobe para `?v=1.1.0` (import map, `main.js`, `estudos.js`) e o `package.json` vai para `1.1.0` (Task 30).
- **Som:**
  - todo som respeita o botão de som, e o ganho fica em no máximo 0,15 (a trilha, entre ~0,06 e 0,08);
  - a trilha é **original**: nada da melodia de "James Bond Theme" nem de outra obra;
  - nenhum som pode continuar tocando depois de vencer, perder, desistir, Esc ou fechar.
- **Acessibilidade:**
  - `<dialog>` com foco preso; Esc fecha; o foco volta ao botão que abriu (🗑️ ou 🕵️);
  - contraste de pelo menos 4,5:1 (cor nova vira token e entra em `tests/contraste.test.js`);
  - `prefers-reduced-motion`, no máximo 3 piscadas por segundo, e 320px sem rolagem horizontal.
- **Progresso:**
  - a trapaça dos desafios com `restaurar: true` é sempre desfeita no fim (o progresso que está na memória é gravado de novo);
  - "Não, só reiniciar" mantém `hackeados`;
  - vencer o reinício pelo DevTools apaga tudo.
- **Textos:** pt-BR, sem "provoque"/"provocou", sem o nome do autor. Títulos fixos: "Preso!", "Você não conseguiu hackear a tempo.", "Hackeado! 😼" e "Atenção: todo o seu progresso será perdido, incluindo os mini desafios feitos.".
- **Servidor e navegador:** já tem um servidor rodando em `http://localhost:8000`. Nunca iniciar, parar ou matar servidores, python ou Chrome. Chrome headless só via CDP, fechado com `Browser.close`.

## Review Focus

1. **Som que não para:** a trilha continua depois de vencer, perder, Desistir, Esc ou de fechar o diálogo por outro caminho, ou fica tocando em dobro ao aceitar duas vezes seguidas. Teste com contexto falso na Task 28, e confirmação no navegador nas Tasks 28 e 30.
2. **Trapaça que fica:** o desafio `xp` ou `trilha` termina, por qualquer caminho, e o storage continua com 9999 XP ou com a Trilha 2 liberada. Teste na Task 30 (fluxo puro: o storage final é igual ao progresso de antes) e confirmação no navegador.
3. **Storage bloqueado ou lixo em `hackeados`:** precisa aparecer uma mensagem clara e nada pode quebrar. Testes nas Tasks 29 e 30.
4. **Dois desafios ao mesmo tempo, ou o Modo hacker aberto durante o reinício:** é um diálogo só (`#dialogo`); abrir outro é ignorado. Teste na Task 30.
5. **Mobile (sem DevTools):** a lista avisa que precisa de computador; nada quebra a 320px. Confirmação no navegador na Task 30.

---

### Task 28: Trilha de espião e frase da derrota

**Files:**
- Modify: `js/sons.js` (preset `espiao` + `tocarLaco`), `js/main.js` (liga a trilha ao cronômetro do reinício), `js/tela.js` (`dialogoPreso` com a frase nova; `TEXTOS_REINICIO.naoConseguiu`)
- Test: `tests/sons.test.js`, `tests/tela.test.js`

**Interfaces:**
- Produces:
  - `sons.tocarLaco(nome)` → `{ parar(), acelerar() }`. Com o som desligado ou sem áudio, devolve um objeto cujas funções não fazem nada. Ele agenda blocos de ~1 s à frente com `setTimeout`. `parar()` cancela os blocos futuros e os osciladores já agendados (`osc.stop(agora)`), e pode ser chamado mais de uma vez. `acelerar()` encurta as notas dos próximos blocos (andamento ~1,5×). Ligar o som no meio do laço não inicia a trilha; desligar no meio para a trilha.
  - Preset `espiao`: original, em tom menor, com um baixo ostinato e um motivo cromático; ~4 compassos em laço.
  - `TEXTOS_REINICIO.naoConseguiu = 'Você não conseguiu hackear a tempo.'`. `dialogoPreso` mostra essa frase num `<p>` logo depois do título "Preso!", e o anúncio para leitor de tela lê as duas frases.
  - Em `main.js`, o `passoTimer` inicia o laço, o `aoTique` chama `acelerar()` uma vez quando chega em 10 s (exceto com `prefers-reduced-motion`), e `venceu`, `perdeu` e `encerrarDesafio` chamam `parar()`.

- [ ] **Step 1: Testes que falham.**
  - `tests/sons.test.js`, com o contexto de áudio falso que já existe:
    - `tocarLaco` agenda osciladores;
    - `parar` para todos e nada é agendado depois;
    - chamar `parar` duas vezes não lança;
    - com o som desligado, não agenda nada;
    - o ganho de todas as notas é de no máximo 0,15.
  - `tests/tela.test.js`: `TEXTOS_REINICIO.naoConseguiu` tem o texto exato.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `npm test` → PASS. No navegador:
  - aceitar o desafio do reinício toca a trilha, que acelera nos 10 s;
  - "Desistir" e Esc param o som na hora;
  - perder para a trilha e toca a sirene; a derrota mostra "Preso!" e a frase nova.
- [ ] **Step 5:** Commit em `tarefa/28-espiao`: `feat: trilha de espião no cronômetro e frase da derrota`.

---

### Task 29: Motor genérico, `hackeados` e o reinício com lição e aviso

**Files:**
- Modify: `js/hacker.js`, `js/progresso.js`, `js/tela.js` (cartão de lição; aviso no cronômetro), `js/main.js`
- Test: `tests/hacker.test.js`, `tests/progresso.test.js`, `tests/tela.test.js`

**Interfaces:**
- Produces:
  - `criarCronometro({ tempo, venceu, agora, intervalo, parar, aoTique, aoVencer, aoPerder })` → `{ iniciar, cancelar, ativo, conferir(texto) }`.
    - `venceu()` é opcional e é chamada a cada passo (desafios de storage).
    - `conferir(texto)` serve aos desafios de resposta: se o cronômetro está ativo e a fase tem `resposta`, compara `texto.trim() === resposta`; se acertar, encerra e chama `aoVencer`. Devolve um boolean.
    - `criarDesafioHacker` continua existindo, como uma casca sobre `criarCronometro` (tempo 30, `venceu = foiHackeado(storage)`), para os testes atuais passarem.
  - `export const DESAFIOS_HACKER`:
    - por enquanto só a entrada `{ id: 'reinicio', nome: 'Apagar o progresso', falha, missao, tempo: 30, tipo: 'storage', restaurar: false, licao: { explorou, projetoReal } }`;
    - as outras 6 entram na Task 30.
  - Progresso:
    - campo `hackeados: string[]` (padrão `[]`);
    - `carregarProgresso` aceita só strings não vazias, sem duplicatas, no máximo 20;
    - `reiniciarProgresso` **mantém** `hackeados`;
    - `export function marcarHackeado(p, id)` → novo progresso, sem duplicar.
  - Tela:
    - `export function cartaoLicao(licao)` → elemento com "O que você explorou", "Num projeto real" e o link "Para estudar" opcional (aba nova);
    - `dialogoHackeado(d, skin, { licao, aoFechar, aoVoltarLista })` mostra o cartão;
    - `dialogoTimer(d, skin, total, { aoDesistir, aviso })`: com `aviso` (string), mostra o texto em destaque logo abaixo do título, e ele entra no anúncio inicial.
  - `main.js`:
    - o `passoTimer` do reinício passa `aviso: TEXTOS_REINICIO.atencao` quando `progresso.hackeados` tem algum id conhecido;
    - `TEXTOS_REINICIO.atencao = 'Atenção: todo o seu progresso será perdido, incluindo os mini desafios feitos.'`.

- [ ] **Step 1: Testes que falham.**
  - `criarCronometro`:
    - vence por `venceu`;
    - vence por `conferir` com espaços nas pontas;
    - `conferir` errado devolve `false` e não para;
    - `conferir` depois de encerrado não faz nada;
    - perde no 0.
  - Os testes atuais de `criarDesafioHacker` continuam passando.
  - Progresso:
    - `hackeados` com lixo (número, duplicata, string vazia, 25 itens) fica normalizado;
    - progresso antigo sem o campo carrega com `[]`;
    - `reiniciarProgresso` mantém;
    - `marcarHackeado` não duplica.
  - Textos: `TEXTOS_REINICIO.atencao` exato.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** PASS. No navegador:
  - com `hackeados: ['xp']` semeado, aceitar o reinício mostra o aviso de atenção; sem o campo, não mostra;
  - vencer o reinício mostra a lição.
- [ ] **Step 5:** Commit em `tarefa/29-motor-hacker`: `feat: motor de desafios hacker com lição e aviso de atenção`.

---

### Task 30: Modo hacker com 6 desafios

**Files:**
- Create: `js/modo-hacker.js` (telas: lista, apresentação, cronômetro com campo de resposta, segredos plantados de propósito)
- Modify: `js/hacker.js` (6 entradas em `DESAFIOS_HACKER` + funções de vitória), `js/main.js`, `index.html` (botão no rodapé; import map com o módulo novo; `?v=1.1.0`), `estudos.html` (`?v=1.1.0`), `package.json` (`1.1.0`), `css/componentes.css`
- Test: `tests/hacker.test.js`, `tests/modo-hacker.test.js` (novo), `tests/modulos.test.js` (continua passando)

**Interfaces:**
- Consumes: `criarCronometro`, `DESAFIOS_HACKER`, `marcarHackeado`, `cartaoLicao` e `dialogoHackeado` da Task 29; `tocarLaco` da Task 28; `trilhaLiberada` e `TRILHAS` existentes.
- Produces:
  - **Os 6 desafios**, conforme a tabela 5.3 da spec. Ids: `xp`, `trilha`, `cadeado`, `chave`, `base64`, `escondido`.
    - Os de storage (`xp`, `trilha`) têm `restaurar: true` e `venceu(storage, inicio)` puro:
      - `xp`: `carregarProgresso(storage).xp >= 9999`;
      - `trilha`: `trilhaLiberada(carregarProgresso(storage), TRILHAS, 'tags')`.
    - Os de resposta têm `resposta` (string). O segredo fica no código de propósito:
      - `cadeado`: uma comparação legível em `js/modo-hacker.js`;
      - `chave`: a constante `API_KEY` falsa;
      - `base64`: o texto codificado na tela;
      - `escondido`: um elemento `display: none` no diálogo.
  - `export function iniciarDesafioHacker(...)`: a orquestração fica em `main.js`, com uma regra: `restaurar: true` → `pausarSalvamento(true)` no início; no fim, por qualquer caminho, solta a trava e grava `progresso`, que é o da memória. A marca de `hackeados` é gravada **depois** da restauração.
  - **Pré-condições:**
    - storage inacessível → "Não dá para fazer este desafio com o armazenamento bloqueado.";
    - `trilha` já liberada → "Você já liberou a Trilha 2 jogando. Este desafio é para quem ainda não liberou.";
    - em ambos os casos, o desafio não começa.
  - **Lista:** cada desafio é um botão com o nome, a falha e "✔ hackeado". Os avisos do DevTools e do "só neste site" ficam no topo. "Apagar o progresso" abre o fluxo do reinício, que não muda.
  - **Depois de vencer ou perder:** "Voltar à lista" e "Fechar". O foco volta ao botão que abriu (`#botao-modo-hacker` ou `#botao-reiniciar`). O `main.js` guarda a origem; o handler de `close` do `#dialogo` passa a focar a origem, não sempre o 🗑️.
  - **Trilha de espião** em todos os cronômetros, e a sirene na derrota.

- [ ] **Step 1: Testes que falham.**
  - `DESAFIOS_HACKER`:
    - 7 ids únicos (com `reinicio`);
    - todo desafio tem nome, falha, missão, tempo e `licao.explorou`/`projetoReal`;
    - os textos respeitam os limites (falha numa linha, missão em até 2 frases);
    - não aparece "provoc".
  - `venceu` do `xp` e da `trilha` com storage falso: antes, `false`; depois da trapaça, `true`; com o storage lançando erro, `false`.
  - Restauração, fluxo puro com storage falso:
    - começa, trapaceia, perde ou desiste → o storage volta ao progresso original;
    - vence → volta ao original **mais** `hackeados` com o id.
  - O segredo de cada desafio de resposta bate com a `resposta`. O teste lê `js/modo-hacker.js` e extrai a senha do cadeado, a `API_KEY`, o texto Base64 decodificado e o código escondido.
  - O `index.html` tem `#botao-modo-hacker` dentro do `<footer>`; o import map inclui `js/modo-hacker.js`; tudo em `?v=1.1.0`; `package.json` em `1.1.0`.
  - Com o `#dialogo` aberto, abrir o Modo hacker é ignorado (função de guarda pura ou teste de fonte).
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** PASS. No navegador, a 320px e a 1280px:
  - resolver os 6 desafios de verdade pelo DevTools ou console (o `xp` editando o localStorage; o `base64` com `atob` etc.);
  - depois de cada desafio de storage, o localStorage volta ao normal;
  - "✔ hackeado" aparece;
  - perder um deles mostra a polícia, "Preso!" e a frase nova, e o som para;
  - Esc no meio para tudo;
  - o foco volta ao 🕵️.
- [ ] **Step 5:** Commit em `tarefa/30-modo-hacker`: `feat: Modo hacker com 6 mini desafios de segurança`.

---

### Task 31: Documentação da 1.1.0

**Files:** `README.md`, `CONTRIBUTING.md` (como criar um desafio hacker; como a trilha sonora para), `CHANGELOG.md` (`## [1.1.0] - 2026-12-02`, acima da 1.0.0), `docs/adr/0009-modo-hacker.md`

- [ ] **Step 1:** Atualizar os documentos. O README explica, para o professor, o objetivo didático do Modo hacker e lista as lições.
- [ ] **Step 2:** `npm test` passa e nenhum documento tem "provoc".
- [ ] **Step 3:** Commit em `tarefa/31-docs-1-1`: `docs: Modo hacker e trilha de espião (1.1.0)`.
