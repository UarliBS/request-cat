# Como contribuir

## Branches e Pull Requests

- A `main` é protegida: nada de commit direto (exceto o commit inicial).
- Crie uma branch a partir da `main`. O nome depende da fase do projeto:
  - **Construção inicial (até a v1.0.0):** `tarefa/N-nome-curto`, por exemplo `tarefa/1-desafios-e-verificacao`.
  - **Depois da v1.0.0:** `feat/<nome>`, `fix/<nome>` ou `docs/<nome>`, por exemplo `feat/desafio-429`.
- Nos dois casos, abra um Pull Request para a `main` no github.com, preenchendo o modelo de PR.
- O check "testes" do CI precisa estar verde (`npm test`).
- Quem mantém o projeto faz o merge no github.com.

## Commits

Use [Conventional Commits](https://www.conventionalcommits.org/pt-br/), em português:

```
feat: adiciona desafio 429
fix: corrige mensagem de tempo limite
docs: atualiza README
chore: ajusta workflow
```

## Como adicionar um desafio

Os desafios são dados em `js/desafios.js`. Para criar um, adicione um bloco à lista com id, nível, título, objetivo, `verificar` (status, `metodos` e padrão de URL), dicas e passo a passo.

_(Passo a passo completo em breve.)_

## Como registrar um ADR

1. Copie `docs/adr/0000-modelo.md` para `docs/adr/NNNN-titulo-curto.md`, com o próximo número.
2. Preencha as seções (Contexto, Decisão, Alternativas consideradas, Consequências).
3. Se a decisão substituir outra, marque a antiga como "Substituído por NNNN".
4. Cite o ADR no Pull Request.
