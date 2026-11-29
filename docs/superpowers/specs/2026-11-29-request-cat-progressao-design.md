# Request Cat: progressão em fila, nomes das abas e gatos na trilha

Complementa `2026-11-28-request-cat-trilhas-design.md`. Onde divergem, vale este. Pedido do autor em 29/11/2026, antes da entrega de 30/11. Entra na 1.0.0.

## Por quê
Hoje o jogador pode abrir qualquer fase de um nível liberado e qualquer trilha. O autor quer uma progressão de jogo, como o Duolingo: seguir na ordem, ver o que falta bloqueado com cadeado e ter personagens animados ao lado da trilha.

## O que muda
- **Fila dentro da trilha:**
  - uma fase só libera quando a fase anterior da mesma trilha (na ordem de `fases`) estiver concluída;
  - a primeira fase da trilha começa liberada;
  - fase já concluída continua aberta para replay, mesmo que a anterior não esteja. Isso protege o progresso salvo de quem jogou fora de ordem;
  - a regra substitui a liberação por nível, e os níveis continuam como agrupamento visual;
  - "Próxima fase" e `idAtual` seguem a mesma regra.
- **Laboratório:** continua liberando ao concluir o Nível 2 da Trilha 1 e não entra na fila (não trava o Nível 3).
- **Cadeado:** nó bloqueado mostra 🔒 no lugar do código/selo (`aria-hidden`), continua `disabled`, e o rótulo acessível termina em "bloqueado".
- **Trilha 2 bloqueada até terminar a Trilha 1:**
  - "terminar" quer dizer todas as fases da Trilha 1 concluídas (o laboratório não conta);
  - a aba da Trilha 2 continua visível e focável, com 🔒 (`aria-hidden`) e o nome acessível "Trilha 2, bloqueada";
  - selecionar a aba mostra no painel o aviso "Termine a Trilha 1 para liberar a Oficina de Tags." no lugar do mapa;
  - um progresso salvo com `trilha: 'tags'` enquanto a Trilha 2 estiver bloqueada abre na Trilha 1;
  - fases da Trilha 2 já concluídas mantêm as estrelas e o XP.
  - **Regra geral:** cada trilha depois da primeira exige a anterior completa (campo `exige` na trilha, ou a ordem de `TRILHAS`; quem constrói escolhe).
- **Nomes das abas:** "Trilha 1" e "Trilha 2" (campo `rotuloAba`). Os nomes completos ("Rota dos Pedidos", "Oficina de Tags") continuam no título dentro do painel da trilha.
- **Aba ativa sem sublinhado:** a aba ativa não depende só da cor (WCAG 1.4.1). O sublinhado sai e ela ganha outro sinal que não é cor: fundo preenchido mais borda grossa, ou forma diferente, com contraste de pelo menos 4,5:1 no texto. Se surgir cor nova, ela entra em `tests/contraste.test.js`.
- **Gatos animados nos níveis:**
  - um gato pixel art ao lado do título de cada nível, usando as 6 skins de `js/skins.js` (`desenharSkin`), sem imagens novas;
  - cada nível tem uma skin diferente, e o lado alterna entre esquerda e direita;
  - animação leve em CSS (balançar, piscar), sem piscar mais de 3 vezes por segundo;
  - o gato é decorativo (`aria-hidden`), para quem pede menos movimento (`prefers-reduced-motion`) e cabe em 320px sem rolagem horizontal; no celular fica menor e encostado na lateral;
  - pode ganhar uma expressão diferente quando o nível está completo (opcional).

## Abordagens
- **Escolhida: a regra de liberação como uma função pura só** (`faseLiberada(progresso, trilha, id)` e `trilhaLiberada(progresso, id)`), usada pelo mapa, pelo `escolher`, por "Próxima fase" e por `idAtual`. Assim a regra não diverge entre as telas.
- **Descartada: só esconder os botões no mapa.** O `escolher` e "Próxima fase" continuariam abrindo fases fora de ordem.

## Fora do escopo
Mudar estrelas ou XP, a Toca do Hacker, sons novos.

## Decisões minhas (podem ser revistas)
- Fase concluída fora de ordem continua aberta.
- O laboratório fica fora da fila.
- "Terminar a Trilha 1" não inclui o laboratório.
- A aba bloqueada fica visível e focável e mostra um aviso, em vez de ficar desabilitada.
- A aba ativa ganha fundo preenchido mais borda no lugar do sublinhado.
- Os gatos usam as skins existentes, uma por nível.
