# 0003. Verificação do desafio por método e URL

- **Status:** Aceito
- **Data:** 28/11/2026

## Contexto

Conferir só o código de status permite atalhos: `httpbin.org/status/404` devolve 404 sem o aluno entender o que causa um 404. Além disso, o `fetch` segue redirecionamentos sozinho (o JS não vê o 302) e `/basic-auth` pode abrir uma janela de login nativa do navegador.

## Decisão

Cada desafio guarda o código esperado, a lista de **métodos aceitos** (`metodos: string[]`) e um **padrão de URL** (domínio + caminho). O desafio só conta se status, método e URL baterem.

- Status certo com caminho errado (ex.: `/status/{código}` fora do nível 3): mostra a mensagem do atalho e não conclui o desafio.
- O desafio 405 aceita `POST`, `PUT`, `PATCH` e `DELETE` em `httpbin.org/get`.
- 302: verificado por `response.redirected === true`, e o site explica isso ao aluno.
- 401: usa `/bearer` sem `Authorization`, e não `/basic-auth`.

## Alternativas consideradas

- **Só conferir o status:** descartada, pois permite o atalho `/status/{código}`.
- **Um único método por desafio (`metodo`):** descartada, pois recusaria tentativas válidas (no 405, vários métodos servem).
- **`/basic-auth` para o 401:** descartada, pelo risco da janela de login nativa.

## Consequências

- Os desafios são dados em `desafios.js`, fáceis de ampliar.
- Quem cria um desafio precisa declarar os métodos e o padrão de URL.
- Uma URL de outro domínio recebe aviso antes do envio, para evitar erros de CORS que pareceriam falha de rede.
