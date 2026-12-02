// Ajudantes de DOM do app: todo elemento é montado com el(), sem innerHTML.
// Ficam aqui para js/tela.js e js/casca.js usarem os mesmos.

/** Cria um elemento. Filhos em texto viram nós de texto (seguro contra HTML). */
export function el(tag, attrs = {}, ...filhos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value' || (k in e && typeof v !== 'string')) e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...filhos.flat().filter((f) => f != null && f !== false));
  return e;
}

/** As estrelas de uma fase (decorativas: o texto ao lado diz quantas são). */
export function estrelas(n, total = 3) {
  const span = el('span', { class: 'estrelas', 'aria-hidden': 'true' });
  for (let i = 0; i < total; i++) span.append(el('span', { class: i < n ? null : 'estrelas__vazia' }, '★'));
  return span;
}

let contador = 0;
/** Id único na página, para ligar rótulos e títulos (aria-labelledby, for). */
export const novoId = (base) => `${base}-${++contador}`;

/**
 * Soma `id` aos ids de aria-describedby do elemento (sem repetir). Com
 * `primeiro`, ele vai na frente (um erro é lido antes do aviso de teclado).
 */
export function somarDescricao(elemento, id, { primeiro = false } = {}) {
  const ids = (elemento.getAttribute('aria-describedby') ?? '').split(/\s+/).filter((i) => i && i !== id);
  if (primeiro) ids.unshift(id); else ids.push(id);
  elemento.setAttribute('aria-describedby', ids.join(' '));
}

/** Tira `id` dos ids de aria-describedby do elemento (sem mexer nos outros). */
export function tirarDescricao(elemento, id) {
  const ids = (elemento.getAttribute('aria-describedby') ?? '').split(/\s+/).filter((i) => i && i !== id);
  if (ids.length) elemento.setAttribute('aria-describedby', ids.join(' '));
  else elemento.removeAttribute('aria-describedby');
}
