// Controle de volume: o painel que abre no botão de som (o 🔊 do topo e o do
// canto da contagem), com o silenciar/ativar e o controle deslizante. As
// regras (rótulo, ícone e o que cada mudança faz com o liga/desliga) são
// puras; quem aplica o resultado é aplicarSom(), em js/main.js.
import { el, novoId } from './dom.js';

/** Reativar com o volume em 0 volta a este nível (senão ativaria sem som). */
export const VOLUME_AO_RELIGAR = 0.5;

const porcentagem = (volume) => Math.round(volume * 100);
const semSom = (ligado, volume) => !ligado || porcentagem(volume) <= 0;

/** Nome acessível do botão de som: "Volume: sem som" ou "Volume: 60%". */
export function rotuloVolume(ligado, volume) {
  return semSom(ligado, volume) ? 'Volume: sem som' : `Volume: ${porcentagem(volume)}%`;
}

/** Ícone do botão de som: 🔇 sem som (ou 0), 🔈 até 33%, 🔉 até 66%, 🔊 acima. */
export function iconeVolume(ligado, volume) {
  if (semSom(ligado, volume)) return '🔇';
  const p = porcentagem(volume);
  if (p <= 33) return '🔈';
  if (p <= 66) return '🔉';
  return '🔊';
}

/**
 * O som depois de uma ação no painel, a partir do `atual` ({ ligado, volume }):
 * - `{ volume }`: o volume novo (limitado a 0–1; lixo mantém o atual). Em 0 o
 *   som desliga; acima de 0 ele liga (subir a partir de 0, ou mexer no
 *   controle com o som silenciado, reativa);
 * - `{ alternar: true }`: silencia sem perder o volume, ou reativa no mesmo
 *   nível (em VOLUME_AO_RELIGAR se ele estava em 0).
 * Ligado com volume 0 (progresso salvo assim) conta como sem som: um toque
 * só reativa.
 */
export function proximoSom(atual, acao) {
  if (acao.alternar) {
    if (atual.ligado && atual.volume > 0) return { ligado: false, volume: atual.volume };
    return { ligado: true, volume: atual.volume > 0 ? atual.volume : VOLUME_AO_RELIGAR };
  }
  if (typeof acao.volume !== 'number' || Number.isNaN(acao.volume)) return { ...atual };
  const v = Math.min(1, Math.max(0, acao.volume));
  return { ligado: v > 0, volume: v };
}

/** A media query dos aparelhos com mouse (passar o mouse abre o controle). */
export const CONSULTA_MOUSE = '(hover: hover) and (pointer: fine)';

/**
 * Como o botão de som funciona: 'mouse' (passar o mouse abre só o controle e
 * o clique silencia) ou 'toque' (o toque abre o painel com o Silenciar).
 */
export function modoDoVolume(temMouse) {
  return temMouse ? 'mouse' : 'toque';
}

/**
 * Limitador: `pode()` devolve true no máximo uma vez a cada `intervalo` ms
 * (o clique de confirmação não repete a cada passo das setas seguradas).
 */
export function criarLimitador(intervalo, agora = () => globalThis.performance?.now() ?? Date.now()) {
  let ultimo = -Infinity;
  return {
    pode() {
      const t = agora();
      if (t - ultimo < intervalo) return false;
      ultimo = t;
      return true;
    },
  };
}

/**
 * O que o clique no botão de som faz: 'alternar' (silenciar ou reativar) ou
 * 'painel' (abrir o painel completo, com o Silenciar). No modo mouse, o dedo
 * ou a caneta numa tela de toque (notebook, Chromebook) abrem o painel, senão
 * não haveria como chegar ao controle; o mouse e o teclado (pointerType vazio)
 * silenciam.
 */
export function acaoDoClique(modo, pointerType) {
  if (modo === 'mouse' && pointerType !== 'touch' && pointerType !== 'pen') return 'alternar';
  return 'painel';
}

/**
 * Se o Esc que fecha o painel é segurado (não chega a mais ninguém): com o
 * foco no painel ou no botão, com o painel aberto pelo teclado ou pelo toque,
 * ou dentro de um <dialog> aberto (na contagem, o Esc fecha só o painel).
 * Aberto só pelo mouse e com o foco em outro lugar (um campo de código), o
 * painel fecha e o Esc segue para quem tem o foco.
 */
export function segurarEsc({ focoDentro, abertoPor, emDialogo }) {
  return Boolean(focoDentro || emDialogo || abertoPor !== 'mouse');
}

const ESPERA_FECHAR = 300; // ms depois de o mouse sair do botão e do controle

/**
 * Painel de volume ancorado no `botao` de som (o nome do botão diz o estado,
 * "Volume: 60%" ou "Volume: sem som", e o ícone segue o nível). Dentro: o
 * "Volume" (range de 0 a 100 em passos de 5, com aria-valuetext e o número ao
 * lado) e o "Silenciar" (aria-pressed). O modo vem da CONSULTA_MOUSE e
 * acompanha as mudanças dela (um notebook com tela de toque, por exemplo):
 * - **mouse:** o botão é um liga/desliga (aria-pressed; o clique, o Enter e o
 *   Espaço silenciam). Passar o mouse sobre ele mostra só o controle (sem o
 *   Silenciar), que fica aberto com o mouse no botão ou no controle e fecha
 *   um pouco depois de sair dos dois (WCAG 1.4.13). O foco do teclado no
 *   botão também mostra o controle, e o Tab segue do botão para ele;
 * - **toque:** o botão abre e fecha o painel (aria-expanded), com o Silenciar.
 * Nos dois, o botão aponta para o painel com aria-controls; Esc fecha (o foco
 * fica no botão), assim como o clique fora e o foco saindo. Não prende o foco
 * nem o rouba ao passar o mouse. O Esc não passa adiante (dentro da contagem,
 * fecha só o painel, sem encerrar o desafio).
 * `aoMudarVolume(v)` recebe 0–1 a cada passo; `aoSoltar()` vem no fim do
 * movimento; `aoAlternar()` no Silenciar e no clique do modo mouse.
 * `atualizar(ligado, volume)` sincroniza tudo (o painel não muda o próprio
 * estado sozinho); `fechar({ devolverFoco: true })` devolve o foco ao botão;
 * `destruir()` fecha e solta os ouvintes quando o painel sai de uso.
 */
export function painelVolume({ ligado, volume, aoMudarVolume, aoAlternar, aoSoltar = null, botao = null }) {
  const idPainel = novoId('volume');
  const idNivel = novoId('volume-nivel');
  const nivel = el('input', {
    id: idNivel, class: 'volume__nivel', type: 'range', min: '0', max: '100', step: '5',
    oninput: () => aoMudarVolume(Number(nivel.value) / 100),
    onchange: () => aoSoltar?.(),
  });
  const valor = el('output', { class: 'volume__valor', for: idNivel, 'aria-hidden': 'true' });
  const iconeSilenciar = el('span', { 'aria-hidden': 'true' });
  const silenciar = el('button', { type: 'button', class: 'volume__silenciar', onclick: () => aoAlternar() },
    iconeSilenciar, ' Silenciar');
  const elemento = el('div', { id: idPainel, class: 'volume__painel', role: 'group', 'aria-label': 'Volume', hidden: true },
    el('div', { class: 'volume__linha' }, el('label', { class: 'volume__rotulo', for: idNivel }, 'Volume'), valor),
    nivel,
    silenciar);
  const consulta = globalThis.matchMedia?.(CONSULTA_MOUSE) ?? null;
  let modo = modoDoVolume(consulta?.matches ?? false);
  let aberto = false;
  let silenciado = true;
  let sobre = { botao: false, painel: false }; // o mouse em cima de cada um
  let dispensado = false; // fechado com Esc: o foco no botão não reabre
  let abertoPor = null; // 'mouse', 'teclado' ou 'toque'
  let completoAberto = false;
  let timer;

  function aplicarAria() {
    if (!botao) return;
    botao.setAttribute('aria-controls', idPainel);
    if (modo === 'mouse') {
      botao.removeAttribute('aria-expanded');
      botao.setAttribute('aria-pressed', String(!silenciado));
    } else {
      botao.removeAttribute('aria-pressed');
      botao.setAttribute('aria-expanded', String(aberto));
    }
  }

  function atualizar(novoLigado, novoVolume) {
    const p = porcentagem(novoVolume);
    nivel.value = String(p);
    nivel.setAttribute('aria-valuetext', `${p}%`);
    valor.textContent = `${p}%`;
    silenciado = semSom(novoLigado, novoVolume);
    silenciar.setAttribute('aria-pressed', String(silenciado));
    iconeSilenciar.textContent = silenciado ? '🔇' : '🔊';
    if (botao) {
      botao.replaceChildren(el('span', { 'aria-hidden': 'true' }, iconeVolume(novoLigado, novoVolume)));
      botao.setAttribute('aria-label', rotuloVolume(novoLigado, novoVolume));
      botao.title = rotuloVolume(novoLigado, novoVolume);
      botao.setAttribute('data-ligado', String(!silenciado));
      aplicarAria();
    }
  }

  // Clique fora (no documento todo, também dentro de um <dialog> modal).
  function cliqueFora(ev) {
    if (!elemento.isConnected) { fechar(); return; }
    if (elemento.contains(ev.target) || botao?.contains(ev.target)) return;
    fechar();
  }

  // Esc com o painel aberto, com o foco em qualquer lugar (aberto pelo mouse,
  // o foco pode estar fora): fecha sem mexer no ponteiro, e o foco que estava
  // no controle volta ao botão. Só segura a tecla quando ela é do painel
  // (segurarEsc); senão o Esc também chega ao campo que tem o foco.
  function teclar(ev) {
    if (ev.key !== 'Escape' || !aberto) return;
    const ativo = document.activeElement;
    const focoNoPainel = elemento.contains(ativo);
    if (segurarEsc({ focoDentro: focoNoPainel || ativo === botao, abertoPor, emDialogo: Boolean(elemento.closest('dialog[open]')) })) {
      ev.preventDefault();
      ev.stopPropagation();
    }
    dispensado = true;
    fechar();
    if (focoNoPainel && botao) botao.focus();
  }

  // `completo`: com o Silenciar (toque); senão só o controle (mouse e teclado).
  function abrir({ completo = modo === 'toque', focar = false, por = completo ? 'toque' : 'mouse' } = {}) {
    clearTimeout(timer);
    if (!aberto || por !== 'mouse') abertoPor = por; // passar o mouse não rebaixa um painel aberto pelo teclado
    completoAberto = completo;
    silenciar.hidden = !completo;
    elemento.classList.toggle('volume__painel--so-nivel', !completo);
    if (!aberto) {
      aberto = true;
      elemento.hidden = false;
      document.addEventListener('pointerdown', cliqueFora, true);
      document.addEventListener('keydown', teclar, true);
    }
    aplicarAria();
    if (focar) nivel.focus();
  }

  function fechar({ devolverFoco = false } = {}) {
    clearTimeout(timer);
    if (!elemento.isConnected && !botao?.isConnected) consulta?.removeEventListener?.('change', mudouModo);
    if (!aberto) return;
    aberto = false;
    abertoPor = null;
    elemento.hidden = true;
    document.removeEventListener('pointerdown', cliqueFora, true);
    document.removeEventListener('keydown', teclar, true);
    aplicarAria();
    if (devolverFoco && botao) botao.focus();
  }

  const focoVisivelDentro = () => {
    const ativo = document.activeElement;
    return Boolean(ativo && (elemento.contains(ativo) || ativo === botao) && ativo.matches(':focus-visible'));
  };

  // Mouse: entrar no botão ou no controle abre (ou segura) o controle; sair
  // dos dois fecha depois de ESPERA_FECHAR, a não ser que o teclado esteja nele.
  function entrar(onde, ev) {
    if (modo !== 'mouse' || ev.pointerType !== 'mouse') return;
    sobre = { ...sobre, [onde]: true };
    if (onde === 'botao') dispensado = false;
    if (onde === 'botao' || aberto) abrir({ completo: false });
  }
  function sair(onde, ev) {
    if (ev.pointerType !== 'mouse') return;
    sobre = { ...sobre, [onde]: false };
    // O mouse saiu dos dois e o foco não está neles: um Esc dado antes não
    // vale mais (o próximo foco pelo teclado mostra o controle de novo).
    const ativo = document.activeElement;
    if (!sobre.botao && !sobre.painel && ativo !== botao && !elemento.contains(ativo)) dispensado = false;
    if (!aberto || modo !== 'mouse') return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (sobre.botao || sobre.painel || focoVisivelDentro()) return;
      // O foco que estava no controle (arrastado com o mouse) volta ao botão,
      // em vez de cair no <body>; sem reabrir o controle por causa desse foco.
      const focoNoPainel = elemento.contains(document.activeElement);
      if (focoNoPainel) dispensado = true;
      fechar({ devolverFoco: focoNoPainel });
    }, ESPERA_FECHAR);
  }

  // O foco foi para fora do painel e do botão (Tab, clique em outro controle).
  // Sem destino (clique em área sem foco), quem fecha é o clique fora.
  function focoSaiu(ev) {
    const destino = ev.relatedTarget;
    if (!destino || elemento.contains(destino) || botao?.contains(destino)) return;
    dispensado = false;
    if (!sobre.botao && !sobre.painel) fechar();
  }

  elemento.addEventListener('focusout', focoSaiu);
  elemento.addEventListener('pointerenter', (ev) => entrar('painel', ev));
  elemento.addEventListener('pointerleave', (ev) => sair('painel', ev));
  if (botao) {
    botao.addEventListener('click', (ev) => {
      if (acaoDoClique(modo, ev.pointerType ?? '') === 'alternar') {
        aoAlternar();
        return;
      }
      if (aberto && completoAberto) fechar();
      else abrir({ completo: true, focar: true, por: 'toque' });
    });
    // O foco do teclado (Tab) mostra o controle no modo mouse, sem mover o foco.
    botao.addEventListener('focus', () => {
      if (modo === 'mouse' && !dispensado && botao.matches(':focus-visible')) abrir({ completo: false, por: 'teclado' });
    });
    botao.addEventListener('focusout', focoSaiu);
    botao.addEventListener('pointerenter', (ev) => entrar('botao', ev));
    botao.addEventListener('pointerleave', (ev) => sair('botao', ev));
  }
  // Mudou o aparelho (mouse ligado ou desligado): fecha e troca o modo.
  function mudouModo() {
    if (!elemento.isConnected && !botao?.isConnected) {
      destruir();
      return;
    }
    fechar();
    modo = modoDoVolume(consulta.matches);
    aplicarAria();
  }
  // O painel sai de uso (a contagem acabou): fecha e para de ouvir a media
  // query, para não segurar os nós que já saíram da página.
  function destruir() {
    consulta?.removeEventListener?.('change', mudouModo);
    if (aberto) fechar();
  }
  consulta?.addEventListener?.('change', mudouModo);
  atualizar(ligado, volume);
  return { elemento, atualizar, abrir, fechar, destruir, aberto: () => aberto, modo: () => modo };
}
