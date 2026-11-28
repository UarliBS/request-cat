# 0001. HTML, CSS e JS puros, sem build

- **Status:** Aceito
- **Data:** 28/11/2026

## Contexto

O Request Cat é um site estático para alunos, com prazo curto, publicado no GitHub Pages. A manipulação do DOM faz parte da nota e precisa ficar à vista.

## Decisão

Usar HTML, CSS e JavaScript puros, com módulos ES nativos do navegador e sem ferramentas de build.

## Alternativas consideradas

- **HTML/CSS/JS puros com módulos nativos (escolhida):** nada para instalar, deploy direto no GitHub Pages e DOM visível.
- **Vite:** traz conforto no desenvolvimento, mas exige Node e configuração extra de deploy. Com o prazo curto, o risco não compensa.
- **React:** descartado. Esconde a manipulação do DOM, que vale nota, e é complexo demais para o tamanho do projeto.

## Consequências

- Sem etapa de instalação ou compilação para rodar o site.
- O Vite pode ser adotado depois sem reescrever o código, se o projeto crescer.
- O limite real é o GitHub Pages não ter servidor, e isso vale para qualquer uma das três opções.
