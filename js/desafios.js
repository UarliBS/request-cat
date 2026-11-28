// Dados dos desafios do Request Cat. Aqui só tem dados, nenhuma lógica.
// Para criar um desafio novo, copie um bloco de DESAFIOS e troque os campos:
//   id, codigo     código HTTP em texto e em número (ex.: '404' e 404)
//   nivel          1 (básico) ou 2 (na prática)
//   titulo         nome curto do desafio
//   objetivo       o que o aluno precisa conseguir
//   cenario        historinha que explica o código
//   inicial        formulário já preenchido: metodo, url, cabecalhos e corpo (os dois últimos são opcionais)
//   verificar      regra de acerto:
//     status         código que a resposta precisa ter
//     metodos        métodos aceitos
//     url            regex que a URL precisa casar (impede o atalho /status/{código})
//     redirecionado  (opcional) true se a resposta precisa ter vindo de um redirecionamento
//   dicas          exatamente 3 dicas, da mais vaga à mais clara
//   passoAPasso    lista de passos que resolvem o desafio
//   altGato        texto alternativo da imagem do gato
// TEORIA são cartões de leitura, sem verificação: id, codigo, titulo, cenario, url e altGato.

export const DESAFIOS = [
  {
    id: '200', codigo: 200, nivel: 1,
    titulo: 'Tudo certo!',
    objetivo: 'Faça uma requisição GET que dá certo e receba o 200 OK.',
    cenario: 'O gato pediu uma página ao servidor e ele respondeu: "Aqui está, tudo certo!". É o código que todo mundo quer ver.',
    inicial: { metodo: 'GET', url: 'https://httpbin.org/' },
    verificar: { status: 200, metodos: ['GET'], url: /^https:\/\/httpbin\.org\/get\/?(\?.*)?$/ },
    dicas: [
      'O httpbin.org tem várias rotas. Que tal uma que devolve os dados do seu próprio pedido?',
      'Acrescente /get no final da URL.',
      'Método GET e URL https://httpbin.org/get. Depois é só enviar.',
    ],
    passoAPasso: [
      'Deixe o método em GET.',
      'Na URL, acrescente /get no final: https://httpbin.org/get.',
      'Clique em enviar e veja o 200 chegar.',
    ],
    altGato: 'Gato sorridente com o polegar para cima',
  },
  {
    id: '404', codigo: 404, nivel: 1,
    titulo: 'Cadê o post?',
    objetivo: 'Peça um post que não existe e receba o 404 Not Found.',
    cenario: 'O gato foi buscar um post na biblioteca, mas a prateleira está vazia. O servidor entende o pedido, só não acha nada naquele endereço.',
    inicial: { metodo: 'GET', url: 'https://jsonplaceholder.typicode.com/' },
    verificar: { status: 404, metodos: ['GET'], url: /^https:\/\/jsonplaceholder\.typicode\.com\/posts\/\d+\/?$/ },
    dicas: [
      'Os posts ficam em /posts e cada um tem um número.',
      'Existem só 100 posts. Peça um número que não existe.',
      'Tente GET em https://jsonplaceholder.typicode.com/posts/99999.',
    ],
    passoAPasso: [
      'Deixe o método em GET.',
      'Use a URL https://jsonplaceholder.typicode.com/posts/99999.',
      'Envie e veja o servidor dizer que não achou.',
    ],
    altGato: 'Gato espiando dentro de uma caixa vazia',
  },
  {
    id: '201', codigo: 201, nivel: 1,
    titulo: 'Criando um post',
    objetivo: 'Crie um post novo com POST e receba o 201 Created.',
    cenario: 'O gato quer publicar um recado no mural. Quando o servidor cria o recado, ele avisa: "Criado!". É o 201.',
    inicial: {
      metodo: 'POST',
      url: 'https://jsonplaceholder.typicode.com/',
      cabecalhos: 'Content-Type: application/json',
      corpo: '{\n  "title": "Miau!",\n  "body": "Meu primeiro post",\n  "userId": 1\n}',
    },
    verificar: { status: 201, metodos: ['POST'], url: /^https:\/\/jsonplaceholder\.typicode\.com\/posts\/?$/ },
    dicas: [
      'Para criar algo novo, usamos um método diferente do GET.',
      'O método é POST e a rota é /posts.',
      'POST em https://jsonplaceholder.typicode.com/posts, com o corpo JSON já preenchido.',
    ],
    passoAPasso: [
      'Confira se o método está em POST.',
      'Use a URL https://jsonplaceholder.typicode.com/posts.',
      'Mantenha o cabeçalho Content-Type e o corpo JSON, e envie.',
    ],
    altGato: 'Gato colando um bilhete no mural',
  },
  {
    id: '405', codigo: 405, nivel: 2,
    titulo: 'Método errado',
    objetivo: 'Use um método que a rota não aceita e receba o 405 Method Not Allowed.',
    cenario: 'O gato bateu na porta certa, mas do jeito errado. A rota /get só atende GET, e o servidor responde: "Esse método aqui não rola".',
    inicial: { metodo: 'GET', url: 'https://httpbin.org/get' },
    verificar: { status: 405, metodos: ['POST', 'PUT', 'PATCH', 'DELETE'], url: /^https:\/\/httpbin\.org\/get\/?$/ },
    dicas: [
      'A URL já está certa. O que está errado é outra coisa.',
      'A rota /get só aceita GET. Troque o método.',
      'Mude o método para POST (ou PUT, PATCH, DELETE) e envie para https://httpbin.org/get.',
    ],
    passoAPasso: [
      'Mantenha a URL https://httpbin.org/get.',
      'Troque o método de GET para POST.',
      'Envie e leia a recusa do servidor.',
    ],
    altGato: 'Gato torcendo o nariz diante de uma porta fechada',
  },
  {
    id: '401', codigo: 401, nivel: 2,
    titulo: 'Sem crachá',
    objetivo: 'Acesse uma rota protegida sem token e receba o 401 Unauthorized.',
    cenario: 'O gato tentou entrar numa área restrita sem mostrar o crachá. O servidor não sabe quem ele é e barra a entrada.',
    inicial: { metodo: 'GET', url: 'https://httpbin.org/' },
    verificar: { status: 401, metodos: ['GET'], url: /^https:\/\/httpbin\.org\/bearer\/?$/ },
    dicas: [
      'Procure uma rota que exige um token de acesso.',
      'A rota se chama /bearer. Envie sem o cabeçalho Authorization.',
      'GET em https://httpbin.org/bearer, sem nenhum cabeçalho de autorização.',
    ],
    passoAPasso: [
      'Deixe o método em GET.',
      'Use a URL https://httpbin.org/bearer.',
      'Não coloque cabeçalho Authorization e envie.',
    ],
    altGato: 'Gato de óculos escuros barrado por um segurança',
  },
  {
    id: '302', codigo: 302, nivel: 2,
    titulo: 'Para onde ele foi?',
    objetivo: 'Provoque um redirecionamento e veja o servidor mandar você para outro lugar.',
    cenario: 'O gato foi a um endereço que mudou de lugar, e o servidor respondeu 302: "Está ali, siga para lá". O fetch do navegador segue o redirecionamento sozinho, então você vê o 200 do destino. O site confere que houve o redirecionamento.',
    inicial: { metodo: 'GET', url: 'https://httpbin.org/' },
    verificar: { status: 200, metodos: ['GET'], url: /^https:\/\/httpbin\.org\/(redirect-to\?.+|redirect\/\d+)$/, redirecionado: true },
    dicas: [
      'O httpbin tem rotas que mandam você para outro endereço.',
      'Procure por redirect-to e diga para onde ir com ?url=.',
      'GET em https://httpbin.org/redirect-to?url=/get.',
    ],
    passoAPasso: [
      'Deixe o método em GET.',
      'Use a URL https://httpbin.org/redirect-to?url=/get.',
      'Envie. O navegador segue o redirecionamento e o site avisa que ele aconteceu.',
    ],
    altGato: 'Gato seguindo uma seta de placa de trânsito',
  },
];

export const TEORIA = [
  {
    id: '418', codigo: 418,
    titulo: 'Sou um bule de chá',
    cenario: 'Nasceu de uma piada de 1º de abril, em 1998: um bule de chá se recusando a fazer café. Hoje aparece como ovo de Páscoa em sites e APIs. Não dá para provocar de verdade aqui, mas dá para ver acontecer.',
    url: 'https://httpbin.org/status/418',
    altGato: 'Gato ao lado de um bule de chá',
  },
  {
    id: '500', codigo: 500,
    titulo: 'Erro interno do servidor',
    cenario: 'O problema é do servidor, não do seu pedido. Aparece quando o código do site quebra, por exemplo um bug ou um banco de dados fora do ar. Não dá para provocar de verdade aqui, mas dá para ver acontecer.',
    url: 'https://httpbin.org/status/500',
    altGato: 'Gato assustado perto de cabos soltos',
  },
  {
    id: '503', codigo: 503,
    titulo: 'Serviço indisponível',
    cenario: 'O servidor está de pé, mas sobrecarregado ou em manutenção. É comum em vendas de ingressos e promoções com milhares de pessoas ao mesmo tempo. Não dá para provocar de verdade aqui, mas dá para ver acontecer.',
    url: 'https://httpbin.org/status/503',
    altGato: 'Gato cansado numa fila enorme',
  },
];
