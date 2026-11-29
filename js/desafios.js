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
//   dicas          exatamente 3 dicas, da mais vaga à mais concreta, que explicam o conceito sem dar URL nem método (o passo a passo é quem resolve)
//   passoAPasso    lista de passos que resolvem o desafio
//   altGato        texto alternativo da imagem do gato
// TEORIA são cartões de leitura, sem verificação: id, codigo, titulo, cenario, url e altGato.

export const DESAFIOS = [
  {
    id: '200', codigo: 200, nivel: 1,
    titulo: 'Tudo certo!',
    objetivo: 'Envie o pedido GET que já está pronto para a rota /get do httpbin.org e receba o 200 OK.',
    cenario: 'O gato pediu uma página ao servidor e ele respondeu: "Aqui está, tudo certo!". É o código que todo mundo quer ver.',
    inicial: { metodo: 'GET', url: 'https://httpbin.org/get' },
    verificar: { status: 200, metodos: ['GET'], url: /^https:\/\/httpbin\.org\/get\/?(\?.*)?$/ },
    dicas: [
      'O 200 é a resposta de quando tudo deu certo: o servidor entendeu o pedido e entregou o que você queria.',
      'Este é o aquecimento. O formulário já vem com um pedido que funciona, então nada precisa ser mudado.',
      'Dessa vez o difícil é não mexer em nada: confira que o pedido está completo e envie do jeito que está.',
    ],
    passoAPasso: [
      'Confira se o método está em GET.',
      'Confira se a URL é https://httpbin.org/get.',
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
      'O 404 aparece quando o endereço pedido não existe no servidor.',
      'Os posts ficam numa lista numerada. O que acontece se você pedir um número fora dela?',
      'Existem só 100 posts.',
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
      'O 201 significa que algo novo foi criado no servidor. Ler e criar são ações diferentes, e cada uma tem seu próprio método.',
      'O formulário já vem com o método de criar e com os dados do post. Falta só dizer ao servidor onde guardar o novo item.',
      'Os itens ficam em coleções com o nome do que guardam, no plural. Complete o endereço com o nome da coleção do que você está criando.',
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
      'O 405 aparece quando o endereço existe, mas ele não aceita o jeito que você pediu.',
      'Cada rota aceita só alguns métodos. Leia o cenário: qual método essa rota atende?',
      'O endereço está certo e deve ficar como está. Troque o método por um que não seja o GET e envie.',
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
      'O 401 aparece quando o servidor não sabe quem você é: faltou mostrar uma identificação.',
      'Algumas rotas só abrem para quem manda um token de acesso no cabeçalho Authorization. Procure uma rota que exija isso.',
      'Abra o endereço base deste servidor de testes numa aba do navegador: a documentação dele tem uma seção de autenticação. Escolha a rota que exige token e envie sem o cabeçalho Authorization.',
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
    objetivo: 'Faça o servidor responder com um redirecionamento e veja ele mandar você para outro lugar.',
    cenario: 'O gato foi a um endereço que mudou de lugar, e o servidor respondeu 302: "Está ali, siga para lá". O fetch do navegador segue o redirecionamento sozinho, então você vê o 200 do destino. O site confere que houve o redirecionamento.',
    inicial: { metodo: 'GET', url: 'https://httpbin.org/' },
    verificar: { status: 200, metodos: ['GET'], url: /^https:\/\/httpbin\.org\/(redirect-to\?.+|redirect\/\d+)$/, redirecionado: true },
    dicas: [
      'Um redirecionamento é o servidor dizendo: o que você procura mudou de lugar, siga para outro endereço.',
      'Este servidor de testes tem rotas feitas só para redirecionar. Abra o endereço base dele numa aba do navegador e procure a seção de redirecionamentos.',
      'Uma dessas rotas precisa saber para onde mandar você: ela recebe o destino no próprio endereço, depois de um ponto de interrogação.',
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
    cenario: 'Nasceu de uma piada de 1º de abril, em 1998: um bule de chá se recusando a fazer café. Hoje aparece como ovo de Páscoa em sites e APIs.',
    url: 'https://httpbin.org/status/418',
    altGato: 'Gato ao lado de um bule de chá',
  },
  {
    id: '500', codigo: 500,
    titulo: 'Erro interno do servidor',
    cenario: 'O problema é do servidor, não do seu pedido. Aparece quando o código do site quebra, por exemplo um bug ou um banco de dados fora do ar.',
    url: 'https://httpbin.org/status/500',
    altGato: 'Gato assustado perto de cabos soltos',
  },
  {
    id: '503', codigo: 503,
    titulo: 'Serviço indisponível',
    cenario: 'O servidor está de pé, mas sobrecarregado ou em manutenção. É comum em vendas de ingressos e promoções com milhares de pessoas ao mesmo tempo.',
    url: 'https://httpbin.org/status/503',
    altGato: 'Gato cansado numa fila enorme',
  },
];
