# Changelog

Todas as mudanças relevantes deste projeto ficam aqui.
O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

## [Não lançado]

### Adicionado

- Estrutura inicial do repositório, documentação, ADRs e CI.
- Dados dos 6 desafios e 3 cartões de teoria; verificação de tentativas com bloqueio de atalho.
- Progresso salvo no navegador (estrelas, XP, níveis) e geração de código fetch e curl a partir do pedido.
- Cliente da API com tempo limite e erros amigáveis (rede, tempo, pedido inválido).
- Casca da página (cabeçalho, conteúdo, rodapé) e visual neon responsivo com teste de contraste WCAG.
- Trilha de fases, tela do desafio com ajudas e fluxo completo da requisição (carregamento, erros, gato, fetch/curl e conquista).
- Laboratório de teoria com os cartões 418, 500 e 503: "Ver acontecer" faz a requisição, mostra o status e o gato e dá +5 XP na primeira vez.
- Efeitos sonoros 8-bit (Web Audio) para clique, envio, acerto, erro, dica e fase desbloqueada, com botão 🔇/🔊 que lembra a escolha; começa desligado.
