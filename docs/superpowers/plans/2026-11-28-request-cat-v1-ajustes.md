# Request Cat — ajustes antes da entrega: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Aplicar os ajustes pedidos depois do primeiro uso: nomenclatura, ajuda, fase concluída, página inicial com apelido e skin, e o desafio hacker de reinício.

**Architecture:** Mesmo projeto, ainda em HTML/CSS/JS sem build e com módulos ES nativos. Entram dois módulos novos:
- `js/skins.js`: dados e desenho SVG das skins, testável em Node;
- `js/hacker.js`: lógica do desafio, com relógio e storage injetáveis para os testes.

O resto entra em `tela.js`, `main.js`, `progresso.js` e no CSS.

**Tech Stack:** HTML5, CSS3, JavaScript ES2022, Web Audio API, `node --test` (Node 24).

**Spec:**
- `docs/superpowers/specs/2026-11-28-request-cat-v1-ajustes-design.md` (este complemento vale sobre o original);
- `docs/superpowers/specs/2026-11-28-request-cat-design.md`.

## Global Constraints

- **Cores:** fundo `#0d0221`, rosa `#ff2a6d`, ciano `#05d9e8`, verde `#39ff14`, amarelo `#ffd319`, texto `#e0e0ff`, superfície `#1a0b3d` e `--texto-suave` `#a99fd0`.
  - Texto sobre rosa é `#0d0221`, nunca branco.
  - Todo texto precisa de contraste ≥ 4,5:1. Cada par novo de cores entra em `tests/contraste.test.js`.
- **Fontes:** Press Start 2P (mínimo 0,7rem) e Nunito 700/900.
- **DOM:** sempre com o helper `el()` de `tela.js`. Nada de `innerHTML` com dados do usuário ou da API. O apelido sempre vira texto.
- **localStorage:** só por `js/progresso.js` (`carregarProgresso`/`salvarProgresso` nunca lançam). Exceção: a leitura de detecção do desafio hacker, que fica em `js/hacker.js`, também protegida por try/catch.
- **Acessibilidade:**
  - todo botão-ícone tem `aria-label`;
  - `<dialog>` com foco gerenciado e Esc;
  - `aria-live` para resultados e para os marcos do timer;
  - `prefers-reduced-motion` respeitado;
  - nada pisca mais de 3 vezes por segundo;
  - funciona em telas a partir de 320px.
- **Sons:** só pelo `sons.tocar(nome)`, que respeita o botão. O som novo é `sirene`, com volume máximo de 0,15.
- **Estrelas:** sem ajuda 3★, dicas 2★, passo a passo 1★. XP = 10 × estrelas, **só na primeira conclusão** da fase. Replay dá 0 XP e mantém as estrelas.
- **Git:**
  - uma branch por tarefa (`tarefa/9-…` em diante), a partir da `main` atualizada;
  - Conventional Commits em português, com o trailer `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`;
  - nunca dar push (o controlador faz).
  - `npm test` deve passar antes de cada commit, sem esconder o código de saída.
- **CHANGELOG:** as entradas vão na seção `## [1.0.0] - 2026-11-30`, que ainda não foi publicada.

## Review Focus

1. **Desafio hacker em que o próprio site recria a chave:** som, XP ou trilha salvando durante o timer daria vitória impossível ou falsa. Nada pode salvar enquanto o desafio corre.
2. **Apelido com HTML ou espaços:** `<b>x</b>` aparece como texto. Só espaços não conta como apelido.
3. **Progresso antigo, sem apelido, skin ou pedidos salvos:** carrega sem quebrar e leva à página inicial, mantendo as fases e o XP.
4. **Refazer uma fase concluída e acertar com ajuda pior:** as estrelas continuam as melhores e o XP não muda.
5. **Fechar o diálogo, ou trocar de tela, no meio do timer:** o intervalo para, não toca sirene depois e nada é apagado.

---

### Task 9: Ajustes rápidos (nomenclatura, dicas, painéis, gato, ajuda)

**Files:** Modify `js/tela.js`, `js/main.js`, `css/componentes.css`, `README.md`, `CHANGELOG.md`; Test `tests/tela.test.js`.

- [ ] **Step 1:** Trocar todo texto com "provoc…" no site e no README pelos textos da seção 2 do spec. Teste: `mensagemResultado` (ou a função equivalente em `tela.js`) para acerto contém "Você fez o servidor responder o 404!". Teste: nenhum texto exportado contém "provoc".
- [ ] **Step 2:** Contador de dicas.
  - O rótulo do 💡 é `Mostrar dica {n} de {total}` enquanto houver dica, e nunca passa de total.
  - Extrair um helper puro `rotuloDica(vistas, total)` e testar 0/3, 2/3 e 3/3. No 3/3, o botão fica desativado com `aria-disabled`, com o rótulo "Todas as dicas vistas".
- [ ] **Step 3:** Ajuda.
  - O chip "Sem ajuda" sai.
  - No canto superior direito do cabeçalho do desafio ficam `.desafio__acoes`, com o 💡 (cada clique mostra a próxima dica) e o "Passo a passo".
  - O aviso "Acertando agora, você ganha N estrelas" continua, e `ajudaUsada` continua com padrão `'sem'`.
  - Em 320px, as ações não cobrem o título, porque o cabeçalho reserva espaço para elas.
- [ ] **Step 4:** Os `<details>` de "Cabeçalhos e corpo" no formulário e na resposta viram seções sempre visíveis com título (`<fieldset>`/`<legend>` no formulário, `<h3>` na resposta). O gato da resposta fica centralizado.
- [ ] **Step 5:** Verificar no navegador em `http://localhost:8000` (desktop e 320px). Fazer uma entrada no CHANGELOG. Commit `feat: ajustes de nomenclatura, dicas e layout da ajuda`.

### Task 10: Fase concluída e refazer

**Files:** Modify `js/progresso.js`, `js/tela.js`, `js/main.js`, `css/componentes.css`, `CHANGELOG.md`; Test `tests/progresso.test.js`.

**Interfaces:**
- `registrarAcerto(p, id, ajuda, pedido)` devolve `{ progresso, estrelas, melhor, xpGanho, repeticao }`.
  - Se `p.concluidos[id] > 0`: `xpGanho = 0`, `melhor = anterior`, `repeticao = true`, e as estrelas salvas não mudam.
  - Sempre guarda `p.resolvidos[id] = { metodo, url, cabecalhosTexto, corpo }`, o pedido que acabou de acertar.
- `carregarProgresso` valida `resolvidos` (objeto de objetos com strings). Se for inválido, vira `{}`.
- `renderDesafio(el, desafio, aoEnviar, aoVoltar, { concluido })`: com `concluido = { estrelas, pedido }`, a tela abre já mostrando o resultado salvo, sem fazer requisição. São as estrelas, o pedido no formulário, o status esperado com o gato e o fetch/curl do pedido. O botão ↻ (`aria-label="Refazer a fase"`) fica acima de `.desafio__acoes` e volta o formulário a `desafio.inicial`, limpando o resultado.

- [ ] **Step 1:** Escrever os testes primeiro.
  - A primeira conclusão dá XP.
  - Repetir com 3★ depois de 1★ dá `xpGanho 0`, mantém 1 em `concluidos` e marca `repeticao true`.
  - `resolvidos` é guardado.
  - Um `resolvidos` corrompido carrega como `{}`.
  - Progresso antigo, sem `resolvidos`, carrega.
- [ ] **Step 2:** Implementar em `progresso.js` e ver os testes passarem.
- [ ] **Step 3:** Tela de concluído e botão ↻.
  - A conquista de um replay mostra "Fase já concluída: sem XP desta vez." no lugar do "+0 XP".
  - Uma fase concluída sem pedido salvo (progresso antigo) mostra o formulário inicial com o resultado salvo, sem o pedido.
- [ ] **Step 4:** Verificar no navegador. Fazer a entrada no CHANGELOG. Commit `feat: fase concluída mostra o resultado e pode ser refeita`.

### Task 11: Página inicial, apelido e skins

**Files:** Create `js/skins.js`; Modify `js/progresso.js`, `js/tela.js`, `js/main.js`, `index.html`, `css/componentes.css`, `CHANGELOG.md`; Test `tests/skins.test.js`, `tests/progresso.test.js`.

**Interfaces:**
- `js/skins.js` exporta `SKINS` (6 itens `{ id, nome, descricao, cores:{...}, acessorio: null|'chapeu'|'oculos'|'headset'|... }`) e `desenharSkin(skin, { tamanho, digitando=false }) → SVGElement`.
  - O desenho sai de uma grade de pixels (`<rect>` via `document.createElementNS`) e recebe `role="img"` e `aria-label` com a descrição.
  - A parte pura, `pixelsDaSkin(skin, { digitando }) → Array<{x,y,cor}>`, é testável em Node.
  - `digitando` desenha a pose do gato hacker: headset e notebook à frente, com as patas alternando por classes CSS.
- Progresso ganha `apelido: string|null` e `skin: string|null`.
  - `definirPerfil(p, apelido, skin)` devolve `{ok:true, progresso}` ou `{ok:false, erro}`.
  - O apelido é aparado e tem de 1 a 16 caracteres. A skin precisa existir em `SKINS`.
- `renderInicio(el, progresso, aoJogar:(apelido, skinId)=>void)`.

- [ ] **Step 1:** Testes de `skins.js`:
  - são 6 skins com ids únicos;
  - pelo menos 3 têm acessório, e entre elas há chapéu, óculos e headset;
  - `pixelsDaSkin` devolve pixels dentro da grade, e skins diferentes geram pixels diferentes;
  - toda cor de pixel é um hex válido.
- [ ] **Step 2:** Testes de `definirPerfil`:
  - `"  Miau  "` vira "Miau";
  - `""` e `"   "` são recusados;
  - 17 caracteres são recusados;
  - uma skin inexistente é recusada;
  - `carregarProgresso` com `apelido` que não é string vira `null`.
- [ ] **Step 3:** Implementar `skins.js` e o perfil.
  - O desenho é pixel art própria, no estilo neon, com cores de base diferentes.
  - Os acessórios são chapéu, óculos e headset, e um quarto ou quinto pode ser, por exemplo, boné ou laço.
- [ ] **Step 4:** Página inicial e fluxo.
  - Sem apelido, `main.js` abre `renderInicio`. Com apelido, abre a trilha.
  - O logo vira um link/botão "Página inicial".
  - O topo mostra a skin em tamanho pequeno e o apelido, perto do XP.
  - As skins aparecem como `radiogroup`, navegável pelas setas.
  - "Jogar" fica desativado enquanto o perfil é inválido e mostra o erro do apelido no campo (`aria-invalid` + `aria-describedby`).
  - A boas-vindas antiga com "Provoque" sai ou fica sem esse texto.
- [ ] **Step 5:** Verificar no navegador, em desktop e 320px, a primeira visita, o recarregamento e a troca de skin. Fazer a entrada no CHANGELOG. Commit `feat: página inicial com apelido e skins de gato`.

### Task 12: Reiniciar progresso e desafio hacker

**Files:** Create `js/hacker.js`, `docs/adr/0006-reinicio-com-desafio-hacker.md`; Modify `js/progresso.js`, `js/sons.js`, `js/tela.js`, `js/main.js`, `index.html`, `css/componentes.css`, `css/animacoes.css`, `CHANGELOG.md`; Test `tests/hacker.test.js`, `tests/progresso.test.js`, `tests/sons.test.js`.

**Interfaces:**
- `reiniciarProgresso(p)` devolve um progresso zerado, mantendo `apelido`, `skin` e `som`.
- `js/hacker.js` exporta `TEMPO_HACKER = 30` e `criarDesafioHacker({ storage, agora = Date.now, intervalo = setInterval, parar = clearInterval, aoTique(restante), aoVencer(), aoPerder() })`, que devolve `{ iniciar(), cancelar(), ativo() }`.
  - Ele confere a cada 500 ms se houve vitória (`foiHackeado(storage)`).
  - `aoTique(restanteSegundos)` é chamado quando o número muda.
  - Em 0, chama `aoPerder` uma vez.
  - Vencer, perder ou cancelar param o intervalo, e nada é chamado depois disso.
- `foiHackeado(storage)` é `true` quando a chave `request-cat:progresso` falta, ou quando ela tem 0 XP e nenhuma fase concluída. Também é `true` se o storage lança ao ler, porque o jogador bloqueou o storage. Fica dentro de try/catch.
- `sons.tocar('sirene')`: varredura alternada grave/aguda de cerca de 2 s, com volume ≤ 0,15.
- `main.js` tem uma trava `pausarSalvamento` que faz todo `salvarProgresso` virar no-op enquanto o desafio está ativo.

- [ ] **Step 1:** Testes de `hacker.js` com relógio e intervalo falsos:
  - vence quando a chave é removida no meio;
  - vence com `localStorage.clear()`;
  - vence com progresso vazio;
  - perde aos 30 s, chamando `aoPerder` uma vez;
  - `cancelar` para tudo e não chama `aoPerder`;
  - `aoTique` recebe 30…0 sem repetir.
- [ ] **Step 2:** Testes de `reiniciarProgresso` (mantém o perfil e o som) e de `sirene` (fica no limite de volume e não toca com o som desligado). Implementar até os testes passarem.
- [ ] **Step 3:** Interface.
  - O botão-ícone na barra do topo tem `aria-label="Reiniciar progresso"`.
  - Os diálogos `<dialog>` seguem o fluxo da seção 5 do spec, com os textos exatos dela.
  - O gato hacker é `desenharSkin(skinDoJogador, { digitando: true })`, com animação CSS.
  - O timer fica grande na tela, e uma região `aria-live` anuncia 30, 10 e 0.
  - O "Desistir" cancela o desafio.
  - Ao vencer: "Hackeado! 😼", recarrega o progresso do storage (vazio) e vai para a página inicial.
  - Ao perder: sirene, e o carro da polícia gatinho entra pela direita. É pixel art própria, com giroflex vermelho/azul piscando no máximo 3 vezes por segundo. Depois aparece "Preso!" com um botão para fechar.
  - "Não, só reiniciar": "Fica pra próxima!", depois `reiniciarProgresso` e salvar.
  - Com `prefers-reduced-motion`, o carro aparece sem deslizar e o giroflex fica fixo.
- [ ] **Step 4:** Escrever a ADR 0006, explicando por que a detecção é por polling, a trava de salvamento e a decisão sobre o celular.
- [ ] **Step 5:** Verificar no navegador, apagando a chave pelo console em menos de 30 s, deixando o tempo acabar e desistindo no meio. Fazer a entrada no CHANGELOG. Commit `feat: reiniciar progresso com desafio hacker e polícia gatinho`.

### Task 13: Documentação final

**Files:** Modify `README.md`, `CONTRIBUTING.md` se preciso, e `CHANGELOG.md`.

- [ ] **Step 1:** Atualizar o README:
  - página inicial, apelido e skins;
  - regra de replay;
  - desafio hacker (com o aviso de que dá para resetar sem DevTools);
  - como adicionar uma skin nova.
- [ ] **Step 2:** `npm test` passando. Commit `docs: README com perfil, replay e desafio hacker`.
