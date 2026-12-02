// Tipo de fase `codigo`: o jogador escreve HTML numa caixa de texto, o jogo lê
// com o DOMParser, converte para a árvore simples (js/fases/arvore.js) e aplica
// as regras da fase. "O que ainda falta" lista as regras que falharam.
//
// Segurança do HTML do jogador (Review Focus 3):
// - o texto do jogador NUNCA entra no DOM do app: ele só é lido pelo DOMParser
//   (documento inerte: nada executa, nada carrega) e vai para o `srcdoc` da prévia;
// - a prévia é um <iframe sandbox=""> com o sandbox vazio: sem scripts, com
//   origem opaca, sem formulários, popups, downloads nem navegar a página de cima;
// - a garantia é o sandbox vazio + a CSP: o sandbox bloqueia o script e o
//   <meta http-equiv="refresh">, e a CSP que entra no começo do <head>
//   (CSP_PREVIA) bloqueia script, fetch e formulário. Antes do srcdoc também
//   saem as tags que executam, navegam ou embutem outra página
//   (REMOVIDOS_DA_PREVIA), mas essa limpeza é só melhor esforço: ela não pega
//   tudo (atributos como onerror ficam) e não é dela que a segurança depende.
//   Um link clicado na prévia só pode navegar a própria prévia;
// - o texto conferido tem no máximo LIMITE_CODIGO caracteres.
import { el, novoId } from '../dom.js';
import { ligarEditor } from '../editor.js';
import { arvoreDe, conferirCodigo } from './arvore.js';

/** Máximo de caracteres conferidos (e da caixa de texto). */
export const LIMITE_CODIGO = 20000;

/** CSP da prévia: só imagem, mídia, fonte e estilo; nada de script, fetch ou formulário. */
export const CSP_PREVIA = "default-src 'none'; script-src 'none'; connect-src 'none'; form-action 'none'; "
  + "frame-src 'none'; child-src 'none'; object-src 'none'; base-uri 'none'; "
  + "img-src https: data:; media-src https: data:; font-src https: data:; style-src 'unsafe-inline'";

/** Estilo base da prévia (vem antes do CSS do jogador, que pode mudar tudo): imagem e vídeo cabem na caixa. */
export const ESTILO_PREVIA = 'body{margin:12px;font-family:system-ui,sans-serif;line-height:1.5}img,video{max-width:100%;height:auto}';

/** Tags que saem do HTML antes da prévia: executam, navegam ou embutem outra página. */
export const REMOVIDOS_DA_PREVIA = 'script, meta[http-equiv], base, iframe, frame, frameset, object, embed, portal, noscript';

/** O texto que vai ser conferido: cortado em LIMITE_CODIGO caracteres, com o aviso de corte. */
export function textoConferido(texto) {
  const t = typeof texto === 'string' ? texto : '';
  return t.length > LIMITE_CODIGO ? { texto: t.slice(0, LIMITE_CODIGO), cortado: true } : { texto: t, cortado: false };
}

/** Lê o HTML com o DOMParser (só no navegador). Devolve o Document inerte. */
export function analisarHtml(texto) {
  return new DOMParser().parseFromString(texto, 'text/html');
}

/** O srcdoc da prévia: o documento já lido, sem as tags perigosas e com a CSP no começo do head. */
function htmlDaPrevia(doc) {
  for (const perigoso of doc.querySelectorAll(REMOVIDOS_DA_PREVIA)) perigoso.remove();
  const csp = doc.createElement('meta');
  csp.setAttribute('http-equiv', 'Content-Security-Policy');
  csp.setAttribute('content', CSP_PREVIA);
  const charset = doc.createElement('meta');
  charset.setAttribute('charset', 'utf-8');
  const estilo = doc.createElement('style');
  estilo.textContent = ESTILO_PREVIA;
  doc.head.prepend(estilo);
  doc.head.prepend(csp);
  doc.head.prepend(charset);
  // Serializa o documento inerte (fora do app): o texto vira atributo srcdoc, nunca nó do app.
  return `<!doctype html>${doc.documentElement.outerHTML}`;
}

/**
 * Monta a área do código dentro de `corpo`: rótulo + <textarea> (fonte mono,
 * `fase.inicial` ou o código salvo), o botão "Conferir", a lista "O que ainda
 * falta" (role="status") e a prévia num iframe com sandbox vazio, atualizada
 * só no "Conferir". A prévia fica abaixo da caixa e passa para o lado quando a
 * área da fase tem largura para as duas colunas (container query no CSS).
 *
 * - `concluido`: o resolvido salvo ({ codigo }), que volta na caixa no replay.
 * - `aoConferir(resultado, resolvido)`: chamado a cada "Conferir" com
 *   { acerto, faltando, cortado } e { codigo } (o texto conferido).
 *
 * Devolve { limpar() }, para o ↻ da casca: volta ao código inicial.
 */
export function montarCodigo(corpo, fase, { aoConferir, concluido } = {}) {
  const idCaixa = novoId('codigo');
  const idFalta = novoId('falta');
  const inicial = typeof fase.inicial === 'string' ? fase.inicial : '';
  const caixa = el('textarea', { id: idCaixa, class: 'campo codigo__caixa', name: 'codigo', spellcheck: 'false',
    autocapitalize: 'off', autocomplete: 'off', maxlength: LIMITE_CODIGO, rows: 12,
    value: typeof concluido?.codigo === 'string' ? concluido.codigo : inicial });
  const previa = el('iframe', { sandbox: '', title: 'Prévia do seu HTML', class: 'codigo__previa', srcdoc: '',
    referrerpolicy: 'no-referrer' });
  const falta = el('div', { role: 'status', class: 'codigo__falta', id: idFalta });

  function atualizarPrevia(texto) {
    previa.srcdoc = htmlDaPrevia(analisarHtml(texto));
  }

  function mostrarFalta({ acerto, faltando }, cortado) {
    const aviso = cortado
      ? el('p', { class: 'codigo__aviso' }, `Seu código passou de ${LIMITE_CODIGO.toLocaleString('pt-BR')} caracteres: só o começo foi conferido.`)
      : null;
    if (acerto) {
      falta.replaceChildren(aviso ?? '', el('p', { class: 'codigo__tudo-certo' }, 'Nada! Todas as regras passaram.'));
      return;
    }
    falta.replaceChildren(aviso ?? '', el('ul', { class: 'codigo__lista' }, faltando.map((d) => el('li', {}, d))));
  }

  const form = el('form', { class: 'form codigo', novalidate: true, 'aria-label': 'Escrever o HTML',
    onsubmit: (ev) => {
      ev.preventDefault();
      const { texto, cortado } = textoConferido(caixa.value);
      const doc = analisarHtml(texto);
      const resultado = conferirCodigo(fase, arvoreDe(doc));
      previa.srcdoc = htmlDaPrevia(doc); // a árvore já foi copiada: agora pode limpar o documento
      mostrarFalta(resultado, cortado);
      aoConferir?.({ ...resultado, cortado }, { codigo: texto });
    } },
  el('div', { class: 'codigo__grade' }, el('div', { class: 'codigo__editor' },
    el('label', { class: 'rotulo', for: idCaixa }, fase.rotulo ?? 'Seu HTML'),
    caixa,
    ligarEditor(caixa, { modo: 'html' }).aviso,
    el('button', { type: 'submit', class: 'botao botao--rosa botao--largo' }, 'Conferir'),
    el('section', { class: 'codigo__secao', 'aria-labelledby': `${idFalta}-titulo` },
      el('h3', { id: `${idFalta}-titulo`, class: 'codigo__titulo' }, 'O que ainda falta'),
      falta)),
  el('div', { class: 'codigo__lado' },
    el('p', { class: 'rotulo', 'aria-hidden': 'true' }, 'Prévia'),
    previa)));

  function inicio() {
    falta.replaceChildren(el('p', { class: 'codigo__vazio' }, 'Clique em "Conferir" para ver a lista.'));
    atualizarPrevia(textoConferido(caixa.value).texto);
  }
  inicio();

  corpo.setAttribute('aria-label', 'Código');
  corpo.append(form);

  return {
    limpar() {
      caixa.value = inicial;
      inicio();
      caixa.focus();
    },
  };
}
