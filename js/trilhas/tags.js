// Oficina de Tags: a trilha do HTML semântico, dos formulários e da multimídia.
// Fases dos tipos `escolha` (qual tag usar) e `codigo` (escrever ou consertar
// um trecho de HTML). Nas de código, cada regra recebe a árvore simples do HTML
// do jogador (js/fases/arvore.js) e devolve true ou false; as que falham viram
// a lista "O que ainda falta". `solucao` é o código que o passo a passo mostra.
// As imagens dos exemplos são gatos do http.cat; o vídeo é um nome fictício,
// porque as regras conferem só a estrutura.
import { todos, primeiro, temAtributo, dentroDe } from '../fases/arvore.js';

/** Texto de um atributo, sem espaços nas pontas ('' se não existir). */
const attr = (no, nome) => String(no?.atributos?.[nome] ?? '').trim();

/** O valor do atributo, em minúsculas (type="EMAIL" também vale). */
const attrMin = (no, nome) => attr(no, nome).toLowerCase();

/** O nó tem texto visível (sem contar espaços)? */
const temTexto = (no) => String(no?.texto ?? '').trim() !== '';

/** O nó `no` está dentro (em qualquer profundidade) de algum `tagPai`? */
const estaDentro = (arvore, no, tagPai) =>
  todos(arvore, tagPai).some((pai) => (pai.filhos ?? []).some((f) => todos(f, no.tag).includes(no)));

/** As classes do nó, separadas. */
const classes = (no) => attr(no, 'class').split(/\s+/).filter(Boolean);

/** Os inputs com esse type. */
const inputs = (arvore, tipo) => todos(arvore, 'input').filter((i) => attrMin(i, 'type') === tipo);

/** O label de um campo: um <label> com for igual ao id dele, ou um <label> em volta dele. */
const rotuloDe = (arvore, campo) => todos(arvore, 'label').find((l) =>
  (attr(campo, 'id') !== '' && attr(l, 'for') === attr(campo, 'id')) || todos(l, campo.tag).includes(campo)) ?? null;

/** Junta os passos do passo a passo com a solução no fim. */
const comSolucao = (passos, solucao) => [...passos, `O código completo fica assim:
${solucao}`];

// ---------- Nível 1 · Estrutura ----------

const SOLUCAO_ESQUELETO = `<header>
<h1>Blog do Gato</h1>
</header>
<nav>
<a href="#posts">Posts</a>
<a href="#sobre">Sobre</a>
</nav>
<main>
<p>Bem-vindo ao blog! Aqui o gato conta o que aprendeu.</p>
</main>
<footer>
<p>Feito com patas e HTML.</p>
</footer>`;

const INICIAL_DIV_SOUP = `<div class="topo">
<h1>Blog do Gato</h1>
</div>
<div class="menu">
<a href="#posts">Posts</a>
<a href="#sobre">Sobre</a>
</div>
<div class="conteudo">
<p>Hoje o gato aprendeu HTML semântico.</p>
</div>
<div class="rodape">
<p>Feito com patas e HTML.</p>
</div>`;

const SOLUCAO_DIV_SOUP = `<header>
<h1>Blog do Gato</h1>
</header>
<nav>
<a href="#posts">Posts</a>
<a href="#sobre">Sobre</a>
</nav>
<main>
<p>Hoje o gato aprendeu HTML semântico.</p>
</main>
<footer>
<p>Feito com patas e HTML.</p>
</footer>`;

// ---------- Nível 2 · Formulários ----------

const SOLUCAO_LABEL = `<form>
<label for="email">E-mail</label>
<input type="email" id="email" name="email" required>
<button type="submit">Assinar</button>
</form>`;

const INICIAL_FIELDSET = `<p>Qual é o petisco favorito do gato?</p>
<input type="radio" name="petisco" value="peixe"> Peixe
<input type="radio" name="petisco" value="frango"> Frango
<input type="radio" name="petisco" value="sache"> Sachê`;

const SOLUCAO_FIELDSET = `<fieldset>
<legend>Qual é o petisco favorito do gato?</legend>
<input type="radio" id="peixe" name="petisco" value="peixe">
<label for="peixe">Peixe</label>
<input type="radio" id="frango" name="petisco" value="frango">
<label for="frango">Frango</label>
<input type="radio" id="sache" name="petisco" value="sache">
<label for="sache">Sachê</label>
</fieldset>`;

// ---------- Nível 3 · Multimídia ----------

const INICIAL_ALT = `<h2>Galeria do gato</h2>
<img src="https://http.cat/200" width="300">
<img src="https://http.cat/404" width="300">
<p>Obrigado pela visita!</p>
<img src="https://http.cat/200" width="60" class="enfeite">`;

const SOLUCAO_ALT = `<h2>Galeria do gato</h2>
<img src="https://http.cat/200" width="300" alt="Gato branco sério ao lado de um notebook. Embaixo, o texto 200 OK.">
<img src="https://http.cat/404" width="300" alt="Gato com a cabeça escondida debaixo de papéis no chão, só o corpo e o rabo à mostra. Embaixo, o texto 404 Not Found.">
<p>Obrigado pela visita!</p>
<img src="https://http.cat/200" width="60" class="enfeite" alt="">`;

const SOLUCAO_FIGURE = `<figure>
<img src="https://http.cat/201" width="300" alt="Gato rindo na frente de um cimento fresco, com as pegadas dele marcadas no chão. Embaixo, o texto 201 Created.">
<figcaption>O gato estreou a calçada nova antes de todo mundo.</figcaption>
</figure>`;

const SOLUCAO_VIDEO = `<video src="gato-no-piano.mp4" controls width="320">
<track kind="captions" src="legendas-pt.vtt" srclang="pt-BR" label="Português">
Seu navegador não consegue mostrar este vídeo.
</video>`;

export const TAGS = {
  id: 'tags',
  nome: 'Oficina de Tags',
  rotuloAba: 'Trilha 2',
  // Só abre com a Rota dos Pedidos inteira feita (o laboratório não conta).
  exige: 'pedidos',
  niveis: { 1: 'Nível 1 · Estrutura', 2: 'Nível 2 · Formulários', 3: 'Nível 3 · Multimídia' },
  boasVindas: {
    titulo: 'Monte a página com as tags certas!',
    paragrafos: [
      'Cada fase da Oficina ensina uma parte do HTML: a estrutura da página, os formulários e as imagens e vídeos. Em algumas você escolhe a tag certa; em outras, escreve o HTML, confere e vê a prévia de como ele fica.',
      'Acertar sem ajuda vale 3 estrelas. Se precisar, abra as dicas 💡 (2 estrelas) ou o passo a passo (1 estrela). Escolha uma fase para começar.',
    ],
  },
  fases: [
    {
      id: 'tag-nav', tipo: 'escolha', nivel: 1, selo: 'Menu',
      titulo: 'O menu do site',
      objetivo: 'Escolha a tag certa para guardar o menu principal do site.',
      cenario: 'O gato está montando o blog dele. No topo vai uma lista de links: Início, Posts e Sobre. Ele quer que o navegador e o leitor de tela saibam que aquilo é o menu do site.',
      pergunta: 'Qual tag guarda o menu principal do site?',
      opcoes: [
        { valor: 'div', texto: '<div>', explicacao: 'A <div> funciona, mas não diz nada sobre o conteúdo: para o leitor de tela, é só uma caixa qualquer.' },
        { valor: 'nav', texto: '<nav>', explicacao: 'Isso! A <nav> marca um grupo de links de navegação. O leitor de tela consegue pular direto para ela.' },
        { valor: 'aside', texto: '<aside>', explicacao: 'O <aside> é para algo ao lado do assunto principal, como uma curiosidade. O menu principal não é um extra: é o caminho do site.' },
        { valor: 'section', texto: '<section>', explicacao: 'A <section> é uma parte do conteúdo com o seu próprio título, como um capítulo. Ela não diz que ali há links de navegação.' },
      ],
      resposta: 'nav',
      dicas: [
        'Pense no que esse bloco faz: ele leva a pessoa de uma página para outra do site.',
        'O nome da tag certa é um pedaço, em inglês, da palavra "navegação".',
        'Uma tag genérica não diz nada sobre o conteúdo. Procure a opção que diz "aqui estão os links do site".',
      ],
      passoAPasso: [
        'O menu é um grupo de links que leva a pessoa pelo site, ou seja, é a navegação.',
        'A tag de navegação é a <nav>.',
        'Marque a opção <nav> e clique em "Conferir".',
      ],
      saibaMais: [
        'A tag de navegação existe desde o HTML5. Ela não muda a aparência da página: o que muda é o significado. O leitor de tela anuncia "navegação" e deixa a pessoa pular direto para lá.',
        'Nem todo grupo de links precisa dela. Ela é para os blocos de navegação importantes, como o menu principal ou um sumário. Os links soltos no meio de um texto ficam como estão.',
        'Exemplo: a página de estudos deste jogo tem o sumário dentro de uma tag de navegação, no topo da página.',
      ],
      estudo: 'semantica',
    },
    {
      id: 'tag-main', tipo: 'escolha', nivel: 1, selo: 'Miolo',
      titulo: 'O conteúdo principal',
      objetivo: 'Escolha a tag do conteúdo principal da página, aquele que só existe uma vez por página.',
      cenario: 'Na página do blog há o topo, o menu, o rodapé e, no meio, os posts. O gato quer marcar esse miolo, que é o motivo de a pessoa ter aberto a página.',
      pergunta: 'Qual tag guarda o conteúdo principal, que só existe uma vez por página?',
      opcoes: [
        { valor: 'body', texto: '<body>', explicacao: 'O <body> guarda tudo o que aparece na página, inclusive o topo, o menu e o rodapé. Ele não separa o conteúdo principal do resto.' },
        { valor: 'section', texto: '<section>', explicacao: 'Uma página pode ter muitas <section>, uma para cada parte do assunto. Ela não marca o conteúdo principal.' },
        { valor: 'main', texto: '<main>', explicacao: 'Isso! O <main> é o conteúdo principal, e só existe um visível por página. O leitor de tela consegue pular direto para ele.' },
        { valor: 'article', texto: '<article>', explicacao: 'O <article> é um conteúdo que faz sentido sozinho, como um post. Uma página pode ter vários, e eles costumam ficar dentro do conteúdo principal.' },
      ],
      resposta: 'main',
      dicas: [
        'Procure a tag que separa o miolo da página do topo, do menu e do rodapé.',
        'A tag certa só aparece uma vez por página. Das opções, quais podem se repetir?',
        'O nome dela, em inglês, quer dizer "principal".',
      ],
      passoAPasso: [
        'O conteúdo principal é único na página e não inclui o topo, o menu nem o rodapé.',
        'A tag que marca esse miolo é a <main>.',
        'Marque a opção <main> e clique em "Conferir".',
      ],
      saibaMais: [
        'O conteúdo principal é o que muda de uma página para outra do site. O topo, o menu e o rodapé costumam se repetir em todas as páginas, então ficam fora dele.',
        'Com essa marcação, quem usa leitor de tela pode pular direto para o conteúdo, sem ouvir o menu inteiro de novo em cada página.',
        'Exemplo: numa loja virtual, a lista de produtos é o conteúdo principal; o logo, a busca e os links do rodapé ficam fora.',
      ],
      estudo: 'semantica',
    },
    {
      id: 'tag-article', tipo: 'escolha', nivel: 1, selo: 'Post',
      titulo: 'Um post que fica de pé sozinho',
      objetivo: 'Escolha a tag para um post do blog, um conteúdo que faz sentido mesmo fora da página.',
      cenario: 'O gato escreveu o post "Como derrubar um copo da mesa". Esse post poderia ser copiado para outro site ou compartilhado sozinho, e continuaria fazendo sentido.',
      pergunta: 'Qual tag guarda um post de blog que faz sentido sozinho?',
      opcoes: [
        { valor: 'section', texto: '<section>', explicacao: 'A <section> é uma parte de algo maior, como um capítulo. Fora da página, ela pode perder o sentido.' },
        { valor: 'article', texto: '<article>', explicacao: 'Isso! O <article> é um conteúdo completo, que faz sentido sozinho: um post, uma notícia, um comentário.' },
        { valor: 'aside', texto: '<aside>', explicacao: 'O <aside> é para algo ao lado do assunto, como uma curiosidade. O post é o próprio assunto.' },
        { valor: 'div', texto: '<div>', explicacao: 'A <div> só agrupa, sem dizer o que o conteúdo é. Ninguém, nem o navegador, sabe que ali há um post.' },
      ],
      resposta: 'article',
      dicas: [
        'Faça o teste: se você tirar esse bloco da página e colar em outro lugar, ele ainda faz sentido?',
        'Pense nas notícias de um jornal: cada uma é um texto completo, com título e conteúdo próprios.',
        'O nome da tag certa, em inglês, é a palavra usada para uma matéria de jornal ou revista.',
      ],
      passoAPasso: [
        'O post faz sentido sozinho, mesmo fora da página: é um conteúdo independente.',
        'A tag para conteúdo independente é a <article>.',
        'Marque a opção <article> e clique em "Conferir".',
      ],
      saibaMais: [
        'Um artigo, no HTML, é qualquer conteúdo completo e independente: um post, uma notícia, um comentário, o cartão de um produto. Se ele pode ser compartilhado sozinho, é um artigo.',
        'Uma seção é diferente: ela divide um assunto em partes, e cada parte costuma ter o seu título. Um artigo pode ter seções, e uma seção pode ter vários artigos.',
        'Exemplo: a página inicial de um blog tem vários posts, um artigo para cada, todos dentro do conteúdo principal.',
      ],
      estudo: 'semantica',
    },
    {
      id: 'tag-esqueleto', tipo: 'codigo', nivel: 1, selo: 'Base',
      titulo: 'O esqueleto da página',
      objetivo: 'Escreva o esqueleto do blog: um header com um h1, um nav, um main e um footer.',
      cenario: 'Antes de escrever os posts, o gato quer a estrutura da página pronta: o topo com o nome do blog, o menu, o miolo e o rodapé. Cada parte com a tag que diz o que ela é.',
      rotulo: 'Seu HTML (o que vai dentro do body)',
      regras: [
        { descricao: 'Existe um <header> com um <h1> dentro.', conferir: (a) => dentroDe(a, 'h1', 'header') },
        {
          descricao: 'O <h1> do header tem um texto, como o nome do blog.',
          // Sem <h1> no header, quem reclama é a regra de cima: esta só julga o texto.
          conferir: (a) => {
            const h1s = todos(a, 'header').flatMap((h) => todos(h, 'h1'));
            return h1s.length === 0 || h1s.some(temTexto);
          },
        },
        { descricao: 'Existe um <nav> para o menu.', conferir: (a) => primeiro(a, 'nav') !== null },
        { descricao: 'Existe um <main>, e só um.', conferir: (a) => todos(a, 'main').length === 1 },
        { descricao: 'Existe um <footer> para o rodapé.', conferir: (a) => primeiro(a, 'footer') !== null },
      ],
      solucao: SOLUCAO_ESQUELETO,
      dicas: [
        'Pense na página de cima para baixo: o topo, o menu, o miolo e o rodapé. Cada parte tem a sua tag.',
        'O título principal da página fica dentro do topo. Toda tag aberta precisa ser fechada, com a barra: </...>.',
        'O conteúdo principal só pode aparecer uma vez. Se a lista "O que ainda falta" reclamar, conte quantas vezes você abriu essa tag.',
      ],
      passoAPasso: comSolucao([
        'Abra o topo com <header> e coloque dentro um <h1> com o nome do blog. Feche com </header>.',
        'Depois, abra um <nav> com dois links (<a>) e feche com </nav>.',
        'Abra um <main> com um parágrafo de boas-vindas e feche com </main>.',
        'Por fim, um <footer> com um parágrafo de créditos.',
      ], SOLUCAO_ESQUELETO),
      saibaMais: [
        'Topo, menu, conteúdo principal e rodapé são as partes que quase todo site tem. Com as tags semânticas, o navegador, o leitor de tela e os buscadores sabem o que é cada parte.',
        'O topo não precisa ficar só no começo da página: um artigo também pode ter o seu próprio topo e o seu próprio rodapé. Já o conteúdo principal é um só.',
        'O menu pode ficar dentro do topo ou logo depois dele. As duas formas estão certas.',
      ],
      estudo: 'semantica',
    },
    {
      id: 'tag-div-soup', tipo: 'codigo', nivel: 1, selo: 'Sopa',
      titulo: 'Sopa de divs',
      objetivo: 'Conserte a página: troque cada div class="topo", "menu", "conteudo" e "rodape" pela tag semântica certa.',
      cenario: 'Um gato apressado fez o blog só com <div>. Funciona, mas ninguém, nem o navegador, sabe o que é cada parte. O nome das classes já conta o que cada caixa deveria ser.',
      rotulo: 'HTML para consertar',
      inicial: INICIAL_DIV_SOUP,
      regras: [
        { descricao: 'O topo virou um <header>, com o <h1> dentro.', conferir: (a) => dentroDe(a, 'h1', 'header') },
        { descricao: 'O menu virou um <nav>, com os links dentro.', conferir: (a) => dentroDe(a, 'a', 'nav') },
        { descricao: 'O conteúdo virou um <main>, com o texto dentro.', conferir: (a) => todos(a, 'main').length === 1 && temTexto(primeiro(a, 'main')) },
        { descricao: 'O rodapé virou um <footer>, com o texto dentro.', conferir: (a) => todos(a, 'footer').some(temTexto) },
        {
          descricao: 'Não sobrou nenhuma <div> com a classe topo, menu, conteudo ou rodape.',
          conferir: (a) => todos(a, 'div').every((d) => !classes(d).some((c) => ['topo', 'menu', 'conteudo', 'rodape'].includes(c))),
        },
      ],
      solucao: SOLUCAO_DIV_SOUP,
      dicas: [
        'Leia a classe de cada caixa: ela diz o que a caixa é. Topo, menu, conteúdo e rodapé têm, cada um, uma tag própria no HTML5.',
        'Troque o nome da tag na abertura e no fechamento. O que está dentro (o título, os links, os parágrafos) pode ficar igual.',
        'Se a lista ainda reclamar de uma caixa antiga, procure a última que você não trocou: o fechamento </div> também precisa mudar.',
      ],
      passoAPasso: comSolucao([
        'Troque <div class="topo"> por <header> e o </div> dele por </header>.',
        'Troque <div class="menu"> por <nav>, <div class="conteudo"> por <main> e <div class="rodape"> por <footer>, sempre trocando também o fechamento.',
        'As classes podem sair: a própria tag já diz o que cada parte é.',
      ], SOLUCAO_DIV_SOUP),
      saibaMais: [
        '"Div soup" (sopa de divs) é o apelido de uma página feita só de caixas genéricas. Ela aparece igual na tela, mas o leitor de tela não tem como pular para o menu ou para o conteúdo.',
        'A caixa genérica continua útil: quando você só precisa agrupar coisas para o CSS, sem significado, ela é a escolha certa. O problema é usar só ela.',
        'O nome de uma classe é só para quem lê o código e para o CSS. O navegador não entende a palavra "rodape" escrita numa classe; ele entende a tag.',
      ],
      estudo: 'semantica',
    },

    // ---------- Nível 2 · Formulários ----------
    {
      id: 'tag-label', tipo: 'codigo', nivel: 2, selo: 'E-mail',
      titulo: 'O campo de e-mail',
      objetivo: 'Escreva um campo de e-mail obrigatório, com um label ligado a ele por for e id, type="email" e required.',
      cenario: 'O gato quer uma newsletter. O formulário precisa de um campo de e-mail que o navegador confira sozinho, que não possa ficar vazio e que tenha um rótulo que o leitor de tela leia junto.',
      rotulo: 'Seu HTML',
      regras: [
        { descricao: 'Existe um <input> com type="email".', conferir: (a) => inputs(a, 'email').length > 0 },
        { descricao: 'O campo de e-mail é obrigatório (required).', conferir: (a) => inputs(a, 'email').some((i) => temAtributo(i, 'required')) },
        { descricao: 'O campo de e-mail tem um id.', conferir: (a) => inputs(a, 'email').some((i) => attr(i, 'id') !== '') },
        {
          descricao: 'Um <label> tem o for igual ao id do campo de e-mail.',
          conferir: (a) => inputs(a, 'email').some((i) => attr(i, 'id') !== '' && todos(a, 'label').some((l) => attr(l, 'for') === attr(i, 'id'))),
        },
        { descricao: 'O <label> tem um texto, como "E-mail".', conferir: (a) => todos(a, 'label').length > 0 && todos(a, 'label').every(temTexto) },
      ],
      solucao: SOLUCAO_LABEL,
      dicas: [
        'São duas peças: o rótulo (o texto que aparece antes do campo) e o próprio campo. Elas se ligam por um nome que você inventa.',
        'O campo tem um atributo que diz o tipo de dado. Existe um tipo só para endereços de e-mail, e ele faz o navegador conferir se tem @.',
        'Para o navegador não deixar enviar vazio, falta um atributo sem valor, que em inglês quer dizer "obrigatório". O nome no rótulo e o id do campo precisam ser iguais, letra por letra.',
      ],
      passoAPasso: comSolucao([
        'Escreva o rótulo: <label for="email">E-mail</label>.',
        'Escreva o campo com o mesmo nome no id: <input type="email" id="email" name="email" required>.',
        'Se quiser, embrulhe tudo num <form> com um botão de enviar.',
      ], SOLUCAO_LABEL),
      saibaMais: [
        'Com o rótulo ligado ao campo, clicar no texto coloca o cursor no campo, e o leitor de tela lê o rótulo quando a pessoa chega nele. Um texto solto do lado não faz nada disso.',
        'O tipo de e-mail faz o celular mostrar um teclado com @ e faz o navegador recusar um texto sem @ antes de enviar. Isso é a validação nativa: funciona sem JavaScript.',
        'Mesmo assim, o servidor precisa conferir os dados de novo: a validação do navegador ajuda quem usa o site, mas pode ser desligada por quem quiser burlar.',
      ],
      estudo: 'formularios',
    },
    {
      id: 'tag-tipo-data', tipo: 'escolha', nivel: 2, selo: 'Data',
      titulo: 'A data de nascimento',
      objetivo: 'Escolha o type do input para a data de nascimento.',
      cenario: 'No cadastro do clube dos gatos, cada tutor informa a data de nascimento do gato. O gato quer que o navegador mostre um calendário e só aceite datas de verdade.',
      pergunta: 'Qual type usar no campo da data de nascimento?',
      opcoes: [
        { valor: 'text', texto: 'type="text"', explicacao: 'Com texto livre, dá para escrever "ontem" ou "31/02". O navegador não confere nada nem mostra calendário.' },
        { valor: 'number', texto: 'type="number"', explicacao: 'O número aceita só um valor, como 2024. Uma data tem dia, mês e ano, e o navegador não mostra calendário.' },
        { valor: 'date', texto: 'type="date"', explicacao: 'Isso! O type="date" mostra um calendário e só aceita datas que existem. O valor chega ao servidor no formato ano-mês-dia.' },
        { valor: 'datetime-local', texto: 'type="datetime-local"', explicacao: 'Esse tipo pede a data e também a hora. Para o aniversário, a hora sobra.' },
      ],
      resposta: 'date',
      dicas: [
        'O tipo do campo muda o que o navegador mostra: teclado, calendário, botões de mais e menos.',
        'Procure a opção que pede só dia, mês e ano, sem pedir nada além disso.',
        'O nome do tipo certo é a palavra em inglês para "data".',
      ],
      passoAPasso: [
        'A data de nascimento tem dia, mês e ano, e não tem hora.',
        'O tipo que pede exatamente isso é o type="date".',
        'Marque a opção type="date" e clique em "Conferir".',
      ],
      saibaMais: [
        'O tipo do campo é uma das partes mais úteis do HTML5: com uma palavra, o celular troca o teclado e o navegador confere o valor antes de enviar.',
        'Cada navegador desenha o calendário do seu jeito, e ele aparece na língua de quem usa. Mas o valor que vai para o servidor tem sempre o mesmo formato: ano-mês-dia, como 2024-03-15.',
        'Também dá para limitar o campo com min e max, por exemplo para não aceitar uma data no futuro.',
      ],
      estudo: 'formularios',
    },
    {
      id: 'tag-fieldset', tipo: 'codigo', nivel: 2, selo: 'Grupo',
      titulo: 'Rádios sem rótulo',
      objetivo: 'Conserte o grupo de rádios: coloque-os num fieldset com legend e dê um label a cada rádio.',
      cenario: 'Na enquete do petisco favorito, a pergunta está num parágrafo solto e cada opção é só um texto ao lado da bolinha. Clicar no texto não marca nada, e o leitor de tela lê só "botão de opção", sem saber qual.',
      rotulo: 'HTML para consertar',
      inicial: INICIAL_FIELDSET,
      regras: [
        { descricao: 'Os três rádios (input type="radio") continuam lá.', conferir: (a) => inputs(a, 'radio').length >= 3 },
        {
          descricao: 'Todos os rádios têm o mesmo name, para formar um grupo só.',
          conferir: (a) => {
            const nomes = inputs(a, 'radio').map((r) => attr(r, 'name'));
            return nomes.length > 0 && nomes[0] !== '' && nomes.every((n) => n === nomes[0]);
          },
        },
        {
          descricao: 'Todos os rádios estão dentro de um <fieldset>.',
          conferir: (a) => inputs(a, 'radio').length > 0 && inputs(a, 'radio').every((r) => estaDentro(a, r, 'fieldset')),
        },
        {
          descricao: 'O <fieldset> começa com um <legend> com a pergunta.',
          conferir: (a) => todos(a, 'fieldset').some((f) => f.filhos?.[0]?.tag === 'legend' && temTexto(f.filhos[0])),
        },
        {
          descricao: 'Cada rádio tem um <label> com texto: com o for igual ao id do rádio, ou em volta dele.',
          conferir: (a) => inputs(a, 'radio').length > 0 && inputs(a, 'radio').every((r) => temTexto(rotuloDe(a, r))),
        },
      ],
      solucao: SOLUCAO_FIELDSET,
      dicas: [
        'Opções que respondem à mesma pergunta andam juntas. O HTML tem uma tag que agrupa campos e outra que dá um título ao grupo.',
        'O título do grupo tem de ser a primeira coisa dentro dele. A pergunta do parágrafo pode virar esse título.',
        'Cada bolinha precisa do seu rótulo. Dá para ligar os dois pelo id do rádio, ou colocar o rádio dentro do rótulo, junto com o texto.',
      ],
      passoAPasso: comSolucao([
        'Embrulhe os rádios num <fieldset> e troque o <p> da pergunta por um <legend>, logo no começo do fieldset.',
        'Dê um id a cada rádio, como id="peixe".',
        'Troque o texto solto de cada opção por um <label for="peixe">Peixe</label>, com o for igual ao id do rádio.',
      ], SOLUCAO_FIELDSET),
      saibaMais: [
        'O grupo com título faz o leitor de tela anunciar a pergunta junto com cada opção: "Qual é o petisco favorito do gato? Peixe, botão de opção". Sem ele, a pessoa ouve só as opções, sem saber a pergunta.',
        'O name igual é o que faz as bolinhas serem um grupo: marcar uma desmarca as outras. Com names diferentes, daria para marcar todas.',
        'O rótulo também aumenta a área de clique: tocar na palavra marca a bolinha. Isso ajuda muito no celular, onde a bolinha é pequena.',
      ],
      estudo: 'formularios',
    },

    // ---------- Nível 3 · Multimídia ----------
    {
      id: 'tag-alt', tipo: 'codigo', nivel: 3, selo: 'Alt',
      titulo: 'Imagens sem texto alternativo',
      objetivo: 'Conserte a galeria: toda img precisa de alt. As fotos ganham uma descrição; o enfeite pode ter alt vazio.',
      cenario: 'A galeria do gato tem duas fotos e, no fim, a primeira foto de novo, pequenininha, só como enfeite (class="enfeite"). Nenhuma imagem tem texto alternativo, e o leitor de tela não sabe o que mostrar a quem não enxerga.',
      rotulo: 'HTML para consertar',
      inicial: INICIAL_ALT,
      regras: [
        { descricao: 'As três imagens continuam lá.', conferir: (a) => todos(a, 'img').length >= 3 },
        { descricao: 'Toda <img> tem o atributo alt.', conferir: (a) => todos(a, 'img').length > 0 && todos(a, 'img').every((i) => temAtributo(i, 'alt')) },
        {
          descricao: 'As fotos (as imagens sem class="enfeite") têm um alt que descreve a foto.',
          conferir: (a) => {
            const fotos = todos(a, 'img').filter((i) => !classes(i).includes('enfeite'));
            return fotos.length > 0 && fotos.every((i) => attr(i, 'alt') !== '');
          },
        },
      ],
      solucao: SOLUCAO_ALT,
      dicas: [
        'O texto alternativo é um atributo da própria imagem. O leitor de tela lê esse texto no lugar dela, e ele aparece se a imagem não carregar.',
        'Descreva o que importa em cada foto, como se contasse a alguém pelo telefone: quem está nela, o que faz e o texto escrito nela.',
        'O enfeite repete uma foto e não traz informação nova. Ele também precisa do atributo, mas com o valor vazio, entre aspas sem nada dentro, para o leitor de tela pular a imagem.',
      ],
      passoAPasso: comSolucao([
        'Abra a prévia para ver cada foto e acrescente em cada uma um alt que descreve a foto.',
        'No enfeite, acrescente alt="" (vazio), porque ele só repete a primeira foto.',
        'Confira: as três imagens têm alt, e as duas fotos têm uma descrição.',
      ], SOLUCAO_ALT),
      saibaMais: [
        'Sem texto alternativo, o leitor de tela costuma ler o nome do arquivo da imagem, o que não ajuda ninguém. Com ele, a pessoa sabe o que a imagem mostra.',
        'O atributo vazio e a falta do atributo são coisas diferentes. Vazio diz "esta imagem é só enfeite, pode pular". Sem o atributo, o leitor de tela não sabe se a imagem importa.',
        'Uma boa descrição é curta e conta o que importa naquele contexto. Não precisa começar com "imagem de": o leitor de tela já avisa que é uma imagem.',
      ],
      estudo: 'multimidia',
    },
    {
      id: 'tag-figure', tipo: 'codigo', nivel: 3, selo: 'Foto',
      titulo: 'Foto com legenda',
      objetivo: 'Escreva uma imagem com legenda: um figure com uma img (com alt) e um figcaption dentro.',
      cenario: 'O gato quer publicar a foto do dia com uma legenda embaixo. A legenda precisa ficar ligada à foto, e não ser só um parágrafo qualquer depois dela.',
      rotulo: 'Seu HTML',
      regras: [
        { descricao: 'Existe um <figure> com uma <img> dentro.', conferir: (a) => dentroDe(a, 'img', 'figure') },
        {
          descricao: 'A <img> do figure tem um alt que descreve a foto.',
          conferir: (a) => todos(a, 'figure').some((f) => todos(f, 'img').some((i) => attr(i, 'alt') !== '')),
        },
        {
          descricao: 'No mesmo figure da foto há um <figcaption> com o texto da legenda.',
          conferir: (a) => todos(a, 'figure').some((f) => todos(f, 'img').some((i) => attr(i, 'alt') !== '') && todos(f, 'figcaption').some(temTexto)),
        },
      ],
      solucao: SOLUCAO_FIGURE,
      dicas: [
        'São três peças: uma caixa que junta a foto e a legenda, a imagem e a própria legenda.',
        'A caixa tem o nome de "figura" em inglês, e a legenda tem o mesmo começo de nome, com "caption" no fim.',
        'A imagem dentro da caixa ainda precisa do texto alternativo: a legenda complementa a foto, mas não descreve a imagem para quem não vê.',
      ],
      passoAPasso: comSolucao([
        'Abra um <figure>.',
        'Dentro dele, coloque a <img> com src="https://http.cat/201" e um alt que descreve a foto.',
        'Ainda dentro dele, escreva a legenda num <figcaption> e feche com </figure>.',
      ], SOLUCAO_FIGURE),
      saibaMais: [
        'A figura é um conteúdo que ilustra o texto e poderia mudar de lugar sem atrapalhar a leitura: uma foto, um gráfico, um trecho de código.',
        'A legenda e o texto alternativo têm papéis diferentes: a legenda é vista por todo mundo e comenta a foto; o texto alternativo descreve a imagem para quem não pode vê-la.',
        'A página de estudos deste jogo usa uma figura com legenda para mostrar o gato do 404.',
      ],
      estudo: 'multimidia',
    },
    {
      id: 'tag-video', tipo: 'codigo', nivel: 3, selo: 'Vídeo',
      titulo: 'Vídeo com legendas',
      objetivo: 'Escreva um video com controls e uma track kind="captions" com o arquivo de legendas.',
      cenario: 'O gato gravou um vídeo tocando piano e quer que todo mundo aproveite: com botões de play e volume, e com legendas para quem não pode ouvir. O nome do arquivo pode ser inventado: a fase confere só a estrutura.',
      rotulo: 'Seu HTML',
      regras: [
        { descricao: 'Existe um <video> com o atributo controls.', conferir: (a) => todos(a, 'video').some((v) => temAtributo(v, 'controls')) },
        {
          descricao: 'O <video> diz qual é o arquivo: tem src, ou um <source> com src dentro.',
          conferir: (a) => todos(a, 'video').some((v) => attr(v, 'src') !== '' || todos(v, 'source').some((s) => attr(s, 'src') !== '')),
        },
        {
          descricao: 'Dentro do <video> há uma <track> com kind="captions".',
          conferir: (a) => todos(a, 'video').some((v) => todos(v, 'track').some((t) => attrMin(t, 'kind') === 'captions')),
        },
        {
          descricao: 'A <track> tem src, com o arquivo das legendas (.vtt).',
          conferir: (a) => {
            const tracks = todos(a, 'video').flatMap((v) => todos(v, 'track'));
            return tracks.length > 0 && tracks.every((t) => attr(t, 'src') !== '');
          },
        },
      ],
      solucao: SOLUCAO_VIDEO,
      dicas: [
        'Sem um atributo especial, o vídeo aparece sem botão nenhum: nem play, nem volume. É um atributo sem valor, como o de campo obrigatório.',
        'As legendas ficam num arquivo separado, e uma tag vazia dentro do vídeo aponta para ele. Ela tem um atributo que diz o tipo de texto.',
        'O tipo certo para quem não ouve é o das legendas que contam também os sons, como "miau" e "música tocando". Em inglês, essas legendas se chamam "closed captions".',
      ],
      passoAPasso: comSolucao([
        'Abra um <video> com src="gato-no-piano.mp4" e o atributo controls.',
        'Dentro dele, acrescente <track kind="captions" src="legendas-pt.vtt" srclang="pt-BR" label="Português">.',
        'Escreva um texto para navegadores sem vídeo e feche com </video>.',
      ], SOLUCAO_VIDEO),
      saibaMais: [
        'As legendas ficam num arquivo de texto no formato WebVTT (.vtt), com o tempo de cada fala. O navegador mostra o botão de legendas e desenha o texto por cima do vídeo.',
        'Existem tipos diferentes de faixa de texto: as legendas de tradução, para quem não entende a língua, e as que também descrevem os sons, para quem não ouve. O srclang diz a língua da faixa.',
        'Nunca deixe um vídeo começar sozinho com som: isso assusta, atrapalha quem usa leitor de tela e gasta os dados do celular. Com os botões, quem decide é a pessoa.',
      ],
      estudo: 'multimidia',
    },
  ],
};
