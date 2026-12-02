# Request Cat: mais trilhas, botão de som, minimizar e "Mini desafios"

Complementa `2026-12-01-request-cat-modo-hacker-design.md`. Onde divergem, vale este. Pedido do autor em 02/12/2026, antes do merge da 1.1.0, então entra na **1.1.0**.

## Por quê
Hoje todo desafio toca a mesma música, o som só se desliga pelo botão do topo, e a tela modal do cronômetro cobre a página enquanto o aluno usa o site e o DevTools. O autor quer:
- variedade de música;
- controle do som ali mesmo;
- poder minimizar a tela e ver só a contagem;
- o nome "Mini desafios" no rodapé, "Gato hacker" no diálogo, e um gato hacker em pixel art no lugar do 🕵️.

## O que muda
- **Duas trilhas novas**, originais, no clima de espião, ao lado da `espiao`:
  - `perseguicao`: mais rápida, com baixo pulsante;
  - `infiltracao`: mais lenta e misteriosa, com notas graves e esparsas.
  - Não copiam nem parafraseiam nenhuma obra existente.
  - Cada cronômetro (mini desafios e reinício) **sorteia** uma das três ao começar, sem repetir a última tocada na sessão. A função de sorteio é pura e testável (recebe o aleatório e a última trilha).
  - Todas usam `tocarLaco`, aceleram nos 10 s finais (menos com movimento reduzido) e param em todas as saídas. Valem as mesmas regras de volume da `espiao`.
- **Botão de som na tela da contagem**, com 🔊 ou 🔇 e `aria-pressed`:
  - faz o mesmo que o botão do topo, desligando todos os sons, e os dois ficam sincronizados;
  - desligar para a música na hora, e a sirene da derrota também não toca;
  - religar no meio do cronômetro **retoma a música** do desafio (a mesma trilha sorteada);
  - a escolha fica salva no progresso, como hoje.
- **Minimizar:**
  - **Botão:** "Minimizar" na tela da contagem.
  - **Ao minimizar:** o diálogo sai da tela **sem encerrar o desafio** (o cronômetro, a música, a trava de salvamento e a sessão continuam). Fechar o `<dialog>` hoje encerra o desafio, então minimizar precisa de um caminho que não passe por esse fim.
  - **A contagem flutuante:** um botão fixo no **canto inferior esquerdo**, com o gato hacker em pixel art e o tempo ("23 s"). O nome acessível é "Abrir o desafio, faltam 23 segundos". Ela continua anunciando os marcos do cronômetro (10 e 0) numa região viva. Entra a partir dos 10 s, fica com destaque de urgência.
  - **Voltar:** clicar na contagem reabre a tela do desafio no mesmo estado: o tempo atual e o campo de resposta com o texto que já estava digitado. O foco vai para a tela reaberta.
  - **Fim com a tela minimizada:** vencer ou perder reabre o diálogo sozinho com "Hackeado!" ou "Preso!", e a contagem flutuante some.
  - **Esc** com a tela aberta continua encerrando o desafio, como hoje. Com a tela minimizada, Esc não faz nada no desafio.
  - **Durante a contagem minimizada:** o resto do site funciona. Abrir outro desafio ou o reinício é ignorado enquanto um desafio corre (vale a regra de um desafio por vez). O "Saiba mais" e o "Sobre" podem abrir normalmente.
  - **Movimento e tamanho:** com movimento reduzido, a contagem fica parada (sem pulsar). Em 320px, ela não cobre nenhum botão importante (ex.: "Enviar requisição" e "Próxima fase" precisam continuar clicáveis; se preciso, fica pequena).
- **Nomes e ícone:**
  - no rodapé, o botão passa a se chamar **"Mini desafios"**;
  - o título do diálogo da lista passa a ser **"Gato hacker"**;
  - o emoji 🕵️ sai do rodapé e entra um **gato hacker em pixel art** (SVG gerado de grade, como as skins, de headset; pode reaproveitar `desenharSkin` com o acessório de headset ou uma arte própria), `aria-hidden`, no botão do rodapé e na contagem flutuante.
  - Os textos que citam "Modo hacker" na tela mudam para os nomes novos. A documentação pode continuar chamando o recurso de "Modo hacker", desde que explique os nomes que aparecem na tela.

- **Aviso de atenção do reinício (pedido do autor):** na tela do cronômetro do reinício, o aviso "Atenção: todo o seu progresso será perdido, incluindo os mini desafios feitos." passa a ficar **logo abaixo da dica** ("Dica: este site guarda tudo no localStorage."), e não mais logo abaixo do título. O anúncio para leitor de tela e o destaque continuam iguais.

- **Ordem do topo (pedido do autor):** o logo continua à esquerda. À direita, a ordem passa a ser **perfil, XP, reiniciar progresso (🗑️), som (🔊)**, com o som encostado no canto direito. Antes era XP, 🗑️, som, perfil. A ordem no DOM acompanha a ordem visual (a ordem do Tab segue a tela). Em 320px tudo continua cabendo sem rolagem horizontal, mantendo as regras de esconder o texto do logo e do apelido. A posição do menu de perfil, se houver, é revista.

## Abordagens
- **Escolhida:** minimizar troca o `<dialog>` modal por um estado "minimizado", controlado pela sessão do desafio. A sessão já existe e é dona do cronômetro e da música, então a contagem flutuante é só outra tela dela.
- **Descartada:** usar `dialog.show()` não modal o tempo todo. O foco deixaria de ficar preso enquanto a tela está aberta, e o diálogo modal é exigência de acessibilidade do projeto.

## Fora do escopo
Mais desafios, ranking, volume ajustável.

## Decisões minhas (podem ser revistas)
- O sorteio vale também para o reinício e não repete a última trilha.
- O botão de som da contagem é o mesmo controle global.
- Esc com a tela aberta encerra o desafio, como hoje.
- A contagem flutuante tem destaque de urgência nos 10 s finais.
- O "Saiba mais" e o "Sobre" continuam abrindo com a contagem minimizada.
