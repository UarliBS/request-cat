# Request Cat: ajudas de edição nos campos de código (1.2.0)

Complementa as specs anteriores em `docs/superpowers/specs/`. Pedido do autor em 03/12/2026, depois da tag `v1.1.0`. Sai como **1.2.0**.

## Por quê
Os três campos de digitar código são `<textarea>` puros:
- **cabeçalhos** da Rota (linhas `Nome: valor`);
- **corpo** da Rota (JSON);
- **código** da Oficina (HTML).

Nenhum fecha tag, chave ou aspas, e o recuo se perde a cada Enter. No celular e no computador fica "chatinho" escrever ali. O objetivo é deixar a digitação confortável **sem ensinar menos**: nada de sugerir nomes de tag ou de cabeçalho, porque várias fases ensinam justamente qual usar.

## Abordagens
- **A, escolhida pelo autor:** um ajudante próprio, em JS puro, sem dependências e funcionando offline.
- **B, descartada:** CodeMirror por CDN. Quebra a regra de não ter dependências, pesa mais e não funciona sem internet.
- **Sem lista de sugestões** (decisão do autor), porque mostraria a resposta de fases.

## O que muda
Um módulo novo, `js/editor.js`, liga as ajudas a um `<textarea>` com um modo: `json` (corpo), `cabecalhos` ou `html` (Oficina). Ajudas por modo:

| Ajuda | json | cabecalhos | html |
|---|---|---|---|
| Pares `{}` `[]` `()` | sim | não | `()` sim, `{}` `[]` sim |
| Aspas `""` | sim | sim | sim (e `''`) |
| Digitar o fechamento que já está à direita só avança o cursor | sim | sim | sim |
| Backspace entre um par vazio (`{|}`, `"|"`) apaga os dois | sim | sim | sim |
| Enter mantém o recuo da linha | sim | sim (sem recuo extra) | sim |
| Enter depois de `{`/`[`, ou entre `{|}`, abre um nível e põe o fechamento na linha de baixo | sim | não | `{`/`[` sim |
| Enter entre `<nav>|</nav>` abre um nível no meio | — | — | sim |
| Tab e Shift+Tab recuam ou desfazem o recuo (2 espaços; com seleção, em todas as linhas) | sim | não | sim |
| Ao digitar o `>` de uma tag de abertura, insere o fechamento depois do cursor | — | — | sim, menos em tags sem fechamento (`area base br col embed hr img input link meta source track wbr`) e em `<!...>` ou `</...>` |
| Digitar `</` completa a última tag aberta ainda sem fechamento antes do cursor | — | — | sim |

### Regras gerais
- **Pares:** só abrem quando o próximo caractere é espaço, fim de linha ou um fechamento. As aspas não abrem par no meio de uma palavra (ex.: `don't`).
- **Sem seleção estranha:** com texto selecionado, digitar `"`, `(`, `{` ou `[` envolve a seleção no par.
- **Desfazer (Ctrl+Z):** precisa continuar funcionando. A inserção usa `document.execCommand('insertText')`, que mantém o histórico de desfazer no Chrome e no Firefox. Onde não existir, usa `setRangeText` e dispara `input`.
- **Sempre dispara `input`**, para quem já escuta o campo (validação, prévia) continuar funcionando.
- **IME e teclado virtual:** durante composição (`isComposing`) ou com `key === 'Unidentified'`, nada é interceptado. No celular, o campo continua funcionando como antes.
- **Acessibilidade:**
  - nos modos com Tab (`json` e `html`), o **Esc** "solta" o campo: o próximo Tab sai dele normalmente (WCAG 2.1.2, sem prender o teclado);
  - um texto curto ligado ao campo por `aria-describedby` diz: "Tab recua o texto. Para sair do campo com o teclado, aperte Esc e depois Tab.";
  - no modo `cabecalhos`, o Tab continua saindo do campo e não há aviso.
- **Núcleo puro:** a lógica vive em funções puras sobre `{ texto, inicio, fim }` que devolvem `{ texto, inicio, fim }` ou `null` ("não mexer"). Assim tudo é testável no Node. A ligação com o DOM é uma casca fina.
- **Fora do alcance:** cores na sintaxe, sugestões, formatação automática, verificação de JSON enquanto digita.

### Versão
- `package.json` vai para 1.2.0, com `?v=1.2.0` no import map, no `main.js` e no `estudos.js`;
- o módulo novo entra no import map (`tests/modulos.test.js`);
- o CHANGELOG ganha `## [1.2.0] - 2026-12-03`.

## Decisões minhas (podem ser revistas)
- Recuo de 2 espaços.
- Sem Tab no campo de cabeçalhos (lá não há aninhamento).
- Esc solta o campo para o Tab sair.
- A versão é 1.2.0 (recurso novo).
