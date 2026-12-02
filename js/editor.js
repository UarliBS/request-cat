// Ajudas de edição dos campos de código (cabeçalhos, corpo JSON e HTML da
// Oficina): pares, recuo no Enter, Tab e Shift+Tab, fechamento de tag e `</`.
// Sem lista de sugestões e sem completar nomes (as fases ensinam quais usar).
//
// - O núcleo é puro: aoTeclar() recebe { texto, inicio, fim } e a tecla e
//   devolve o novo estado ou null ("não mexer, o navegador cuida").
// - A casca (ligarEditor) só lê o campo, chama o núcleo e aplica a diferença
//   com execCommand('insertText'), que mantém o Ctrl+Z; sem ele, setRangeText
//   + evento input. Nada é interceptado durante composição (IME) nem com
//   teclado virtual (key "Unidentified").
// - Sem prender o teclado (WCAG 2.1.2): nos modos com Tab, Esc solta o campo e
//   o Tab seguinte sai dele.
import { el, somarDescricao } from './dom.js';

/** Tags sem fechamento: o `>` não insere `</tag>` nelas. */
export const TAGS_VAZIAS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta',
  'source', 'track', 'wbr']);

/** O aviso ligado ao campo nos modos em que o Tab recua. */
export const AVISO_TECLADO = 'Tab recua o texto. Para sair do campo com o teclado, aperte Esc e depois Tab.';

const RECUO = '  ';

/** Pares que abrem sozinhos, por modo. */
const PARES = {
  json: { '{': '}', '[': ']', '(': ')', '"': '"' },
  cabecalhos: { '"': '"' },
  html: { '{': '}', '[': ']', '(': ')', '"': '"', "'": "'" },
};

/** Modos em que o Tab recua (e o Esc solta o campo). */
const COM_TAB = new Set(['json', 'html']);

const LETRA = /[\p{L}\p{N}_]/u;

/** Depois do cursor pode abrir par: fim, espaço ou um fechamento. */
const podeAbrir = (prox) => prox === undefined || /\s/.test(prox) || ')]}>'.includes(prox);

/** O recuo (espaços e tabs) do começo da linha em que `pos` está. */
function recuoDaLinha(texto, pos) {
  const comeco = texto.lastIndexOf('\n', pos - 1) + 1;
  return texto.slice(comeco).match(/^[ \t]*/)[0].slice(0, Math.max(0, pos - comeco));
}

/** Troca [inicio, fim) por `novo` e põe o cursor em `inicio + cursor` (fim do novo, sem `cursor`). */
function trocar({ texto, inicio, fim }, novo, cursor = novo.length) {
  const pos = inicio + cursor;
  return { texto: texto.slice(0, inicio) + novo + texto.slice(fim), inicio: pos, fim: pos };
}

/**
 * Pilha das tags ainda abertas em `textoAntes` (nomes em minúsculas, a de fora
 * primeiro). Ignora comentários, `<!doctype>`, tags vazias e as que já se fecham.
 * Um fechamento tira da pilha a tag igual mais recente e as abertas dentro dela.
 */
export function tagsAbertas(textoAntes) {
  const pilha = [];
  const texto = String(textoAntes).replace(/<!--[\s\S]*?(-->|$)/g, '');
  const tag = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
  for (const [, fecha, nomeCru, resto] of texto.matchAll(tag)) {
    const nome = nomeCru.toLowerCase();
    if (fecha) {
      const i = pilha.lastIndexOf(nome);
      if (i >= 0) pilha.splice(i);
    } else if (!TAGS_VAZIAS.has(nome) && !/\/\s*$/.test(resto)) {
      pilha.push(nome);
    }
  }
  return pilha;
}

/** A tag de abertura ainda sem `>` no fim de `antes` (`<nav class="x"`), ou null. */
function tagSendoAberta(antes) {
  const lt = antes.lastIndexOf('<');
  if (lt < 0) return null;
  const m = antes.slice(lt).match(/^<([a-zA-Z][a-zA-Z0-9-]*)(\s[^<>]*)?$/);
  if (!m) return null;
  const resto = m[2] ?? '';
  // Dentro de um atributo entre aspas o `>` é texto.
  let aspas = null;
  for (const c of resto) {
    if (aspas) { if (c === aspas) aspas = null; } else if (c === '"' || c === "'") aspas = c;
  }
  if (aspas || /\/\s*$/.test(resto)) return null;
  return m[1];
}

function enter(estado, modo) {
  const { texto, inicio, fim } = estado;
  const antes = texto.slice(0, inicio);
  const depois = texto.slice(fim);
  const recuo = recuoDaLinha(texto, inicio);
  if (modo !== 'cabecalhos') {
    const ant = antes.at(-1);
    if (ant === '{' || ant === '[') {
      const fechamento = PARES[modo][ant];
      if (depois[0] === fechamento) return trocar(estado, `\n${recuo}${RECUO}\n${recuo}`, recuo.length + RECUO.length + 1);
      return trocar(estado, `\n${recuo}${RECUO}`);
    }
    if (modo === 'html' && ant === '>') {
      const aberta = antes.match(/<([a-zA-Z][a-zA-Z0-9-]*)(?:[^<>"']|"[^"]*"|'[^']*')*>$/);
      if (aberta && depois.toLowerCase().startsWith(`</${aberta[1].toLowerCase()}>`)) {
        return trocar(estado, `\n${recuo}${RECUO}\n${recuo}`, recuo.length + RECUO.length + 1);
      }
    }
  }
  return trocar(estado, `\n${recuo}`);
}

function tab({ texto, inicio, fim }, shift) {
  if (!shift && inicio === fim) return trocar({ texto, inicio, fim }, RECUO);
  // Linhas tocadas pela seleção (a linha em que a seleção só encosta no começo fica de fora).
  const comeco = texto.lastIndexOf('\n', inicio - 1) + 1;
  const ultimo = fim > inicio && texto[fim - 1] === '\n' ? fim - 1 : fim;
  const fimLinha = texto.indexOf('\n', ultimo) < 0 ? texto.length : texto.indexOf('\n', ultimo);
  const linhas = texto.slice(comeco, fimLinha).split('\n');
  let novoInicio = inicio;
  let novoFim = fim;
  const novas = linhas.map((linha, i) => {
    if (!shift) {
      if (i === 0) novoInicio += RECUO.length;
      novoFim += RECUO.length;
      return RECUO + linha;
    }
    const tirar = linha.match(/^ {0,2}/)[0].length;
    if (i === 0) novoInicio = Math.max(comeco, inicio - tirar);
    novoFim -= tirar;
    return linha.slice(tirar);
  });
  novoFim = Math.max(novoInicio, novoFim);
  return { texto: texto.slice(0, comeco) + novas.join('\n') + texto.slice(fimLinha), inicio: novoInicio, fim: novoFim };
}

/**
 * O núcleo das ajudas: aplica a tecla (`KeyboardEvent.key`) ao estado
 * { texto, inicio, fim } no `modo` ('json', 'cabecalhos' ou 'html').
 * Devolve o novo estado ou null quando o navegador deve cuidar da tecla.
 */
export function aoTeclar(estado, tecla, { modo, shift = false } = {}) {
  const pares = PARES[modo];
  if (!pares) return null;
  const { texto, inicio, fim } = estado;
  const selecao = inicio !== fim;
  const antes = texto.slice(0, inicio);
  const ant = antes.at(-1);
  const prox = texto[fim];
  const fechamentos = new Set(Object.values(pares));

  if (tecla === 'Enter') return enter(estado, modo);

  if (tecla === 'Tab') return COM_TAB.has(modo) ? tab(estado, shift) : null;

  if (tecla === 'Backspace') {
    if (!selecao && ant !== undefined && pares[ant] !== undefined && pares[ant] === prox) {
      return { texto: texto.slice(0, inicio - 1) + texto.slice(inicio + 1), inicio: inicio - 1, fim: inicio - 1 };
    }
    return null;
  }

  // O fechamento que já está à direita: só avança.
  if (!selecao && fechamentos.has(tecla) && prox === tecla) return { texto, inicio: inicio + 1, fim: inicio + 1 };

  if (pares[tecla] !== undefined) {
    const fecha = pares[tecla];
    if (selecao) {
      return { texto: antes + tecla + texto.slice(inicio, fim) + fecha + texto.slice(fim), inicio: inicio + 1, fim: fim + 1 };
    }
    if (tecla === fecha && ant !== undefined && LETRA.test(ant)) return null; // don't
    if (!podeAbrir(prox)) return null;
    return trocar(estado, tecla + fecha, 1);
  }

  if (modo === 'html' && !selecao) {
    if (tecla === '>') {
      const nome = tagSendoAberta(antes);
      if (!nome || TAGS_VAZIAS.has(nome.toLowerCase())) return null;
      if (texto.slice(fim).toLowerCase().startsWith(`</${nome.toLowerCase()}`)) return null;
      return trocar(estado, `></${nome}>`, 1);
    }
    if (tecla === '/' && ant === '<') {
      const pilha = tagsAbertas(antes.slice(0, -1));
      if (!pilha.length) return null;
      return trocar(estado, `/${pilha.at(-1)}>`);
    }
  }
  return null;
}

/** Teclas que só modificam outra (não cancelam o "Esc solta o campo"). */
const MODIFICADORAS = new Set(['Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'CapsLock']);

/**
 * Aplica `novo` no campo mudando só o trecho diferente: execCommand('insertText')
 * (mantém o desfazer e dispara input) ou, sem ele, setRangeText + input.
 */
function aplicar(campo, antigo, novo) {
  const a = antigo.texto;
  const b = novo.texto;
  if (a !== b) {
    let p = 0;
    const max = Math.min(a.length, b.length);
    while (p < max && a[p] === b[p]) p++;
    let s = 0;
    while (s < max - p && a[a.length - 1 - s] === b[b.length - 1 - s]) s++;
    const trecho = b.slice(p, b.length - s);
    campo.setSelectionRange(p, a.length - s);
    let feito = false;
    try {
      const doc = campo.ownerDocument;
      if (doc?.execCommand) feito = doc.execCommand(trecho ? 'insertText' : 'delete', false, trecho);
    } catch { feito = false; }
    if (!feito) {
      campo.setRangeText(trecho, p, a.length - s, 'end');
      campo.dispatchEvent(new Event('input', { bubbles: true }));
    } else if (campo.value !== b) {
      campo.value = b;
      campo.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }
  campo.setSelectionRange(novo.inicio, novo.fim);
}

/**
 * Liga as ajudas a um <textarea> no `modo` ('json', 'cabecalhos' ou 'html').
 * Nos modos com Tab cria o aviso de teclado (logo depois do campo, se ele já
 * estiver na página) e o liga ao campo por aria-describedby, somando aos ids
 * que já existem. Devolve { aviso } (null no modo cabecalhos) para quem monta
 * a tela pôr o aviso no lugar.
 */
export function ligarEditor(campo, { modo }) {
  let solto = false; // depois do Esc, o próximo Tab sai do campo

  campo.addEventListener('keydown', (ev) => {
    if (ev.isComposing || ev.keyCode === 229 || ev.key === 'Unidentified') return;
    const altGr = ev.getModifierState?.('AltGraph');
    if ((ev.ctrlKey || ev.altKey || ev.metaKey) && !altGr) return;
    if (ev.key === 'Escape') { solto = COM_TAB.has(modo); return; }
    if (ev.key === 'Tab' && solto) { solto = false; return; }
    if (!MODIFICADORAS.has(ev.key)) solto = false;
    const antigo = { texto: campo.value, inicio: campo.selectionStart, fim: campo.selectionEnd };
    const novo = aoTeclar(antigo, ev.key, { modo, shift: ev.shiftKey });
    if (!novo) return;
    ev.preventDefault();
    aplicar(campo, antigo, novo);
  });
  campo.addEventListener('blur', () => { solto = false; });

  if (!COM_TAB.has(modo)) return { aviso: null };
  const id = `${campo.id}-teclado`;
  const aviso = el('p', { id, class: 'campo__aviso' }, AVISO_TECLADO);
  somarDescricao(campo, id);
  if (campo.parentNode) campo.after(aviso);
  return { aviso };
}
