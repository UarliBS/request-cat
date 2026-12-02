// Ajudas de edição dos campos de código (cabeçalhos, corpo JSON e HTML da
// Oficina): pares, recuo no Enter, Tab e Shift+Tab, fechamento de tag e `</`.
// Sem lista de sugestões e sem completar nomes (as fases ensinam quais usar).
//
// - O núcleo é puro: aoTeclar() recebe { texto, inicio, fim } e a tecla e
//   devolve o novo estado ou null ("não mexer, o navegador cuida").
// - A casca (ligarEditor) só lê o campo, chama o núcleo e aplica a diferença
//   com execCommand('insertText'), que mantém o Ctrl+Z; sem ele, setRangeText
//   + evento input. Nada é interceptado durante composição (IME) nem com
//   teclado virtual (key "Unidentified" ou keyCode 229): no celular, e com o
//   `{`/`[` do Option no Mac, o campo funciona como um campo comum.
// - Fechar à mão não duplica: `</` aproveita o `</nome>` que já está à
//   direita e o `nome>` digitado depois é engolido (o `eco`).
// - Sem prender o teclado (WCAG 2.1.2): nos modos com Tab, Esc solta o campo e
//   o Tab seguinte sai dele.
import { el, novoId, somarDescricao } from './dom.js';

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
  const novo = texto.slice(0, comeco) + novas.join('\n') + texto.slice(fimLinha);
  // Shift+Tab sem recuo para tirar: o navegador leva o foco para trás.
  if (novo === texto) return null;
  return { texto: novo, inicio: novoInicio, fim: novoFim };
}

/**
 * O cursor está dentro de uma tag de abertura, num atributo entre aspas ainda
 * aberto (`<a title="x <|`)? Procura, de trás para a frente, a tag de abertura
 * cujo `>` (fora de aspas) ainda não veio.
 */
function dentroDeAtributo(antes) {
  for (let i = antes.lastIndexOf('<'); i >= 0; i = i > 0 ? antes.lastIndexOf('<', i - 1) : -1) {
    if (!/^<[a-zA-Z]/.test(antes.slice(i, i + 2))) continue;
    let aspas = null;
    for (const c of antes.slice(i + 1)) {
      if (aspas) { if (c === aspas) aspas = null; } else if (c === '"' || c === "'") aspas = c;
      else if (c === '>') return false;
    }
    if (aspas) return true;
  }
  return false;
}

/** Na linha do cursor, antes dele, há um número ímpar de `q` sem barra antes? (= dentro de um texto entre aspas) */
function dentroDeAspas(antes, q) {
  const linha = antes.slice(antes.lastIndexOf('\n') + 1);
  let n = 0;
  for (let i = 0; i < linha.length; i++) if (linha[i] === q && linha[i - 1] !== '\\') n++;
  return n % 2 === 1;
}

/**
 * Quantos `</nome>` em `depois` não fecham um `<nome>` aberto ali mesmo, ou
 * seja, sobram para fechar as tags `nome` abertas antes do cursor.
 */
function fechamentosSoltos(depois, nome) {
  const texto = depois.replace(/<!--[\s\S]*?(-->|$)/g, '');
  const tag = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
  let dentro = 0;
  let soltos = 0;
  for (const [, fecha, nomeCru, resto] of texto.matchAll(tag)) {
    if (nomeCru.toLowerCase() !== nome) continue;
    if (!fecha) { if (!/\/\s*$/.test(resto)) dentro++; } else if (dentro > 0) dentro--; else soltos++;
  }
  return soltos;
}

/**
 * Toda tag `nome` aberta antes do cursor (mais `extra`, a que está sendo
 * aberta) já tem o seu `</nome>` à direita? Com `<div><div>x|</div>`, não:
 * o `</div>` da direita é da de fora.
 */
function fechamentoSobrando(antes, depois, nome, extra = 0) {
  const n = nome.toLowerCase();
  const abertas = tagsAbertas(antes).filter((t) => t === n).length + extra;
  return abertas <= fechamentosSoltos(depois, n);
}

/** O cursor está num `</nome>` que já existe (`<|/p>`, `</|p>`, `</p|>`)? */
function dentroDeFechamento(antes, depois) {
  const lt = antes.lastIndexOf('<');
  if (lt < 0) return false;
  const pedaco = antes.slice(lt);
  if (!/^<(\/[a-zA-Z0-9-]*)?$/.test(pedaco)) return false;
  const m = (pedaco + depois).match(/^<\/[a-zA-Z][a-zA-Z0-9-]*>/);
  return Boolean(m) && m[0].length > pedaco.length;
}

/**
 * O núcleo das ajudas: aplica a tecla (`KeyboardEvent.key`) ao estado
 * { texto, inicio, fim } no `modo` ('json', 'cabecalhos' ou 'html').
 * Devolve o novo estado ou null quando o navegador deve cuidar da tecla.
 *
 * `estado.eco` (opcional) é o resto do nome e o `>` que o jogador
 * provavelmente ainda vai digitar depois de um `</` completado (`p>`): essas
 * teclas, na ordem, são engolidas e guardadas em `estado.engolido`. Se vier
 * uma letra diferente no meio (`</b` e depois `o`, de "bom"), o engolido volta
 * como texto antes dela, sem perder nada. A casca guarda `eco` e `engolido`
 * do estado devolvido (só vêm enquanto valem).
 */
export function aoTeclar(estado, tecla, { modo, shift = false } = {}) {
  const pares = PARES[modo];
  if (!pares) return null;
  const { texto, inicio, fim, eco = '', engolido = '' } = estado;
  const selecao = inicio !== fim;
  const antes = texto.slice(0, inicio);
  const depois = texto.slice(fim);
  const ant = antes.at(-1);
  const prox = texto[fim];
  const fechamentos = new Set(Object.values(pares));

  // O resto do `</p>` que o jogador digita depois do completar: engole.
  if (!selecao && eco && tecla === eco[0]) {
    return eco.length > 1 ? { texto, inicio, fim, eco: eco.slice(1), engolido: engolido + tecla } : { texto, inicio, fim };
  }
  // Outra letra no meio: o que foi engolido era texto do jogador e volta antes dela.
  if (!selecao && engolido && tecla.length === 1) {
    const base = trocar({ texto, inicio, fim }, engolido);
    return aoTeclar(base, tecla, { modo, shift }) ?? trocar(base, tecla);
  }

  if (tecla === 'Enter') return enter(estado, modo);

  if (tecla === 'Tab') return COM_TAB.has(modo) ? tab(estado, shift) : null;

  if (tecla === 'Backspace') {
    if (!selecao && ant !== undefined && pares[ant] !== undefined && pares[ant] === prox) {
      return { texto: texto.slice(0, inicio - 1) + texto.slice(inicio + 1), inicio: inicio - 1, fim: inicio - 1 };
    }
    return null;
  }

  const avancar = { texto, inicio: inicio + 1, fim: inicio + 1 };

  if (modo === 'html' && !selecao && prox === tecla) {
    // Digitando por cima de um `</nome>` que já está ali (o fechamento automático).
    if (dentroDeFechamento(antes, depois)) return avancar;
    // `>` com o `>` da própria tag à direita (`<p|>`): só avança.
    if (tecla === '>' && tagSendoAberta(antes)) return avancar;
  }

  // O fechamento que já está à direita: só avança. Aspas só quando fecham um
  // texto aberto na linha (em `["a", |"b"]` o `"` da direita abre o "b").
  if (!selecao && fechamentos.has(tecla) && prox === tecla) {
    if (pares[tecla] !== tecla || dentroDeAspas(antes, tecla)) return avancar;
  }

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
      // Só fecha no fim, antes de espaço ou de outra tag: consertando `<h2|Olá</h1>` não fecha.
      if (prox !== undefined && !/\s/.test(prox) && prox !== '<') return null;
      // O `</nome>` da direita já é desta tag (e não de uma de fora com o mesmo nome): não repete.
      if (depois.toLowerCase().startsWith(`</${nome.toLowerCase()}>`) && fechamentoSobrando(antes, depois, nome, 1)) return null;
      return trocar(estado, `></${nome}>`, 1);
    }
    if (tecla === '/' && ant === '<') {
      const semMenor = antes.slice(0, -1);
      if (dentroDeAtributo(semMenor)) return null;
      const pilha = tagsAbertas(semMenor);
      if (!pilha.length) return null;
      const nome = pilha.at(-1);
      const fecha = `</${nome}>`;
      // O fechamento à direita só é reaproveitado se for desta tag: com
      // `<div><div>x|</div>` ele é da de fora, e um novo entra aqui.
      const sobra = fechamentoSobrando(semMenor, depois, nome);
      // O fechamento já está logo à direita (veio do `>`): usa ele em vez de pôr outro.
      if (sobra && depois.toLowerCase().startsWith(fecha)) {
        const pos = semMenor.length + fecha.length;
        return { texto: semMenor + depois, inicio: pos, fim: pos, eco: `${nome}>` };
      }
      // Numa linha em branco logo acima do fechamento (o Enter entre `<ul>` e `</ul>`):
      // a linha em branco sai e o cursor vai para depois do fechamento de baixo.
      const linhaEmBranco = /\n[ \t]*$/.exec(semMenor);
      const abaixo = /^[ \t]*\n[ \t]*/.exec(depois);
      if (sobra && linhaEmBranco && abaixo && depois.slice(abaixo[0].length).toLowerCase().startsWith(fecha)) {
        const antesDaLinha = semMenor.slice(0, linhaEmBranco.index);
        const resto = depois.slice(abaixo[0].indexOf('\n'));
        const pos = antesDaLinha.length + abaixo[0].length - abaixo[0].indexOf('\n') + fecha.length;
        return { texto: antesDaLinha + resto, inicio: pos, fim: pos, eco: `${nome}>` };
      }
      return { ...trocar(estado, `/${nome}>`), eco: `${nome}>` };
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
function inserir(campo, p, q, trecho) {
  campo.setSelectionRange(p, q);
  try {
    return Boolean(campo.ownerDocument?.execCommand?.(trecho ? 'insertText' : 'delete', false, trecho));
  } catch { return false; }
}

function aplicar(campo, antigo, novo, tecla) {
  const a = antigo.texto;
  const b = novo.texto;
  const i = antigo.inicio;
  // A tecla e o que a ajuda pôs logo depois dela vão em dois passos: o primeiro
  // Ctrl+Z tira só o fechamento automático e deixa o que o jogador digitou.
  const comTecla = a.slice(0, i) + tecla;
  if (tecla?.length === 1 && antigo.inicio === antigo.fim && b.length > a.length + 1
    && b.startsWith(comTecla) && b.endsWith(a.slice(i))
    && inserir(campo, i, i, tecla) && campo.value === comTecla + a.slice(i)) {
    const extra = b.slice(i + 1, b.length - (a.length - i));
    if (inserir(campo, i + 1, i + 1, extra) && campo.value === b) {
      campo.setSelectionRange(novo.inicio, novo.fim);
      return;
    }
  }
  if (campo.value !== a && campo.value !== b) campo.value = a; // passo pela metade: recomeça pelo caminho de sempre
  if (campo.value !== b) {
    let p = 0;
    const max = Math.min(a.length, b.length);
    while (p < max && a[p] === b[p]) p++;
    let s = 0;
    while (s < max - p && a[a.length - 1 - s] === b[b.length - 1 - s]) s++;
    const trecho = b.slice(p, b.length - s);
    const feito = inserir(campo, p, a.length - s, trecho);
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
  let eco = ''; // o resto de um `</p>` completado, que o jogador talvez ainda digite
  let engolido = ''; // o que o eco já engoliu (volta como texto se a próxima letra for outra)
  const esquecer = () => { solto = false; eco = ''; engolido = ''; };

  campo.addEventListener('keydown', (ev) => {
    if (MODIFICADORAS.has(ev.key)) return; // o Shift do `>` não cancela nada
    if (ev.isComposing || ev.keyCode === 229 || ev.key === 'Unidentified') { esquecer(); return; }
    const altGr = ev.getModifierState?.('AltGraph');
    if ((ev.ctrlKey || ev.altKey || ev.metaKey) && !altGr) { esquecer(); return; }
    if (ev.key === 'Escape') { eco = ''; engolido = ''; solto = COM_TAB.has(modo); return; }
    if (ev.key === 'Tab' && solto) { esquecer(); return; }
    solto = false;
    const antigo = { texto: campo.value, inicio: campo.selectionStart, fim: campo.selectionEnd };
    const novo = aoTeclar({ ...antigo, eco, engolido }, ev.key, { modo, shift: ev.shiftKey });
    eco = novo?.eco ?? '';
    engolido = novo?.engolido ?? '';
    if (!novo) return;
    ev.preventDefault();
    aplicar(campo, antigo, novo, ev.key);
  });
  // Sair do campo ou clicar nele (o cursor muda de lugar) esquece o "Esc" e o eco.
  campo.addEventListener('blur', esquecer);
  campo.addEventListener('pointerdown', esquecer);

  if (!COM_TAB.has(modo)) return { aviso: null };
  if (!campo.id) campo.id = novoId('campo');
  const id = `${campo.id}-teclado`;
  const aviso = el('p', { id, class: 'campo__aviso' }, AVISO_TECLADO);
  somarDescricao(campo, id);
  if (campo.parentNode) campo.after(aviso);
  return { aviso };
}
