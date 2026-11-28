# 0005. Sons gerados com a Web Audio API

- **Status:** Aceito
- **Data:** 28/11/2026

## Contexto

Efeitos sonoros 8-bit deixam o site mais divertido, mas o uso previsto é em laboratório, com muitos alunos juntos.

## Decisão

Gerar os sons por código com a Web Audio API e deixá-los **desligados por padrão**. O botão 🔇/🔊 fica fixo no topo e a escolha é salva.

## Alternativas consideradas

- **Arquivos de áudio:** descartados, pois aumentam o peso do site e trazem questões de direitos autorais.
- **Som ligado por padrão:** descartado, pois dezenas de alunos com som ao mesmo tempo atrapalhariam a aula.

## Consequências

- Nenhum arquivo de áudio para manter.
- Os sons ficam limitados ao que dá para sintetizar (cliques, melodias curtas, tons graves).
- O navegador só libera o áudio após uma ação do usuário, o que combina com o botão de ativar.
