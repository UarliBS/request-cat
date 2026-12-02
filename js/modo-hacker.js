// Modo hacker: os 6 mini desafios de segurança do rodapé ("Mini desafios",
// com o gato hacker em pixel art; a lista se chama "Gato hacker"). Aqui ficam o
// fluxo puro de um desafio (trava, restauração do progresso e a marca ✔), as
// telas do <dialog> (lista, apresentação, cronômetro com campo de resposta) e
// os segredos plantados DE PROPÓSITO: eles estão no código que o navegador
// baixa, e essa é justamente a falha que cada desafio ensina. O main.js
// orquestra o diálogo, a trilha de espião e a sirene. Veja a spec, seção 5.
import { el, novoId } from './dom.js';
import { preencherDialogo, cenaHacker, dialogoTimer } from './tela.js';
import { desenharGatoHacker } from './skins.js';
import { criarCronometro, IDS_MINI_DESAFIOS } from './hacker.js';
import { CHAVE, salvarProgresso, marcarHackeado, trilhaLiberada } from './progresso.js';
import { TRILHAS } from './trilhas/index.js';

export const TEXTOS_MODO_HACKER = {
  titulo: 'Gato hacker',
  devtools: 'Você vai precisar do DevTools (F12) de um computador.',
  soNeste: 'Tudo aqui acontece só neste site e no seu navegador.',
  bloqueado: 'Não dá para fazer este desafio com o armazenamento bloqueado.',
  jaLiberou: 'Você já liberou a Trilha 2 jogando. Este desafio é para quem ainda não liberou.',
  errado: 'Não é isso.',
  feito: '✔ hackeado',
};

/** Linhas do terminal do gato hacker: `inicio` (apresentação e cronômetro) e `fim` (vitória). */
export const TERMINAL_HACKER = {
  xp: {
    inicio: [['$ cat placar'], ['> xp: ???'], ['> alvo: localStorage']],
    fim: [['> xp: 9999'], ['PLACAR FALSO ✔', 'terminal__ok']],
  },
  trilha: {
    inicio: [['$ ls trilhas'], ['> tags: bloqueada'], ['> alvo: concluidos']],
    fim: [['> tags: liberada'], ['FILA FURADA ✔', 'terminal__ok']],
  },
  cadeado: {
    inicio: [['$ abrir cofre'], ['senha: ********'], ['> leia o JS…']],
    fim: [['> senha aceita'], ['COFRE ABERTO ✔', 'terminal__ok']],
  },
  chave: {
    inicio: [['$ grep API_KEY'], ['> procurando…'], ['> alvo: js/']],
    fim: [['> chave achada'], ['CHAVE ACHADA ✔', 'terminal__ok']],
  },
  base64: {
    inicio: [['$ cat segredo'], ['> cm9u…'], ['> atob?']],
    fim: [['> texto decodificado'], ['SEGREDO LIDO ✔', 'terminal__ok']],
  },
  escondido: {
    inicio: [['$ inspect dialog'], ['> display: none'], ['> procurar código…']],
    fim: [['> elemento achado'], ['CÓDIGO ACHADO ✔', 'terminal__ok']],
  },
};

// ---------- Segredos plantados de propósito (falhas do desafio) ----------

/**
 * Desafio "O cadeado de vidro". ERRADO DE PROPÓSITO: a senha está escrita
 * aqui, no código que qualquer pessoa lê pelo DevTools. Num projeto real,
 * quem confere a senha é o servidor, com hash.
 */
export function abrirCofre(senha) {
  if (senha === 'miau123') return true;
  return false;
}

// Desafio "A chave esquecida". Chave FALSA, de mentira: não abre nada nem
// serve para serviço nenhum. Existe só para mostrar que segredo no front-end
// fica à vista. Num projeto real, chaves ficam em variáveis de ambiente do servidor.
export const API_KEY = 'gato-falsa-0000';

// Desafio "O segredo embaralhado": só codificado em Base64 (atob desfaz).
export const SEGREDO_BASE64 = 'cm9ucm9uYXI=';

// ---------- Fluxo puro de um mini desafio ----------

/**
 * Só um desafio por vez: com o #dialogo (ou o "Saiba mais") aberto, ou com um
 * desafio minimizado na contagem flutuante, os Mini desafios não abrem.
 */
export function podeAbrirModoHacker({ dialogoAberto, infoAberto, minimizado = false }) {
  return !dialogoAberto && !infoAberto && !minimizado;
}

/**
 * Estado da tela de um cronômetro (reinício ou mini desafio), puro:
 * 'aberta' (o <dialog> modal), 'minimizada' (só a contagem flutuante) ou
 * 'fim'. Minimizar NÃO encerra: o cronômetro, a música e a trava seguem.
 * Vencer e perder levam ao 'fim' de qualquer jeito, e o main.js reabre o
 * diálogo com o resultado se ele estava minimizado. 'encerrar' (Desistir,
 * Esc, fechar, pagehide) também é o fim. Do fim não se volta.
 */
export function estadoTela(atual, evento) {
  if (atual === 'fim') return 'fim';
  if (['vencer', 'perder', 'encerrar'].includes(evento)) return 'fim';
  if (evento === 'minimizar') return 'minimizada';
  if (evento === 'restaurar') return 'aberta';
  return atual;
}

/** O storage dá para ler? Bloqueado (ou ausente), ler lança. */
export function storageAcessivel(storage) {
  try {
    storage.getItem(CHAVE);
    return true;
  } catch {
    return false;
  }
}

/**
 * Prepara um mini desafio. Pré-condição quebrada devolve `{ erro }` (o texto da
 * mensagem) e nada começa. Senão devolve `{ iniciar, conferir, encerrar, ativo }`.
 *
 * `obterProgresso()` devolve o progresso da memória AGORA: ele muda no meio
 * do desafio (o botão de som, as fases jogadas com a tela minimizada) e nunca
 * tem a trapaça, que só existe no storage. Sem ele, vale o `progresso` do
 * começo (só para quem não muda nada no meio).
 *
 * Desafios com `restaurar` (xp, trilha): `iniciar` trava o salvamento
 * (`pausarSalvamento(true)`); no fim, por qualquer caminho (vitória, derrota,
 * `encerrar`), solta a trava e grava de novo o progresso ATUAL da memória, o
 * que desfaz a trapaça sem perder o que mudou no meio. Na vitória (de todos os
 * desafios), a marca ✔ em `hackeados` é gravada sobre o progresso atual,
 * DEPOIS da restauração, e `aoVencer` recebe o progresso novo. Puro: storage,
 * relógio e intervalo são injetados (tests/modo-hacker.test.js).
 */
export function iniciarDesafioHacker({
  desafio, progresso, obterProgresso = () => progresso, storage, pausarSalvamento = () => {},
  agora, intervalo, parar, aoTique = () => {}, aoVencer = () => {}, aoPerder = () => {},
}) {
  if (!desafio || !IDS_MINI_DESAFIOS.includes(desafio.id)) {
    throw new Error(`Não é um mini desafio: ${desafio?.id}`);
  }
  if (desafio.restaurar && !storageAcessivel(storage)) return { erro: TEXTOS_MODO_HACKER.bloqueado };
  if (desafio.id === 'trilha' && trilhaLiberada(progresso, TRILHAS, 'tags')) return { erro: TEXTOS_MODO_HACKER.jaLiberou };

  let terminou = false;
  // Pode ser chamada mais de uma vez: só a primeira grava.
  function terminar(venceu) {
    if (terminou) return null;
    terminou = true;
    const atual = obterProgresso();
    if (desafio.restaurar) {
      pausarSalvamento(false);
      salvarProgresso(atual, storage); // desfaz a trapaça
    }
    if (!venceu) return atual;
    const depois = marcarHackeado(atual, desafio.id);
    salvarProgresso(depois, storage);
    return depois;
  }

  const cronometro = criarCronometro({
    tempo: desafio.tempo,
    venceu: desafio.venceu ? () => desafio.venceu(storage, obterProgresso()) : null,
    resposta: desafio.resposta ?? null,
    agora,
    intervalo,
    parar,
    aoTique,
    aoVencer: () => aoVencer(terminar(true)),
    aoPerder: () => {
      terminar(false);
      aoPerder();
    },
  });

  return {
    iniciar() {
      if (terminou || cronometro.ativo()) return;
      if (desafio.restaurar) pausarSalvamento(true);
      cronometro.iniciar();
    },
    /** Resposta certa vence e devolve true; errada devolve false e o tempo segue. */
    conferir(texto) {
      // O cofre do cadeado confere a senha no front-end (a falha do desafio).
      if (desafio.id === 'cadeado' && !abrirCofre(String(texto ?? '').trim())) return false;
      return cronometro.conferir(texto);
    },
    /** Desistir, Esc ou fechar: para o tempo e, nos de storage, restaura o progresso. */
    encerrar() {
      cronometro.cancelar();
      terminar(false);
    },
    ativo: cronometro.ativo,
  };
}

// ---------- Telas do <dialog> ----------

const ehMini = (d) => IDS_MINI_DESAFIOS.includes(d.id);

/**
 * A lista do Modo hacker: os avisos do DevTools e do "só neste site", um botão
 * por mini desafio (nome, falha e "✔ hackeado") e "Apagar o progresso" (o
 * fluxo do reinício). Ids desconhecidos em `hackeados` são ignorados.
 */
export function dialogoListaHacker(d, { desafios, hackeados, aoEscolher, aoApagar, aoFechar }) {
  const feitos = new Set((Array.isArray(hackeados) ? hackeados : []).filter((id) => IDS_MINI_DESAFIOS.includes(id)));
  const item = (desafio, aoClicar, classe = '') => el('li', {},
    el('button', { type: 'button', class: `lista-hacker__botao ${classe}`.trim(), onclick: aoClicar },
      el('span', { class: 'lista-hacker__nome' }, desafio.nome),
      el('span', { class: 'lista-hacker__falha' }, desafio.falha),
      feitos.has(desafio.id) && el('span', { class: 'lista-hacker__feito' }, TEXTOS_MODO_HACKER.feito)));
  const reinicio = desafios.find((x) => x.id === 'reinicio');
  const lista = el('ul', { class: 'lista-hacker', 'aria-label': 'Desafios' },
    desafios.filter(ehMini).map((x) => item(x, () => aoEscolher(x.id))),
    reinicio && item(reinicio, aoApagar, 'lista-hacker__botao--apagar'));
  const r = preencherDialogo(d, {
    classe: 'dialogo--lista',
    arte: el('p', { class: 'dialogo__icone', 'aria-hidden': 'true' }, desenharGatoHacker({ tamanho: 64 })),
    titulo: TEXTOS_MODO_HACKER.titulo,
    depois: [
      el('p', { class: 'dialogo__dica' }, TEXTOS_MODO_HACKER.devtools),
      el('p', { class: 'dialogo__texto' }, TEXTOS_MODO_HACKER.soNeste),
      lista,
    ],
    botoes: [{ texto: 'Fechar', aoClicar: aoFechar }],
  });
  // O foco começa no primeiro desafio, não no "Fechar".
  const primeiro = lista.querySelector('button');
  r.botoes[0].removeAttribute('autofocus');
  primeiro.setAttribute('autofocus', '');
  primeiro.focus();
  return r;
}

/** Apresentação: o gato hacker, o nome, a missão e "Aceitar desafio" ou "Voltar". */
export function dialogoApresentacaoHacker(d, skin, desafio, { aoAceitar, aoVoltar }) {
  return preencherDialogo(d, {
    classe: 'dialogo--hacker',
    arte: cenaHacker(skin, TERMINAL_HACKER[desafio.id].inicio),
    titulo: desafio.nome,
    depois: [el('p', { class: 'dialogo__texto' }, desafio.missao)],
    botoes: [
      { texto: 'Aceitar desafio', cor: 'ciano', aoClicar: aoAceitar },
      { texto: 'Voltar', aoClicar: aoVoltar },
    ],
  });
}

/** Mensagem de pré-condição (o desafio não começa), com "Voltar à lista" e "Fechar". */
export function dialogoAvisoHacker(d, texto, { aoVoltarLista, aoFechar }) {
  return preencherDialogo(d, {
    titulo: texto,
    botoes: [
      { texto: 'Voltar à lista', aoClicar: aoVoltarLista },
      { texto: 'Fechar', cor: 'ciano', aoClicar: aoFechar },
    ],
    foco: 1,
  });
}

// O que cada desafio põe na tela do cronômetro, além do campo de resposta.
const EXTRAS = {
  xp: () => [chaveDoProgresso()],
  trilha: () => [chaveDoProgresso()],
  base64: () => [el('p', { class: 'segredo' }, 'Texto em Base64: ', el('code', { class: 'segredo__codigo' }, SEGREDO_BASE64))],
  // Escondido só com CSS: some da tela, mas está no HTML (o inspetor mostra).
  escondido: () => [el('button', { type: 'button', class: 'segredo__admin', style: 'display: none', tabindex: '-1' }, 'Código do admin: PATA-77')],
};

function chaveDoProgresso() {
  return el('p', { class: 'segredo' }, 'Chave no localStorage: ', el('code', { class: 'segredo__codigo' }, CHAVE));
}

/**
 * O cronômetro de um mini desafio: a tela do timer do reinício com o terminal
 * e a missão do desafio, o segredo plantado e, nos de resposta, o campo
 * "Resposta" com "Conferir". `aoConferir(texto)` devolve true se acertou;
 * errar mostra "Não é isso." numa região role="status" e o tempo segue.
 * Com `aoMinimizar`, a tela ganha o botão "Minimizar" (veja estadoTela).
 */
export function dialogoDesafioHacker(d, skin, desafio, {
  aoDesistir, aoConferir, aoAlternarSom = null, somLigado = false, aoMinimizar = null,
}) {
  const extra = EXTRAS[desafio.id]?.() ?? [];
  let campo = null;
  if (desafio.tipo === 'resposta') {
    const id = novoId('resposta');
    campo = el('input', {
      id, class: 'campo resposta__campo', type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false',
    });
    const status = el('p', { class: 'resposta__status', role: 'status' });
    const form = el('form', {
      class: 'resposta',
      oninput: () => {
        campo.removeAttribute('aria-invalid');
        status.textContent = '';
      },
      onsubmit: (ev) => {
        ev.preventDefault();
        if (aoConferir(campo.value)) return;
        // Esvazia e escreve de novo: errar duas vezes seguidas também é anunciado.
        status.textContent = '';
        campo.setAttribute('aria-invalid', 'true');
        setTimeout(() => { if (status.isConnected) status.textContent = TEXTOS_MODO_HACKER.errado; }, 80);
        campo.select();
      },
    },
    el('label', { class: 'rotulo', for: id }, 'Resposta'),
    el('div', { class: 'resposta__linha' }, campo, el('button', { type: 'submit', class: 'botao botao--ciano' }, 'Conferir')),
    status);
    extra.push(form);
  }
  const tela = dialogoTimer(d, skin, desafio.tempo, {
    aoDesistir, linhas: TERMINAL_HACKER[desafio.id].inicio, dica: desafio.missao, extra, aoAlternarSom, somLigado, aoMinimizar,
  });
  if (campo) {
    // O autofocus vale também ao reabrir depois de minimizar (showModal):
    // o foco volta ao campo, que guarda o texto digitado.
    d.querySelector('[autofocus]')?.removeAttribute('autofocus');
    campo.setAttribute('autofocus', '');
    campo.focus();
  }
  return tela;
}
