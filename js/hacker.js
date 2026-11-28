// Desafio hacker do "Reiniciar progresso": o jogador tem 30 s para apagar o
// progresso pelo DevTools. Puro: storage, relógio e intervalo são injetados,
// então roda no Node (tests/hacker.test.js). Veja a ADR 0006.
import { CHAVE } from './progresso.js';

export const TEMPO_HACKER = 30;
const PASSO_MS = 500;

/**
 * true quando a chave do progresso sumiu, ou quando ela não tem progresso
 * nenhum (0 XP e nenhuma fase concluída), ou quando ler o storage lança
 * (o jogador bloqueou o storage). Nunca lança.
 */
export function foiHackeado(storage) {
  try {
    const bruto = storage.getItem(CHAVE);
    if (bruto == null) return true;
    const p = JSON.parse(bruto);
    if (p === null || typeof p !== 'object' || Array.isArray(p)) return true;
    const xp = typeof p.xp === 'number' ? p.xp : 0;
    const concluidos = p.concluidos && typeof p.concluidos === 'object' ? Object.values(p.concluidos) : [];
    return xp <= 0 && !concluidos.some((n) => n > 0);
  } catch {
    return true;
  }
}

// O navegador pode lançar só de acessar o localStorage (storage bloqueado).
function storagePadrao() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/**
 * Cronômetro do desafio. A cada 500 ms confere se houve vitória; chama
 * `aoTique(restante)` quando o número de segundos muda (30…0) e `aoPerder`
 * uma vez no 0. Vencer, perder ou cancelar param o intervalo e nada mais é
 * chamado depois.
 */
export function criarDesafioHacker({
  storage = storagePadrao(),
  agora = Date.now,
  intervalo = setInterval,
  parar = clearInterval,
  aoTique = () => {},
  aoVencer = () => {},
  aoPerder = () => {},
}) {
  let id = null;
  let rodando = false;
  let inicio = 0;
  let ultimo = null;

  function encerrar() {
    rodando = false;
    if (id !== null) parar(id);
    id = null;
  }

  function tique() {
    if (!rodando) return;
    if (foiHackeado(storage)) {
      encerrar();
      aoVencer();
      return;
    }
    const passados = Math.floor((agora() - inicio) / 1000);
    const restante = Math.max(0, TEMPO_HACKER - passados);
    if (restante !== ultimo) {
      ultimo = restante;
      aoTique(restante);
      if (!rodando) return; // aoTique pode ter cancelado
    }
    if (restante === 0) {
      encerrar();
      aoPerder();
    }
  }

  return {
    iniciar() {
      if (rodando) return;
      rodando = true;
      inicio = agora();
      ultimo = TEMPO_HACKER;
      id = intervalo(tique, PASSO_MS);
      aoTique(TEMPO_HACKER);
    },
    cancelar: encerrar,
    ativo: () => rodando,
  };
}
