# Request Cat: Modo hacker (mini desafios de segurança) e trilha de espião

Complementa as specs anteriores em `docs/superpowers/specs/`. Onde divergem, vale este.

O pedido do autor é de 01/12/2026, depois da entrega da 1.0.0 (tag `v1.0.0`). Tudo entra na **1.1.0**.

## 1. Por quê

O Request Cat é só front-end. Não tem servidor e guarda tudo no navegador, então é "vulnerável" de propósito. O autor quer aproveitar isso para que **o professor mostre aos alunos o que não se deve fazer num projeto real**.

O desafio do reinício já faz isso: num sistema de verdade, progresso e pontuação não ficam no localStorage. A ideia é ter mais desafios no mesmo estilo teatral, com gato hacker, cronômetro e polícia, e cada um explorando uma falha real deste site. Ao vencer, o jogo explica a lição: **como seria num projeto de verdade**.

**Sucesso:** um professor abre o "Modo hacker" em aula, escolhe um desafio, um aluno resolve pelo DevTools e a turma lê a lição.

**Anti-objetivos:**
- ensinar ataque a sites de terceiros (tudo acontece neste site, contra dados do próprio jogador);
- deixar o progresso do jogador estragado depois de um desafio;
- copiar a trilha do 007 (é protegida);
- quebrar o desafio do reinício que já existe.

## 2. Abordagens consideradas

- **A, descartada pelo autor:** a Toca do Hacker como Trilha 3 do motor de trilhas.
- **B, escolhida:** mini desafios no estilo do reinício, abertos por um botão "🕵️ Modo hacker", cada um com cronômetro, gato hacker, trilha de espião, vitória com lição e derrota com a polícia.

## 3. Trilha de espião (vale para todos os cronômetros, inclusive o do reinício)

- **Música original** em Web Audio, no clima de filme de espião:
  - baixo tenso em tom menor, notas que sobem de meio em meio tom e um "stinger" ocasional;
  - nada de reproduzir ou parafrasear a melodia de "James Bond Theme" nem de outra obra.
- **Repetição:** toca em laço enquanto o cronômetro corre.
  - nos últimos 10 s, o andamento acelera (ou entra uma camada de urgência);
  - **para na hora** ao vencer, perder (a sirene toma o lugar), clicar em "Desistir", apertar Esc ou fechar o diálogo.
- **Som:** respeita o botão de som (desligado = silêncio) e o teto de volume do projeto (ganho de no máximo 0,15; a trilha fica abaixo dos efeitos, ~0,06–0,08).
- **API nova em `js/sons.js`:** `tocarLaco(nome) → { parar(), acelerar() }`. Ela agenda as notas em pequenos blocos à frente (ex.: 1 s), para conseguir parar sem cortar o som e sem deixar osciladores órfãos. `parar()` pode ser chamado mais de uma vez sem erro.
- **Movimento reduzido:** com `prefers-reduced-motion`, a música toca sem a aceleração final. É o mais perto que temos de "menos intensidade", e o som continua sob o botão de som.

## 4. Derrota com explicação

- O diálogo de derrota mantém o título **"Preso!"** e ganha logo abaixo a frase **"Você não conseguiu hackear a tempo."**.
- O anúncio para leitor de tela lê as duas frases.
- Vale para o reinício e para todos os desafios novos.

## 5. Modo hacker

### 5.1 Acesso
- No rodapé, ao lado de "Sobre o projeto", entra um botão **"🕵️ Modo hacker"** (emoji `aria-hidden`).
- Ele abre um diálogo (`#dialogo`, o mesmo do reinício, porque só um desafio pode correr por vez) com:
  - a lista dos desafios, cada um com nome, a falha em uma linha e "✔ hackeado" se o jogador já venceu;
  - o aviso **"Você vai precisar do DevTools (F12) de um computador."**;
  - o aviso **"Tudo aqui acontece só neste site e no seu navegador."**.
- O reinício continua no botão 🗑️ do topo, como hoje, e também aparece na lista como "Apagar o progresso".
  - Clicar nele na lista abre **o mesmo fluxo de hoje**, sem mudança: a pergunta "Deseja reiniciar todo o progresso?", a dica, "Aceitar desafio" ou "Não, só reiniciar", e o aviso de progresso vazio.
  - O reinício **não restaura** o progresso na vitória: apagar é o objetivo dele.
  - O reinício **não ganha** "✔ hackeado", porque o progresso é apagado.
  - Na vitória, o reinício ganha o cartão de lição, com o texto "Num projeto real, progresso e pontuação ficam no servidor; o navegador guarda no máximo uma preferência ou um token de sessão." O resto do comportamento continua igual.

### 5.2 Fluxo de um desafio
1. **Apresentação:** o gato hacker (a skin do jogador, de headset), o nome do desafio e a missão em 1 ou 2 frases, mais os botões **Aceitar desafio** e **Voltar**.
2. **Cronômetro:** o tempo é por desafio (padrão 45 s; o reinício continua com 30). A trilha de espião toca, os marcos de anúncio são o tempo inicial, 10 e 0, e há o botão "Desistir". Conforme o tipo do desafio, aparecem um campo "Resposta" e um botão "Conferir" (5.3).
3. **Vitória:** "Hackeado! 😼" e o cartão da lição, com três partes:
   - **O que você explorou:** uma frase;
   - **Num projeto real:** 2 ou 3 frases com a forma correta;
   - **Para estudar:** opcional, um link para a seção certa de `estudos.html` em aba nova.
4. **Derrota:** sirene, a polícia, "Preso!" e "Você não conseguiu hackear a tempo.", sem lição.

- **Botões depois da vitória ou da derrota:** **"Voltar à lista"** (abre de novo a lista do Modo hacker, já com o ✔ atualizado) e **"Fechar"**.
- **Foco:** quando o diálogo fecha, o foco volta ao botão que abriu o fluxo (🗑️ ou 🕵️ Modo hacker). O `main.js` guarda quem abriu, como o `#dialogo-info` já faz.
- **Textos:**
  - quem constrói escreve os textos dos 6 desafios, no tom dos que já existem;
  - limites: falha em até 1 linha, missão em até 2 frases, cada parte da lição em até 3 frases;
  - o link "Para estudar" só entra quando já existe uma seção certa em `estudos.html` (ex.: `#http` para cabeçalhos ou armazenamento). Sem seção certa, não entra link, e nenhuma seção nova é criada.

Fechar, Esc e "Desistir" param tudo, como hoje.

### 5.3 Os 6 desafios novos

| id | Nome | Como vence | Detecção | Lição (num projeto real) |
|---|---|---|---|---|
| `xp` | Pontuação falsa | edita o XP no localStorage para 9999 ou mais | observa o storage (como no reinício): `xp >= 9999` | pontuação e progresso ficam no servidor, e o servidor confere cada acerto |
| `trilha` | Furando a fila | edita o progresso para liberar a Trilha 2 sem terminar a 1 | observa o storage: `trilhaLiberada(lido, TRILHAS, 'tags')` é verdadeiro e a Trilha 2 estava bloqueada no começo | autorização (quem pode acessar o quê) é decidida no servidor, não por um botão escondido |
| `cadeado` | O cadeado de vidro | descobre a senha de um "cofre" lendo o JavaScript da página e digita no campo | resposta digitada | senha conferida no front-end não protege nada: quem confere é o servidor, com hash |
| `chave` | A chave esquecida | acha uma "chave de API" falsa deixada no código (`js/modo-hacker.js` ou um objeto global) e digita no campo | resposta digitada | segredos (chaves de API, senhas) nunca vão para o front-end; ficam em variáveis do servidor |
| `base64` | O segredo embaralhado | decodifica um texto em Base64 mostrado na tela (`atob` no console) e digita no campo | resposta digitada | codificar não é criptografar; dado sensível se protege com criptografia de verdade, no servidor |
| `escondido` | O botão invisível | acha no inspetor um código dentro de um elemento com `display: none` no próprio diálogo e digita no campo | resposta digitada | esconder com CSS não protege; o que o usuário não pode ver nem deve chegar ao navegador |

**Detalhes técnicos:**
- **Desafios de storage (`xp`, `trilha`):**
  - usam a mesma trava de salvamento do reinício (`pausarSalvamento`): durante o desafio o site não salva nada;
  - a detecção lê o localStorage a cada ~500 ms, como o desafio de hoje;
  - **ao terminar, por qualquer caminho** (vitória, derrota, desistência), o site **grava de novo o progresso que estava na memória** e desfaz a trapaça. O jogador nunca fica com 9999 XP nem com a Trilha 2 liberada sem merecer;
  - se o storage estiver inacessível, o desafio mostra "Não dá para fazer este desafio com o armazenamento bloqueado." e não começa;
  - no `trilha`, se a Trilha 2 já estiver liberada no começo, o desafio mostra "Você já liberou a Trilha 2 jogando. Este desafio é para quem ainda não liberou." e não começa.
- **Desafios de resposta (`cadeado`, `chave`, `base64`, `escondido`):**
  - o campo aceita a resposta com espaços nas pontas removidos e compara exatamente; resposta errada mostra "Não é isso." e não para o tempo;
  - a resposta certa fica no código, **de propósito**, porque é a falha que o desafio ensina;
  - no `cadeado`, a comparação fica legível no código (ex.: `if (senha === 'miau123')`);
  - na `chave`, é uma constante com nome óbvio (ex.: `API_KEY = 'gato-xxxx'`). O valor é **falso**, não serve para nada e o texto diz isso;
  - no `base64`, o texto codificado aparece na tela;
  - no `escondido`, o código fica num elemento `display: none` dentro do diálogo do desafio.
- **Desafios de storage, detecção:** a detecção usa `carregarProgresso(storage)`, já normalizado, e não o JSON cru.
- **Restauração:** a regra "restaurar o progresso no fim" vale para desafios com `restaurar: true` (`xp`, `trilha`), e não para o reinício.
- **Desafios de resposta:** não usam a trava de salvamento.
- **Registro:**
  - vencer marca o id em `progresso.hackeados` (lista de ids, sem duplicar). Isso **não dá XP nem estrelas**, e a lista só mostra "✔ hackeado";
  - o campo vai na mesma chave de progresso;
  - `carregarProgresso` aceita só uma lista de strings não vazias, sem duplicatas e com no máximo 20 itens. Lixo é descartado;
  - a tela ignora ids desconhecidos. Assim, `progresso.js` não precisa importar `hacker.js`, o que evita um import circular;
  - **"Não, só reiniciar"** (`reiniciarProgresso`) **mantém** `hackeados`, como mantém apelido, skin e som. Ele apaga só fases, estrelas e XP.
  - **Vencer o reinício pelo DevTools** apaga a chave inteira, então `hackeados` some junto (é o que o jogador fez de fato).
  - **Aviso (pedido do autor):**
    - **Onde:** na tela do cronômetro do reinício, que abre **depois de "Aceitar desafio"**.
    - **Quando:** só se `hackeados` tiver pelo menos um id conhecido.
    - **Texto:** **"Atenção: todo o seu progresso será perdido, incluindo os mini desafios feitos."**
    - **Como:** em destaque visual, com contraste de pelo menos 4,5:1, logo abaixo do título, e lido pelo leitor de tela junto com o título (ex.: `aria-describedby`, ou no anúncio inicial).
    - Sem mini desafio feito, a tela fica como hoje.
    - O aviso não aparece na pergunta inicial nem no "Não, só reiniciar".
  - O aviso "Ainda não há progresso para reiniciar." continua olhando só fases e XP, como hoje.
  - Nos desafios de storage, a marca é gravada **depois** de restaurar o progresso, para não ser perdida na restauração.
- **Duas regras diferentes:**
  - **Vitória do reinício** (`foiHackeado`): continua igual. Vale a chave sumir, ou ficar sem XP e sem fases concluídas.
  - **Aviso "Ainda não há progresso para reiniciar."**: continua olhando só fases e XP.

### 5.4 Arquitetura
- **`js/hacker.js`** passa a ter uma lista de desafios:
  - `DESAFIOS_HACKER = [{ id, nome, falha, missao, tempo, tipo: 'storage' | 'resposta', venceu?(lido, inicio), resposta?, licao: { explorou, projetoReal, estudo? } }]`;
  - o reinício entra na lista como `{ id: 'reinicio', tipo: 'storage', ... }`.
- **Motor:** o motor de cronômetro existente (`criarDesafioHacker`) vira genérico: recebe a função de vitória (para storage) ou expõe `conferir(texto)` (para resposta). Continua puro, com storage, relógio e intervalo injetados.
- **Telas:** as do diálogo ficam em `js/tela.js` (ou num módulo novo `js/modo-hacker.js`, à escolha do construtor), sempre com `el()`. O `main.js` orquestra trava, trilha sonora, sirene e restauração.
- **Versão dos módulos:** módulos novos entram no import map do `index.html` (regra da 1.0.0, com teste), e a versão sobe para `?v=1.1.0`. O `package.json` vai para 1.1.0.

## 6. Restrições que continuam valendo

- Vanilla, sem dependências, sem build; testes com `node --test`.
- DOM só com `el()`, sem `innerHTML`.
- `<dialog>` com foco preso, Esc fecha e o foco volta ao botão que abriu.
- Contraste de pelo menos 4,5:1 (cores novas viram token e entram em `tests/contraste.test.js`); teclado; 320px sem rolagem horizontal.
- `prefers-reduced-motion`; no máximo 3 piscadas por segundo.
- Textos em pt-BR, sem "provoque"/"provocou" e sem o nome do autor.
- README, CONTRIBUTING (como criar um desafio hacker), CHANGELOG `## [1.1.0]` e uma ADR nova.

## 7. Fora do escopo

Ataques reais (XSS, injeção de SQL em servidor), sites de terceiros, ranking online, a Toca do Hacker como trilha.

## 8. Decisões minhas (podem ser revistas)

- 6 desafios novos (tabela 5.3), além do reinício.
- Cronômetro padrão de 45 s nos novos; o reinício continua com 30.
- A trapaça dos desafios de storage é sempre desfeita no fim.
- Vencer desafio hacker não dá XP; só marca "✔ hackeado".
- O botão "🕵️ Modo hacker" fica no rodapé.
- A trilha de espião toca em todos os cronômetros, inclusive no do reinício.
- A versão vai para 1.1.0, com módulos em `?v=1.1.0`.
- O reinício mantém o fluxo de hoje, sem restaurar o progresso e sem "✔", e ganha o cartão de lição.
- "Não, só reiniciar" mantém os desafios hackeados (decisão do autor).
- Vencer o reinício pelo DevTools apaga tudo. Antes, na tela do cronômetro, aparece o aviso de atenção para quem já fez algum mini desafio (pedido do autor).
- Depois de vencer ou perder, os botões são "Voltar à lista" e "Fechar", e o foco volta a quem abriu.
- Quem constrói escreve os textos dos desafios, nos limites de tamanho da seção 5.2. O link para os estudos só entra quando já existe a seção certa.
