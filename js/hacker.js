// Desafios hacker: a lista (DESAFIOS_HACKER) e o motor de cronômetro. O do
// "Reiniciar progresso" dá 30 s para apagar o progresso pelo DevTools. Puro:
// storage, relógio e intervalo são injetados, então roda no Node
// (tests/hacker.test.js). Veja a ADR 0006.
import { CHAVE, carregarProgresso, trilhaLiberada } from './progresso.js';
import { TRILHAS } from './trilhas/index.js';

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
 * atenção do reinício e a marca ✔ olham esta lista.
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
  // Os 6 mini desafios. Os de storage leem o progresso já normalizado
  // (carregarProgresso), nunca o JSON cru; um storage que lança dá o padrão
  // (0 XP, nada concluído), então não vence.
  {
    id: 'xp',
    nome: 'Pontuação falsa',
    falha: 'O XP fica no localStorage, e o jogo acredita no que lê.',
    missao: 'Edite o progresso no localStorage até ter 9999 XP ou mais. No fim, o seu progresso de verdade volta.',
    tempo: 60,
    tipo: 'storage',
    restaurar: true,
    venceu: (storage) => carregarProgresso(storage).xp >= 9999,
    licao: {
      explorou: 'O jogo lia o XP do localStorage, e qualquer pessoa edita o localStorage pelo DevTools.',
      projetoReal: 'Pontuação e progresso ficam no servidor. O navegador só envia a jogada, e o servidor confere cada acerto antes de dar os pontos.',
      estudo: 'cliente-servidor',
    },
  },
  {
    id: 'trilha',
    nome: 'Furando a fila',
    falha: 'A Trilha 2 abre por um progresso que o próprio jogador edita.',
    missao: 'Libere a Trilha 2 (Oficina de Tags) sem terminar a Rota dos Pedidos, editando o progresso no localStorage, onde as fases são os códigos do mapa, como "200". No fim, tudo volta ao que era.',
    tempo: 90,
    tipo: 'storage',
    restaurar: true,
    venceu: (storage) => trilhaLiberada(carregarProgresso(storage), TRILHAS, 'tags'),
    licao: {
      explorou: 'O site decidia quem entra na Trilha 2 olhando um progresso guardado no navegador, que o jogador pode mudar.',
      projetoReal: 'Autorização (quem pode acessar o quê) é decidida no servidor, a cada pedido. Esconder ou desativar um botão só ajuda a interface: quem não tem permissão recebe do servidor um erro, como 403 Forbidden.',
      estudo: 'http',
    },
  },
  {
    id: 'cadeado',
    nome: 'O cadeado de vidro',
    falha: 'A senha do cofre é conferida pelo JavaScript da própria página.',
    missao: 'Descubra a senha do cofre lendo o JavaScript da página e digite no campo.',
    tempo: 45,
    tipo: 'resposta',
    restaurar: false,
    resposta: 'miau123',
    licao: {
      explorou: 'A senha estava escrita no código que o navegador baixa, e o DevTools mostra esse código para qualquer pessoa.',
      projetoReal: 'Quem confere a senha é o servidor. Ele guarda só um hash da senha (com bcrypt ou Argon2, por exemplo), nunca a senha em texto, e o navegador apenas envia o que foi digitado, por HTTPS.',
      estudo: 'cliente-servidor',
    },
  },
  {
    id: 'chave',
    nome: 'A chave esquecida',
    falha: 'Uma chave de API foi deixada no código do front-end.',
    missao: 'Ache a constante API_KEY no JavaScript da página e digite o valor dela. A chave é falsa e não serve para nada fora daqui.',
    tempo: 45,
    tipo: 'resposta',
    restaurar: false,
    resposta: 'gato-falsa-0000',
    licao: {
      explorou: 'Todo o JavaScript da página chega ao navegador, então uma chave escrita nele fica à vista de qualquer pessoa.',
      projetoReal: 'Segredos, como chaves de API e senhas, nunca vão para o front-end: ficam em variáveis de ambiente do servidor. O navegador chama o seu servidor, que usa a chave e devolve só o resultado. Existem chaves públicas feitas para o navegador, mas o provedor as restringe (por domínio, por exemplo).',
      estudo: 'cliente-servidor',
    },
  },
  {
    id: 'base64',
    nome: 'O segredo embaralhado',
    falha: 'O segredo está só codificado em Base64, não criptografado.',
    missao: 'Decodifique o texto em Base64 mostrado na tela (no console, use atob) e digite a palavra.',
    tempo: 45,
    tipo: 'resposta',
    restaurar: false,
    resposta: 'ronronar',
    licao: {
      explorou: 'Base64 é só uma codificação: qualquer pessoa desfaz com atob, sem chave nenhuma.',
      projetoReal: 'Codificar não é criptografar. Dado sensível viaja por HTTPS e é protegido no servidor com criptografia de verdade (como AES), com a chave guardada só lá; senhas nem se criptografam, guardam-se como hash.',
      estudo: 'https',
    },
  },
  {
    id: 'escondido',
    nome: 'O botão invisível',
    falha: 'Um código foi escondido só com CSS (display: none).',
    missao: 'Ache no inspetor do DevTools o elemento escondido neste diálogo e digite o código que está nele.',
    tempo: 45,
    tipo: 'resposta',
    restaurar: false,
    resposta: 'PATA-77',
    licao: {
      explorou: 'O elemento estava no HTML da página; o CSS só o tirava da tela, e o inspetor mostra tudo.',
      projetoReal: 'Esconder com CSS não protege nada. O que o usuário não pode ver nem deve chegar ao navegador: o servidor só envia os dados que aquela pessoa tem permissão de acessar.',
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

// ---------- A trilha do cronômetro ----------

/** As trilhas de espião (laços de js/sons.js) que um cronômetro pode tocar. */
export const TRILHAS_ESPIAO = ['espiao', 'perseguicao', 'infiltracao'];

/**
 * Sorteia a trilha do próximo cronômetro, sem repetir `ultima` (a última
 * tocada na sessão). Com uma só trilha, devolve ela mesma; sem trilhas, null.
 * Puro: o aleatório é injetado. Um aleatório fora de [0, 1) não quebra.
 */
export function sortearTrilha(ultima, aleatorio = Math.random, trilhas = TRILHAS_ESPIAO) {
  const outras = trilhas.filter((t) => t !== ultima);
  if (outras.length === 0) return trilhas[0] ?? null;
  const r = Number(aleatorio());
  const i = Number.isFinite(r) ? Math.floor(r * outras.length) : 0;
  return outras[Math.min(Math.max(i, 0), outras.length - 1)];
}
