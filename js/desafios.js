// Dados dos desafios do Request Cat. Aqui só tem dados, nenhuma lógica.
// Para criar um desafio novo, copie um bloco de DESAFIOS e troque os campos:
//   id, codigo     código HTTP em texto e em número (ex.: '404' e 404)
//   tipo           sempre 'pedido' (o tipo de fase da Rota dos Pedidos; veja js/trilhas/index.js)
//   nivel          1 (básico), 2 (na prática) ou 3 (cabeçalhos)
//   titulo         nome curto do desafio
//   objetivo       o que o aluno precisa conseguir
//   cenario        historinha que explica o código
//   inicial        formulário já preenchido: metodo (''= em branco, o aluno escolhe), url, cabecalhos e corpo (os dois últimos são opcionais)
//   verificar      regra de acerto:
//     status         código que a resposta precisa ter
//     metodos        métodos aceitos
//     url            regex que a URL precisa casar (impede o atalho /status/{código})
//     redirecionado  (opcional) true se a resposta precisa ter vindo de um redirecionamento
//   dicas          exatamente 3 dicas, da mais vaga à mais concreta, que explicam o conceito sem dar URL nem método (o passo a passo é quem resolve)
//   passoAPasso    lista de passos que resolvem o desafio
//   altGato        texto alternativo da imagem do gato
//   saibaMais      2 ou 3 parágrafos curtos para iniciantes (o que significa, onde aparece, um exemplo) sem entregar a resposta
//   estudo         id da seção de estudos.html que o "Saiba mais" indica (uma de SECOES_ESTUDO)
// TEORIA são cartões de leitura, sem verificação: id, codigo, titulo, cenario, url e altGato.

export const DESAFIOS = [
  {
    id: '200', codigo: 200, nivel: 1, tipo: 'pedido',
    titulo: 'Tudo certo!',
    objetivo: 'Envie o pedido GET que já está pronto para a rota /get do httpbin.org e receba o código de status 200 OK.',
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
    saibaMais: [
      'O 200 OK é o jeito do servidor dizer "recebi seu pedido, entendi e aqui está a resposta". É o código mais comum da internet: a família 2xx quer dizer sucesso.',
      'Toda vez que você abre uma página, carrega uma imagem ou o app do celular busca suas mensagens, o servidor costuma responder 200. Você quase nunca vê esse número, mas ele está lá o tempo todo.',
      'Exemplo: ao pedir a lista de produtos de uma loja virtual, o servidor devolve os produtos junto com um 200. Se algo desse errado, o número seria outro.',
    ],
    estudo: 'http',
  },
  {
    id: '404', codigo: 404, nivel: 1, tipo: 'pedido',
    titulo: 'Cadê o post?',
    objetivo: 'Peça um post que não existe e receba o código de status 404 Not Found.',
    cenario: 'O gato foi buscar um post na biblioteca, mas a prateleira está vazia. O servidor entende o pedido, só não acha nada naquele endereço.',
    inicial: { metodo: '', url: 'https://jsonplaceholder.typicode.com/' },
    verificar: { status: 404, metodos: ['GET'], url: /^https:\/\/jsonplaceholder\.typicode\.com\/posts\/\d+\/?$/ },
    dicas: [
      'O 404 aparece quando o endereço pedido não existe no servidor.',
      'Os posts ficam numa lista numerada. O que acontece se você pedir um número fora dela?',
      'Existem só 100 posts.',
    ],
    passoAPasso: [
      'Escolha o método GET.',
      'Use a URL https://jsonplaceholder.typicode.com/posts/99999.',
      'Envie e veja o servidor dizer que não achou.',
    ],
    altGato: 'Gato espiando dentro de uma caixa vazia',
    saibaMais: [
      'O 404 Not Found quer dizer "o servidor está funcionando, mas não achei nada nesse endereço". O problema não é o servidor estar fora do ar: é o item pedido que não existe.',
      'Você já viu esse código quando digitou um endereço errado, abriu um link antigo ou entrou numa página que foi apagada. Muitos sites têm até uma página de 404 divertida.',
      'Exemplo: pedir o perfil de um usuário que nunca se cadastrou. O servidor entende o pedido, procura e responde 404.',
    ],
    estudo: 'http',
  },
  {
    id: '201', codigo: 201, nivel: 1, tipo: 'pedido',
    titulo: 'Criando um post',
    objetivo: 'Crie um post novo com POST e receba o código de status 201 Created.',
    cenario: 'O gato quer publicar um recado no mural. Quando o servidor cria o recado, ele avisa: "Criado!". É o 201.',
    inicial: {
      metodo: '',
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
    saibaMais: [
      'O 201 Created significa "deu certo e eu criei uma coisa nova". Ele é parecido com o 200, mas conta algo a mais: algo passou a existir no servidor.',
      'Aparece quando você cria algo: cadastra uma conta, publica um comentário, envia uma foto ou registra um pedido numa loja. Em geral, o pedido usa o verbo que serve para enviar dados novos.',
      'Exemplo: ao enviar um recado novo para um mural, o servidor guarda o texto, dá um número para ele e responde 201.',
    ],
    estudo: 'verbos',
  },
  {
    id: '405', codigo: 405, nivel: 2, tipo: 'pedido',
    titulo: 'Método errado',
    objetivo: 'Use um método que a rota não aceita e receba o código de status 405 Method Not Allowed.',
    cenario: 'O gato bateu na porta certa, mas do jeito errado. A rota /get só atende GET, e o servidor responde: "Esse método aqui não rola".',
    inicial: { metodo: '', url: 'https://httpbin.org/get' },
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
    saibaMais: [
      'O 405 Method Not Allowed quer dizer "esse endereço existe, mas não aceita esse tipo de pedido". Cada endereço aceita só alguns verbos, como GET ou POST.',
      'Isso acontece quando alguém tenta, por exemplo, apagar algo que só pode ser lido, ou enviar dados para um endereço que só mostra informações. Muita gente vê o 405 ao testar uma API pela primeira vez.',
      'Exemplo: uma página de consulta de CEP que só aceita leitura. Se você tentar mandar dados para ela, o servidor responde 405 e avisa quais métodos valem.',
    ],
    estudo: 'verbos',
  },
  {
    id: '401', codigo: 401, nivel: 2, tipo: 'pedido',
    titulo: 'Sem crachá',
    objetivo: 'Acesse uma rota protegida sem token e receba o código de status 401 Unauthorized.',
    cenario: 'O gato tentou entrar numa área restrita sem mostrar o crachá. O servidor não sabe quem ele é e barra a entrada.',
    inicial: { metodo: '', url: 'https://httpbin.org/' },
    verificar: { status: 401, metodos: ['GET'], url: /^https:\/\/httpbin\.org\/bearer\/?$/ },
    dicas: [
      'O 401 aparece quando o servidor não sabe quem você é: faltou mostrar uma identificação.',
      'Algumas rotas só abrem para quem manda um token de acesso no cabeçalho Authorization. Procure uma rota que exija isso.',
      'Abra o endereço base deste servidor de testes numa aba do navegador: a documentação dele tem uma seção de autenticação. Escolha a rota que pede um token, não usuário e senha, e envie sem o cabeçalho Authorization.',
    ],
    passoAPasso: [
      'Escolha o método GET.',
      'Use a URL https://httpbin.org/bearer.',
      'Não coloque cabeçalho Authorization e envie.',
    ],
    altGato: 'Gato de óculos escuros barrado por um segurança',
    saibaMais: [
      'O 401 Unauthorized quer dizer "não sei quem é você". O pedido chegou sem identificação, ou com uma identificação que não vale, e o servidor se recusa a continuar.',
      'Aparece em áreas que exigem login, como o painel do banco, um app de mensagens ou uma API com chave de acesso. Depois de se identificar, o mesmo pedido costuma funcionar.',
      'Exemplo: abrir o seu histórico de compras sem estar logado. O servidor não pode mostrar dados de ninguém sem saber quem pede, então responde 401.',
    ],
    estudo: 'http',
  },
  {
    id: '302', codigo: 302, nivel: 2, tipo: 'pedido',
    titulo: 'Para onde ele foi?',
    objetivo: 'Faça o servidor responder com um redirecionamento e veja ele mandar você para outro lugar.',
    cenario: 'O gato foi a um endereço que mudou de lugar, e o servidor respondeu 302: "Está ali, siga para lá". O fetch do navegador segue o redirecionamento sozinho, então você vê o 200 do destino. O site confere que houve o redirecionamento.',
    inicial: { metodo: '', url: 'https://httpbin.org/' },
    verificar: { status: 200, metodos: ['GET'], url: /^https:\/\/httpbin\.org\/(redirect-to\?.+|redirect\/\d+)$/, redirecionado: true },
    dicas: [
      'Um redirecionamento é o servidor dizendo: o que você procura mudou de lugar, siga para outro endereço.',
      'Este servidor de testes tem rotas feitas só para redirecionar. Abra o endereço base dele numa aba do navegador e procure a seção de redirecionamentos.',
      'Uma dessas rotas precisa saber para onde mandar você: ela recebe o destino no próprio endereço, depois de um ponto de interrogação. O destino pode ser outra rota deste mesmo servidor.',
    ],
    passoAPasso: [
      'Escolha o método GET.',
      'Use a URL https://httpbin.org/redirect-to?url=/get.',
      'Envie. O navegador segue o redirecionamento e o site avisa que ele aconteceu.',
    ],
    altGato: 'Gato seguindo uma seta de placa de trânsito',
    saibaMais: [
      'O 302 Found é um aviso de desvio: "o que você quer está em outro endereço, vá para lá". O servidor diz o novo endereço e o navegador segue sozinho.',
      'É muito usado depois do login, quando o site leva você para a página inicial, ou quando um link curto leva ao endereço verdadeiro. O desvio costuma ser tão rápido que passa despercebido.',
      'Exemplo: ao entrar num site sem escolher idioma, ele pode mandar você para a versão em português. O 302 é o aviso que faz essa troca.',
    ],
    estudo: 'http',
  },
  {
    id: '206', codigo: 206, nivel: 3, tipo: 'pedido',
    titulo: 'Só um pedaço',
    objetivo: 'Peça só um pedaço da resposta e receba o código de status 206 Partial Content.',
    cenario: 'O gato não quer o rolo inteiro de fita, só os primeiros centímetros. Ele avisa no pedido qual pedaço quer, e o servidor entrega só aquele trecho.',
    inicial: { metodo: '', url: 'https://httpbin.org/' },
    verificar: { status: 206, metodos: ['GET'], url: /^https:\/\/httpbin\.org\/range\/\d+\/?$/ },
    dicas: [
      'O 206 quer dizer que o servidor entregou só uma parte do conteúdo, a parte que o pedido escolheu.',
      'Abra o endereço base deste servidor de testes numa aba do navegador. Na seção de dados dinâmicos, há uma rota que devolve um número de letras e aceita pedidos por partes.',
      'Quem escolhe o pedaço é um cabeçalho do pedido que diz o intervalo de bytes, do primeiro ao último. Escreva no campo de cabeçalhos um intervalo pequeno, que caiba no conteúdo.',
    ],
    passoAPasso: [
      'Escolha o método GET.',
      'Use a URL https://httpbin.org/range/10.',
      'No campo de cabeçalhos, escreva Range: bytes=0-3.',
      'Envie e veja chegar só o pedaço pedido.',
    ],
    altGato: 'Gato laranja espiando de dentro de uma sacola de compras, só a cabeça aparecendo',
    saibaMais: [
      'O 206 Partial Content quer dizer "aqui está só a parte que você pediu". Em vez de mandar o arquivo inteiro, o servidor manda o trecho escolhido no pedido.',
      'É assim que um vídeo começa a tocar no meio quando você pula para frente, e é assim que um download que caiu continua de onde parou, sem baixar tudo de novo.',
      'Exemplo: um filme de 2 GB. Ao arrastar a barra para a metade, o player pede só os bytes daquele ponto em diante, e o servidor responde 206.',
    ],
    estudo: 'http',
  },
  {
    id: '416', codigo: 416, nivel: 3, tipo: 'pedido',
    titulo: 'Pedaço que não existe',
    objetivo: 'Peça um pedaço que fica além do fim do conteúdo e receba o código de status 416 Range Not Satisfiable.',
    cenario: 'O gato pediu as páginas 50 a 60 de um caderno que só tem 10 páginas. O servidor não tem como entregar e avisa que esse pedaço não existe.',
    inicial: { metodo: '', url: 'https://httpbin.org/' },
    verificar: { status: 416, metodos: ['GET'], url: /^https:\/\/httpbin\.org\/range\/\d+\/?$/ },
    dicas: [
      'O 416 aparece quando o pedido escolhe um pedaço do conteúdo que não existe, porque começa depois do fim.',
      'Use a mesma rota de pedidos por partes da fase anterior. O número no fim do endereço diz quantas letras o conteúdo tem.',
      'Mande o cabeçalho do intervalo de bytes com um começo maior que o tamanho do conteúdo. Por exemplo, num conteúdo de 10 letras, peça a partir da posição 50.',
    ],
    passoAPasso: [
      'Escolha o método GET.',
      'Use a URL https://httpbin.org/range/10.',
      'No campo de cabeçalhos, escreva Range: bytes=50-60.',
      'Envie e veja o servidor recusar o pedaço.',
    ],
    altGato: 'Gato branco com a cabeça enfiada num copo, tentando alcançar o fundo',
    saibaMais: [
      'O 416 Range Not Satisfiable quer dizer "esse pedaço não existe". O pedido escolheu um trecho que fica fora do conteúdo, e o servidor não tem o que mandar.',
      'Acontece, por exemplo, quando um download tenta continuar de um ponto que não existe mais, porque o arquivo no servidor foi trocado por um menor.',
      'Exemplo: um arquivo de 1 000 bytes e um pedido que começa no byte 5 000. Não há nada ali, então a resposta é 416.',
    ],
    estudo: 'http',
  },
  {
    id: '304', codigo: 304, nivel: 3, tipo: 'pedido',
    titulo: 'Nada mudou',
    objetivo: 'Mostre ao servidor a versão que você já tem e receba o código de status 304 Not Modified.',
    cenario: 'O gato já tem o cardápio de ontem guardado. Ele pergunta ao restaurante: "Mudou alguma coisa desde esta versão?". Se não mudou, o servidor responde só "nada mudou", sem mandar o cardápio de novo.',
    inicial: { metodo: '', url: 'https://httpbin.org/' },
    verificar: { status: 304, metodos: ['GET'], url: /^https:\/\/httpbin\.org\/etag\/[^/?#]+\/?$/ },
    dicas: [
      'O 304 é o servidor dizendo que o conteúdo não mudou desde a versão que você já tem, então não precisa mandar de novo.',
      'Cada versão de um conteúdo pode ter uma etiqueta, um código que muda quando o conteúdo muda. Abra o endereço base deste servidor de testes numa aba do navegador e procure, na seção de inspeção da resposta, a rota em que você mesmo escolhe a etiqueta.',
      'Mande um cabeçalho condicional do tipo "só me entregue se a etiqueta for diferente desta", com a mesma etiqueta que você colocou no endereço.',
    ],
    passoAPasso: [
      'Escolha o método GET.',
      'Use a URL https://httpbin.org/etag/miau.',
      'No campo de cabeçalhos, escreva If-None-Match: "miau".',
      'Envie e veja o servidor dizer que nada mudou.',
    ],
    altGato: 'Quatro gatos brancos e laranja, iguaizinhos, sentados em fila do maior para o menor',
    saibaMais: [
      'O 304 Not Modified quer dizer "você já tem a versão mais nova, pode usar a sua". A resposta vem sem corpo, porque não há nada novo para mandar.',
      'O navegador usa isso o tempo todo: guarda imagens e arquivos de um site e, na próxima visita, pergunta se mudaram. Se não mudaram, a página carrega mais rápido e gasta menos internet.',
      'Exemplo: o logotipo de uma loja virtual. O navegador manda a etiqueta da cópia que tem, o servidor confere que é a mesma e responde 304.',
    ],
    estudo: 'http',
  },
  {
    id: '412', codigo: 412, nivel: 3, tipo: 'pedido',
    titulo: 'Condição falhou',
    objetivo: 'Faça um pedido com uma condição que não vale e receba o código de status 412 Precondition Failed.',
    cenario: 'O gato diz: "Só me entregue se a versão for a que eu conheço". Mas a versão do servidor é outra, então a condição falha e o servidor não atende.',
    inicial: { metodo: '', url: 'https://httpbin.org/' },
    verificar: { status: 412, metodos: ['GET'], url: /^https:\/\/httpbin\.org\/etag\/[^/?#]+\/?$/ },
    dicas: [
      'O 412 aparece quando o pedido traz uma condição e o servidor confere que ela não é verdadeira.',
      'Use a mesma rota de etiquetas da fase anterior. A etiqueta que fica no endereço é a versão que o servidor tem.',
      'Agora o cabeçalho condicional é do tipo "só me entregue se a etiqueta for igual a esta". Mande uma etiqueta diferente da que está no endereço.',
    ],
    passoAPasso: [
      'Escolha o método GET.',
      'Use a URL https://httpbin.org/etag/miau.',
      'No campo de cabeçalhos, escreva If-Match: "outra".',
      'Envie e veja a condição falhar.',
    ],
    altGato: 'Gato molhado e contrariado tomando banho na pia da cozinha',
    saibaMais: [
      'O 412 Precondition Failed quer dizer "você pôs uma condição no pedido e ela não vale". O servidor confere a condição antes de fazer qualquer coisa e, como falhou, para ali.',
      'É muito usado para que duas pessoas não apaguem o trabalho uma da outra: cada uma só salva se o documento ainda estiver na versão que ela abriu.',
      'Exemplo: você e um colega editam o mesmo texto. Ele salva primeiro. Quando você tenta salvar, sua condição "só se ainda for a versão antiga" falha, e a resposta é 412.',
    ],
    estudo: 'http',
  },
  {
    id: '406', codigo: 406, nivel: 3, tipo: 'pedido',
    titulo: 'Formato que não tem',
    objetivo: 'Peça uma imagem num formato que o servidor não tem e receba o código de status 406 Not Acceptable.',
    cenario: 'O gato pediu uma foto, mas avisou que só aceita receber texto. O servidor só tem a foto em formatos de imagem, então responde que não consegue atender.',
    inicial: { metodo: '', url: 'https://httpbin.org/' },
    verificar: { status: 406, metodos: ['GET'], url: /^https:\/\/httpbin\.org\/image\/?$/ },
    dicas: [
      'O 406 aparece quando o pedido diz quais formatos aceita receber e o servidor não tem nenhum deles.',
      'Abra o endereço base deste servidor de testes numa aba do navegador. Na seção de imagens, há uma rota que escolhe o formato da imagem conforme o que o pedido diz aceitar.',
      'Mande o cabeçalho que lista os formatos aceitos dizendo que você só aceita texto simples, e não imagem.',
    ],
    passoAPasso: [
      'Escolha o método GET.',
      'Use a URL https://httpbin.org/image.',
      'No campo de cabeçalhos, escreva Accept: text/plain.',
      'Envie e veja o servidor recusar o formato.',
    ],
    altGato: 'Gato molhado esticado para fora da banheira, recusando o banho',
    saibaMais: [
      'O 406 Not Acceptable quer dizer "não tenho isso no formato que você aceita". O pedido avisou quais formatos servem, e o servidor não tem nenhum deles.',
      'O navegador sempre avisa os formatos que entende, como página HTML e imagens, e quase sempre termina com "*/*", que quer dizer "qualquer um serve". A maioria dos servidores ignora e manda o que tem, mas alguns respeitam o aviso à risca.',
      'Exemplo: um app pede os dados de um produto só em XML, e a API só fala JSON. Em vez de mandar algo que o app não vai entender, ela responde 406.',
    ],
    estudo: 'http',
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
