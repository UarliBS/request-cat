# Como contribuir

## Branches e Pull Requests

- A `main` é protegida: nada de commit direto (exceto o commit inicial).
- Crie uma branch a partir da `main`, por exemplo `feat/desafio-429` ou `fix/mensagem-timeout`.
- Abra um Pull Request preenchendo o modelo. Os testes (`npm test`) precisam passar no CI.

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

_(Esqueleto: o passo a passo completo será escrito na Task 8.)_

## Como registrar um ADR

1. Copie `docs/adr/0000-modelo.md` para `docs/adr/NNNN-titulo-curto.md`, com o próximo número.
2. Preencha as seções (Contexto, Decisão, Alternativas consideradas, Consequências).
3. Se a decisão substituir outra, marque a antiga como "Substituído por NNNN".
4. Cite o ADR no Pull Request.
