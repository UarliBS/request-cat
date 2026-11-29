// Motor de trilhas: a lista das trilhas (na ordem das abas) e a busca de fases.
// Cada trilha é { id, nome, rotuloAba, exige?, niveis: { [n]: nome }, fases, boasVindas: { titulo, paragrafos } }.
// rotuloAba é o texto curto da aba ("Trilha 1"); exige é o id da trilha que precisa
// estar completa para esta abrir (sem exige, vale a anterior da lista).
// Os ids das fases são únicos entre todas as trilhas: o progresso guarda as
// estrelas de todas numa tabela só (concluidos).
import { PEDIDOS } from './pedidos.js';
import { TAGS } from './tags.js';

/** Tipos de fase que o motor conhece. O `pedido` é o da Rota dos Pedidos. */
export const TIPOS = ['pedido', 'escolha', 'codigo'];

/** As trilhas, na ordem das abas. A primeira é a padrão. */
export const TRILHAS = [PEDIDOS, TAGS];

/** A trilha com esse id ou, se ele não existir (progresso antigo ou lixo), a primeira. */
export function trilhaPorId(id) {
  return TRILHAS.find((t) => t.id === id) ?? TRILHAS[0];
}

/** A fase com esse id e a trilha dela, ou null se nenhuma trilha tiver a fase. */
export function acharFase(id) {
  for (const trilha of TRILHAS) {
    const fase = trilha.fases.find((f) => f.id === id);
    if (fase) return { trilha, fase };
  }
  return null;
}
