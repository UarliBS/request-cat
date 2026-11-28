# Request Cat

Site estático para alunos fazerem o servidor responder códigos de status HTTP reais e aprenderem o que cada um significa.

Cada fase da trilha é um código. O aluno monta uma requisição de verdade (método, URL, cabeçalhos e corpo), envia para uma API pública e precisa fazer o servidor responder o código pedido. Quando acerta, vê o gato do código, a resposta e o mesmo pedido escrito em `fetch` e em `curl`.

**Jogar:** https://uarlibs.github.io/request-cat/

## O que tem

- **Nível 1 · O básico:** 200, 404 e 201.
- **Nível 2 · Na prática:** 405, 401 e 302.
- **Laboratório · Teoria:** 418, 500 e 503, que só dá para ver acontecer.
- Três níveis de ajuda. Sem ajuda vale 3 estrelas, com dicas 2 e com o passo a passo 1.
- O progresso (estrelas, XP e níveis) fica salvo no navegador.
- Efeitos sonoros 8-bit, desligados por padrão.

## Como rodar localmente

O site usa módulos ES (`<script type="module">`), então precisa ser servido por HTTP. **Abrir o `index.html` com dois cliques não funciona:** pelo endereço `file://` o navegador bloqueia os módulos e a página fica parada no "Carregando". Use um servidor qualquer, por exemplo:

```
python -m http.server 8000
```

Depois abra http://localhost:8000. Não há build nem dependências para instalar.

## Como testar

Precisa do Node 24 ou mais novo.

```
npm test
```

Os testes (`node --test`) cobrem a lógica pura: validação e verificação das tentativas, progresso, cliente da API, geração de código, sons, contraste das cores e o formato dos dados dos desafios. O CI roda o mesmo comando em cada Pull Request.

## Como adicionar um desafio novo

Os desafios são só dados, em `js/desafios.js`. Para criar um, copie um bloco da lista `DESAFIOS`, cole no fim e troque os campos. A trilha, os níveis e o laboratório se ajustam sozinhos.

Exemplo comentado (é o bloco real do desafio 401):

```js
{
  id: '401',            // o código em texto; precisa ser único
  codigo: 401,          // o mesmo código em número
  nivel: 2,             // 1, 2, 3...: o nível N libera quando todos os desafios do nível N-1 forem feitos
  titulo: 'Sem crachá', // nome curto, aparece na trilha
  objetivo: 'Acesse uma rota protegida sem token e receba o 401 Unauthorized.',
  cenario: 'O gato tentou entrar numa área restrita sem mostrar o crachá. ...',
  // Como o formulário começa. cabecalhos e corpo são opcionais.
  // O domínio desta URL é o único aceito no desafio.
  inicial: { metodo: 'GET', url: 'https://httpbin.org/' },
  // A regra de acerto (veja a tabela abaixo).
  verificar: { status: 401, metodos: ['GET'], url: /^https:\/\/httpbin\.org\/bearer\/?$/ },
  // Exatamente 3 dicas, da mais vaga à mais clara.
  dicas: [
    'Procure uma rota que exige um token de acesso.',
    'A rota se chama /bearer. Envie sem o cabeçalho Authorization.',
    'GET em https://httpbin.org/bearer, sem nenhum cabeçalho de autorização.',
  ],
  // Passos que resolvem o desafio (2 ou mais).
  passoAPasso: [
    'Deixe o método em GET.',
    'Use a URL https://httpbin.org/bearer.',
    'Não coloque cabeçalho Authorization e envie.',
  ],
  altGato: 'Gato de óculos escuros barrado por um segurança', // texto alternativo do gato
},
```

### Os campos de `verificar`

| Campo | O que significa |
| --- | --- |
| `status` | Número do código que a resposta precisa ter, por exemplo `401`. |
| `metodos` | Lista dos métodos aceitos, em maiúsculas, por exemplo `['GET']` ou `['POST', 'PUT']`. |
| `url` | Expressão regular (RegExp, não texto) que a URL final precisa casar. É ela que impede o atalho: sem ela, o aluno poderia pedir `https://httpbin.org/status/401` e "acertar" sem entender nada. A URL chega já normalizada, sempre com `https://`. |
| `redirecionado` | Opcional. Use `true` quando o acerto depende de ter havido um redirecionamento (como no 302). O `fetch` segue o redirecionamento sozinho, então `status` passa a ser o código do destino, normalmente `200`. |

Quando o código bate mas o método ou a URL não, o site avisa que o aluno chegou lá por outro caminho e não conta o acerto.

### Antes de abrir o Pull Request

1. Teste a requisição no navegador, no site rodando localmente. A API precisa responder com CORS liberado, senão o navegador bloqueia a resposta.
2. Rode `npm test`. O teste `tests/desafios.test.js` confere o formato de todos os blocos: campos obrigatórios, 3 dicas, `verificar.url` como RegExp, métodos válidos, ids únicos e que a regra não aceita o atalho `/status/{código}`.
3. Se o nível for novo (3 ou mais), ele aparece como "Nível N" na trilha. Para dar um nome, acrescente-o em `NOMES_NIVEL`, no `js/tela.js`.

Os cartões do laboratório ficam em `TEORIA`, no mesmo arquivo. Eles não têm verificação: só `id`, `codigo`, `titulo`, `cenario`, `url` e `altGato`.

## Créditos das APIs

- [httpbin.org](https://httpbin.org/): rotas que devolvem o pedido, exigem token, redirecionam e respondem qualquer status.
- [JSONPlaceholder](https://jsonplaceholder.typicode.com/): API falsa de posts, usada no 404 e no 201.
- [HTTP Cats](https://http.cat/): a imagem do gato de cada código.

## Documentação

- [Especificação](docs/superpowers/specs/2026-11-28-request-cat-design.md)
- [Decisões de arquitetura (ADRs)](docs/adr/)
- [Como contribuir](CONTRIBUTING.md)
- [Histórico de mudanças](CHANGELOG.md)

## Licença

[MIT](LICENSE)
