// Desafios hacker: a lista (DESAFIOS_HACKER) e o motor de cronômetro. O do
// "Reiniciar progresso" dá 30 s para apagar o progresso pelo DevTools. Puro:
// storage, relógio e intervalo são injetados, então roda no Node
// (tests/hacker.test.js). Veja a ADR 0006.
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


// ---------- Os desafios do Modo hacker ----------

/**
 * Os ids dos mini desafios (os 6 do Modo hacker, sem o reinício). O aviso de
 * atenção do reinício olha esta lista; a Task 30 põe os 6 em DESAFIOS_HACKER.
 */
export const IDS_MINI_DESAFIOS = ['xp', 'trilha', 'cadeado', 'chave', 'base64', 'escondido'];

/** `hackeados` tem algum mini desafio conhecido? Ids desconhecidos e lixo não contam. */
export function temMiniDesafioFeito(hackeados) {
  return Array.isArray(hackeados) && hackeados.some((id) => IDS_MINI_DESAFIOS.includes(id));
}

/**
 * Lista dos desafios hacker. `tipo` diz como se vence: 'storage' (o motor
 * observa o localStorage) ou 'resposta' (o jogador digita a resposta).
 * `restaurar`: no fim, por qualquer caminho, o progresso da memória é gravado
 * de novo. O reinício não restaura: apagar é o objetivo dele.
 */
export const DESAFIOS_HACKER = [
  {
    id: 'reinicio',
    nome: 'Apagar o progresso',
    falha: 'O progresso fica só no localStorage do navegador.',
    missao: 'Apague o seu progresso pelo DevTools antes que a polícia chegue.',
    tempo: TEMPO_HACKER,
    tipo: 'storage',
    restaurar: false,
    licao: {
      explorou: 'O jogo guardava todo o progresso no localStorage, e qualquer pessoa apaga ou edita o localStorage pelo DevTools.',
      projetoReal: 'Progresso e pontuação ficam no servidor; o navegador guarda no máximo uma preferência ou um token de sessão.',
    },
  },
];

/**
 * Cronômetro genérico de um desafio. A cada 500 ms chama `venceu()` (se
 * houver: desafios de storage) e, se for verdadeira, vence. Chama
 * `aoTique(restante)` quando o número de segundos muda (tempo…0) e `aoPerder`
 * uma vez no 0. `conferir(texto)` serve aos desafios de resposta: compara o
 * texto aparado com `resposta` e, se acertar, vence. Vencer, perder ou
 * cancelar param o intervalo, e nada mais é chamado depois.
 */
export function criarCronometro({
  tempo = TEMPO_HACKER,
  venceu = null,
  resposta = null,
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

  function vencer() {
    encerrar();
    aoVencer();
  }

  // Uma detecção que lança (storage bloqueado no meio) não é vitória.
  function detectou() {
    try {
      return Boolean(venceu?.());
    } catch {
      return false;
    }
  }

  function tique() {
    if (!rodando) return;
    if (detectou()) {
      vencer();
      return;
    }
    const passados = Math.floor((agora() - inicio) / 1000);
    const restante = Math.max(0, tempo - passados);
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
      ultimo = tempo;
      id = intervalo(tique, PASSO_MS);
      aoTique(tempo);
    },
    cancelar: encerrar,
    ativo: () => rodando,
    /** Resposta certa (aparada) vence e devolve true; errada não para o tempo. */
    conferir(texto) {
      if (!rodando || typeof resposta !== 'string' || typeof texto !== 'string') return false;
      if (texto.trim() !== resposta) return false;
      vencer();
      return true;
    },
  };
}

/** O desafio do reinício: 30 s para apagar o progresso (casca sobre criarCronometro). */
export function criarDesafioHacker({ storage = storagePadrao(), ...resto }) {
  return criarCronometro({ ...resto, tempo: TEMPO_HACKER, venceu: () => foiHackeado(storage) });
}
