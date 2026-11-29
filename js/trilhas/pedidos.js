// Rota dos Pedidos: a trilha dos códigos de status HTTP, com requisições de verdade.
// Os dados das fases continuam em js/desafios.js (DESAFIOS); aqui ficam o nome
// da trilha, os nomes dos níveis e o texto de boas-vindas.
import { DESAFIOS } from '../desafios.js';

export const PEDIDOS = {
  id: 'pedidos',
  nome: 'Rota dos Pedidos',
  rotuloAba: 'Trilha 1',
  niveis: { 1: 'Nível 1 · O básico', 2: 'Nível 2 · Na prática', 3: 'Nível 3 · Cabeçalhos' },
  fases: DESAFIOS,
  boasVindas: {
    titulo: 'Faça o servidor responder!',
    paragrafos: [
      'Cada fase da trilha é um código de status HTTP. Monte uma requisição de verdade e faça o servidor responder o código pedido.',
      'Acertar sem ajuda vale 3 estrelas. Se precisar, abra as dicas 💡 (2 estrelas) ou o passo a passo (1 estrela). Escolha uma fase para começar.',
    ],
  },
};
