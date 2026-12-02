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
 */
export function proximoSom(atual, acao) {
  if (acao.alternar) {
    if (atual.ligado) return { ligado: false, volume: atual.volume };
    return { ligado: true, volume: atual.volume > 0 ? atual.volume : VOLUME_AO_RELIGAR };
  }
  if (typeof acao.volume !== 'number' || Number.isNaN(acao.volume)) return { ...atual };
  const v = Math.min(1, Math.max(0, acao.volume));
  return { ligado: v > 0, volume: v };
}

/**
 * Painel de volume ancorado no `botao` que o abre e fecha (aria-expanded e
 * aria-controls; o nome do botão diz o estado, e o ícone segue o nível).
 * Dentro: o "Volume" (range de 0 a 100 em passos de 5, com aria-valuetext e o
 * número ao lado) e o "Silenciar" (aria-pressed). Fecha com Esc (o foco volta
 * ao botão), com um clique fora ou com o foco saindo do painel e do botão.
 * Não prende o foco: é um painel, não um diálogo. O Esc não passa adiante
 * (dentro da contagem, ele fecha só o painel, sem encerrar o desafio).
 * `aoMudarVolume(v)` recebe 0–1 a cada passo; `aoSoltar()` vem no fim do
 * movimento; `aoAlternar()` no Silenciar. `fechar({ devolverFoco: true })`
 * devolve o foco ao botão. `atualizar(ligado, volume)`
 * sincroniza tudo (o painel não muda o próprio estado sozinho).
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
  let aberto = false;

  function atualizar(novoLigado, novoVolume) {
    const p = porcentagem(novoVolume);
    nivel.value = String(p);
    nivel.setAttribute('aria-valuetext', `${p}%`);
    valor.textContent = `${p}%`;
    const silenciado = semSom(novoLigado, novoVolume);
    silenciar.setAttribute('aria-pressed', String(silenciado));
    iconeSilenciar.textContent = silenciado ? '🔇' : '🔊';
    if (botao) {
      botao.replaceChildren(el('span', { 'aria-hidden': 'true' }, iconeVolume(novoLigado, novoVolume)));
      botao.setAttribute('aria-label', rotuloVolume(novoLigado, novoVolume));
      botao.title = rotuloVolume(novoLigado, novoVolume);
      botao.setAttribute('data-ligado', String(!silenciado));
    }
  }

  // Clique fora (no documento todo, também dentro de um <dialog> modal).
  function cliqueFora(ev) {
    if (!elemento.isConnected) { fechar(); return; }
    if (elemento.contains(ev.target) || botao?.contains(ev.target)) return;
    fechar();
  }

  function abrir() {
    if (aberto) return;
    aberto = true;
    elemento.hidden = false;
    botao?.setAttribute('aria-expanded', 'true');
    document.addEventListener('pointerdown', cliqueFora, true);
    nivel.focus();
  }

  // Com `devolverFoco` (o Esc), o foco volta ao botão que abriu.
  function fechar({ devolverFoco = false } = {}) {
    if (!aberto) return;
    aberto = false;
    elemento.hidden = true;
    botao?.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', cliqueFora, true);
    if (devolverFoco && botao) botao.focus();
  }

  function teclar(ev) {
    if (ev.key !== 'Escape' || !aberto) return;
    ev.preventDefault();
    ev.stopPropagation();
    fechar({ devolverFoco: true });
  }

  // O foco foi para fora do painel e do botão (Tab, clique em outro controle).
  // Sem destino (clique em área sem foco), quem fecha é o clique fora.
  function focoSaiu(ev) {
    const destino = ev.relatedTarget;
    if (destino && !elemento.contains(destino) && !botao?.contains(destino)) fechar();
  }

  elemento.addEventListener('keydown', teclar);
  elemento.addEventListener('focusout', focoSaiu);
  if (botao) {
    botao.setAttribute('aria-expanded', 'false');
    botao.setAttribute('aria-controls', idPainel);
    botao.removeAttribute('aria-pressed');
    botao.addEventListener('click', () => (aberto ? fechar() : abrir()));
    botao.addEventListener('keydown', teclar);
    botao.addEventListener('focusout', focoSaiu);
  }
  atualizar(ligado, volume);
  return { elemento, atualizar, abrir, fechar, aberto: () => aberto };
}
