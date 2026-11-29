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

Os desafios são dados em `js/desafios.js`. O guia completo, com um bloco comentado e o significado de cada campo de `verificar`, está no README, em [Como adicionar um desafio novo](README.md#como-adicionar-um-desafio-novo).

Resumo:

1. Copie um bloco da lista `DESAFIOS` e troque os campos.
2. Teste a requisição no site rodando localmente (`python -m http.server 8000`).
3. Rode `npm test`: o teste de dados confere o formato de todos os blocos.
4. Abra o Pull Request, por exemplo na branch `feat/desafio-429`.

Todo desafio com verificação também precisa de:

- **`saibaMais`:** lista de 2 ou 3 parágrafos curtos, abertos no botão "Saiba mais". É contexto (o que significa, onde aparece, um exemplo), não a solução.
- **`estudo`:** o id da seção de `estudos.html` que o "Saiba mais" linka. Precisa estar em `SECOES_ESTUDO`, no `js/estudos.js`.
- **Dicas só de conceito:** exatamente 3, da mais vaga à mais clara, sem URL, sem host e sem o método pronto como instrução. O nome de um método só pode aparecer quando ele é o conceito ensinado. O guarda `semResposta`, em `tests/regras.js`, barra `https://`, o host, a URL da fase e trechos da rota; para um desafio novo, acrescente as palavras da rota em `PROIBIDAS`. O resto fica com a revisão humana.

## Como adicionar uma seção nos estudos

A página `estudos.html` é HTML escrito à mão. Para uma seção nova:

1. Acrescente um `<section id="meu-tema" class="estudo" aria-labelledby="t-meu-tema">` com um `<h2 id="t-meu-tema">` dentro do `<article>`, na posição desejada.
2. Acrescente o link `<a href="#meu-tema">` no sumário (`<nav aria-label="Sumário">`), na mesma ordem.
3. Acrescente `'meu-tema'` em `SECOES_ESTUDO`, no `js/estudos.js`: é a lista que o destaque do sumário usa.
4. Mantenha o conteúdo em HTML estático (nada que dependa de JS para aparecer), com `alt` nas imagens e links relativos.

## Como adicionar uma skin

As skins ficam em `js/skins.js`. O passo a passo, com os campos de cada skin e a convenção da grade de pixels, está no README, em [Como adicionar uma skin nova](README.md#como-adicionar-uma-skin-nova). Rode `npm test`: o `tests/skins.test.js` valida o formato (e fixa o número de skins, que precisa ser atualizado junto).

## Como registrar um ADR

1. Copie `docs/adr/0000-modelo.md` para `docs/adr/NNNN-titulo-curto.md`, com o próximo número.
2. Preencha as seções (Contexto, Decisão, Alternativas consideradas, Consequências).
3. Se a decisão substituir outra, marque a antiga como "Substituído por NNNN".
4. Cite o ADR no Pull Request.
