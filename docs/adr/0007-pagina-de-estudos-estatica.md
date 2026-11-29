# 0007. Página de estudos estática

- **Status:** Aceito
- **Data:** 28/11/2026

## Contexto

O jogo ensina pouco sobre a teoria por trás dos códigos. Faltava um lugar para ler sobre cliente-servidor, HTTP, HTTPS, verbos e os temas de HTML5 da avaliação (semântica, formulários, multimídia). A dúvida era onde esse conteúdo mora: como mais uma tela do app ou como um arquivo próprio.

## Decisão

- **`estudos.html` é um documento estático, escrito à mão**, ao lado do `index.html`, com `css/estudos.css` próprio e o CSS base do app.
- O conteúdo não depende de JavaScript. O `js/estudos.js` (módulo, sem script inline) só traz melhorias opcionais: destacar a seção atual no sumário e mostrar a mensagem do formulário de exemplo.
- Cada categoria é uma `<section id>`, então dá para linkar direto (`estudos.html#verbos`). O "Saiba mais" das fases usa isso, em aba nova, para não perder a fase em andamento. Os ids ficam em `SECOES_ESTUDO`.
- Os links entre as páginas são relativos, porque o site fica sob `/request-cat/` no GitHub Pages.
- Só a página inicial leva à página de estudos. Ela não entra na trilha nem no topo das outras telas.
- Os créditos são repetidos em HTML no rodapé da página (são três links). O diálogo "Sobre o projeto" só existe no app. O link do rodapé leva a `./#sobre`, e o app abre o diálogo ao chegar com esse endereço.

## Alternativas consideradas

- **Tela montada por JS dentro do app:** descartada. É pior para ler, não tem link direto por seção, não imprime bem e some sem JavaScript. Também obrigaria a montar um texto longo com `el()`.
- **Conteúdo em `<details>` ou diálogos dentro da fase:** descartado para a teoria geral. Fica curto demais e preso a uma fase. O contexto de cada código continua no "Saiba mais".
- **Gerar a página a partir de dados:** descartado. Seria uma camada a mais sem ganho, num texto que quase não muda.

## Consequências

- A página funciona como documento de verdade e mostra, na prática, a estrutura semântica e os formulários que ela ensina.
- Texto e navegação funcionam sem JavaScript e com leitor de tela.
- Há um pouco de duplicação (créditos no rodapé) e um segundo ponto de manutenção: uma seção nova exige mexer no HTML, no sumário e em `SECOES_ESTUDO`, como descrito no CONTRIBUTING.
- Não há busca nem quiz na página; isso ficou fora do escopo.
