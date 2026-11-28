# 0006. Reinício do progresso com desafio hacker

- **Status:** Aceito
- **Data:** 28/11/2026

## Contexto

O jogador precisa de um jeito de zerar o progresso. Como o site guarda tudo no localStorage (ADR 0004), apagar o progresso pelo DevTools também é um jeito de zerar. Isso virou uma brincadeira: quem aceitar o desafio tem 30 segundos para "hackear" o site apagando o próprio progresso. Se o tempo acabar, chega a polícia gatinho.

Alguns pontos precisavam de decisão:

- Como a página percebe que o storage foi apagado pelo DevTools?
- Como evitar que o próprio site recrie a chave durante o desafio?
- O que fazer no celular, onde não há DevTools?
- Como animar o giroflex da polícia sem risco para quem tem fotossensibilidade?

## Decisão

- **Detecção por polling.** Enquanto o timer corre, `js/hacker.js` lê a chave `request-cat:progresso` a cada 500 ms.
  - O evento `storage` não serve: ele só dispara nas *outras* abas, nunca na aba que mudou o storage, e o DevTools age como se fosse a própria aba.
  - Conta como vitória a chave sumir (o "Delete" da aba Application ou `localStorage.removeItem`), o storage ficar vazio (`localStorage.clear()`), ou a chave ficar sem progresso nenhum (0 XP e nenhuma fase concluída).
  - Se ler o storage lançar um erro, porque o jogador bloqueou o storage, isso também conta como vitória. A leitura fica num try/catch e nunca quebra a página.
  - O módulo recebe o storage, o relógio e o intervalo por parâmetro. Assim, os testes rodam no Node com relógio falso.
- **Trava de salvamento.** Em `js/main.js`, todo salvamento passa por `salvar()`, e `pausarSalvamento(true)` faz esse salvamento não fazer nada enquanto o desafio corre.
  - Sem a trava, o botão de som, uma fase acertada por uma requisição que terminou no meio do timer ou um XP do laboratório gravariam de novo a chave. O jogador apagaria a chave e o site a recriaria logo depois, o que daria uma derrota injusta.
  - Ao desistir ou perder, a trava é solta e o progresso que está na memória é gravado de novo. Assim, "nada muda" mesmo que a chave tenha sido mexida no meio.
  - Ao vencer, o progresso é recarregado do storage, que está vazio, e o jogador volta para a página inicial. Se o jogador apagou a chave (ou rodou `localStorage.clear()`), apelido e gato também somem. Se ele só editou o valor para 0 XP e nenhuma fase (vitória por "progresso vazio"), o apelido e o gato podem continuar.
- **Celular.** Sem DevTools, o caminho do celular é "Não, só reiniciar". Ele zera fases, XP, teoria e pedidos salvos, mas mantém apelido, gato e som.
- **Giroflex seguro.** As luzes vermelha e azul trocam a cada 0,4 s, o que dá 1,25 piscada por segundo. O limite da WCAG 2.3.1 é de 3 piscadas por segundo. As luzes e o brilho ficam numa área pequena.
  - Com `prefers-reduced-motion`, o carro aparece parado e as luzes ficam acesas, sem piscar.
- **Diálogos** são `<dialog>` com `showModal()`.
  - O navegador já prende o foco e bloqueia o resto da página. Clicar no logo no meio do desafio não faz nada.
  - O Esc vale como "Não" ou "Desistir". Fechar o diálogo por qualquer caminho para o timer, e nada é chamado depois.
  - Ao fechar, o foco volta para o botão de reiniciar.

## Alternativas consideradas

- **Evento `storage`:** descartado porque não dispara na mesma aba.
- **Comparar só a chave sumindo:** descartado porque `localStorage.clear()` e editar o valor no DevTools também são formas válidas de "hackear".
- **Deixar cada lugar do código checar se o desafio está ativo antes de salvar:** descartado porque seria fácil esquecer um lugar. Um único `salvar()` com trava é mais seguro.
- **Botão "Reiniciar" simples, sem desafio:** descartado porque o desafio é o diferencial divertido do projeto. O caminho simples continua existindo ("Não, só reiniciar").

## Consequências

- O jogador ganha uma brincadeira que ensina, na prática, onde o site guarda os dados.
- Durante os 30 segundos, nada é salvo. Uma fase acertada nesse meio tempo só é gravada quando o desafio acaba (se o jogador vencer, ela some junto com o resto).
- Quem joga com o storage bloqueado vence logo na primeira checagem, porque não há o que apagar.
- Quem ainda não tem progresso vê o aviso "Ainda não há progresso para reiniciar." em vez do desafio. Sem isso, a vitória viria sozinha na primeira checagem.
