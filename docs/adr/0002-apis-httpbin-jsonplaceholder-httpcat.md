# 0002. APIs: httpbin, JSONPlaceholder e http.cat

- **Status:** Aceito
- **Data:** 28/11/2026

## Contexto

O aluno precisa provocar códigos de status HTTP reais, direto do navegador. Em 28/11/2026 testamos as APIs candidatas: todas liberam acesso direto do navegador (CORS).

## Decisão

- **httpbin.org** e **JSONPlaceholder** são a fonte dos códigos de status: respondem com o código real e reagem ao que o aluno envia.
- **http.cat** só ilustra o resultado (`https://http.cat/{código}` numa `<img>` com `alt` descritivo). Ela sempre responde 200 com uma imagem, então não serve como fonte do código.

## Alternativas consideradas

- **Usar a http.cat como fonte do código:** descartada, pois o status é sempre 200.
- **Backend próprio:** descartado, pois o GitHub Pages não tem servidor.

## Consequências

- O site depende de APIs de terceiros e precisa tratar falha de rede, tempo limite e API fora do ar.
- Os desafios ficam limitados ao que httpbin e JSONPlaceholder conseguem simular.
