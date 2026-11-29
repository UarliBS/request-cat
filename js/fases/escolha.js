// Tipo de fase `escolha`: um grupo de rádio com 3 ou 4 opções e o botão "Conferir".
// A resposta errada explica por que aquela opção não serve e deixa tentar de
// novo, sem custar estrelas (só a ajuda custa). Todo texto entra por el().
import { el, novoId } from '../dom.js';

const SEM_OPCAO = 'Escolha uma das opções antes de conferir.';

/**
 * Confere a opção escolhida. Devolve { acerto, explicacao }, com a explicação
 * da própria opção (a certa também tem a sua). Sem opção, ou com um valor que
 * a fase não tem, pede para escolher.
 */
export function conferirEscolha(fase, valor) {
  const opcao = (fase.opcoes ?? []).find((o) => o.valor === valor);
  if (!opcao) return { acerto: false, explicacao: SEM_OPCAO };
  return { acerto: opcao.valor === fase.resposta, explicacao: opcao.explicacao };
}

/**
 * Monta a área da escolha dentro de `corpo`: um fieldset com legend (a
 * `pergunta` da fase, ou "Escolha uma opção") e um rádio com rótulo por opção,
 * o botão "Conferir" e uma região role="status" com a explicação.
 *
 * - `concluido`: o resolvido salvo ({ opcao }), que volta marcado no replay.
 * - `aoConferir(resultado, resolvido)`: chamado a cada "Conferir" com
 *   { acerto, explicacao } e { opcao }. Quem chama decide o acerto (estrelas,
 *   conquista); a explicação já fica na tela.
 *
 * Devolve { limpar() }, para o ↻ da casca: desmarca e apaga a explicação.
 */
export function montarEscolha(corpo, fase, { aoConferir, concluido } = {}) {
  const nome = novoId('opcao');
  const radios = (fase.opcoes ?? []).map((o) => {
    const id = novoId('opcao-item');
    const radio = el('input', { type: 'radio', name: nome, id, value: o.valor, class: 'escolha__radio' });
    return { radio, linha: el('div', { class: 'escolha__opcao' }, radio, el('label', { for: id, class: 'escolha__rotulo' }, o.texto)) };
  });
  const status = el('div', { role: 'status', class: 'escolha__explicacao' });

  function marcar(valor) {
    for (const { radio } of radios) radio.checked = radio.value === valor;
  }
  if (typeof concluido?.opcao === 'string') marcar(concluido.opcao);

  const form = el('form', { class: 'form escolha', novalidate: true,
    onsubmit: (ev) => {
      ev.preventDefault();
      const valor = radios.find(({ radio }) => radio.checked)?.radio.value;
      const resultado = conferirEscolha(fase, valor);
      status.replaceChildren(el('p', { class: `resultado ${resultado.acerto ? 'resultado--acerto' : 'resultado--erro'}` },
        el('span', { class: 'resultado__titulo' }, resultado.acerto ? 'Certo! ' : valor ? 'Ainda não. ' : ''),
        resultado.explicacao));
      aoConferir?.(resultado, { opcao: valor ?? '' });
    } },
  el('fieldset', { class: 'escolha__grupo' },
    el('legend', { class: 'escolha__legenda' }, fase.pergunta ?? 'Escolha uma opção'),
    radios.map((r) => r.linha)),
  el('button', { type: 'submit', class: 'botao botao--rosa botao--largo' }, 'Conferir'),
  status);

  corpo.setAttribute('aria-label', 'Opções');
  corpo.append(form);

  return {
    limpar() {
      marcar(null);
      status.replaceChildren();
      radios[0]?.radio.focus();
    },
  };
}
