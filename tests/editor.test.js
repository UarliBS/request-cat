// Ajudas de edição dos campos de código (js/editor.js): o núcleo puro e a casca
// com um textarea e eventos falsos. Nos ajudantes, `|` marca o cursor e «…» a seleção.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { aoTeclar, tagsAbertas, TAGS_VAZIAS, ligarEditor, AVISO_TECLADO } from '../js/editor.js';
import { somarDescricao, tirarDescricao } from '../js/dom.js';

const ler = (caminho) => readFileSync(new URL(`../${caminho}`, import.meta.url), 'utf8');

/** 'a|b' → { texto: 'ab', inicio: 1, fim: 1 }; 'a«bc»' → seleção de 1 a 3. */
function estado(marcado) {
  if (marcado.includes('«')) {
    const inicio = marcado.indexOf('«');
    const fim = marcado.indexOf('»') - 1;
    return { texto: marcado.replace('«', '').replace('»', ''), inicio, fim };
  }
  const i = marcado.indexOf('|');
  assert.ok(i >= 0, `falta o cursor em ${marcado}`);
  return { texto: marcado.replace('|', ''), inicio: i, fim: i };
}

/** O contrário de estado(): marca o cursor ou a seleção no texto. */
function marcar(e) {
  if (e === null) return null;
  const { texto, inicio, fim } = e;
  if (inicio === fim) return `${texto.slice(0, inicio)}|${texto.slice(inicio)}`;
  return `${texto.slice(0, inicio)}«${texto.slice(inicio, fim)}»${texto.slice(fim)}`;
}

const teclar = (marcado, tecla, modo = 'json', shift = false) => marcar(aoTeclar(estado(marcado), tecla, { modo, shift }));

// ---------- Pares ----------

test('pares: { abre o par com o cursor no meio', () => {
  assert.equal(teclar('|', '{'), '{|}');
  assert.equal(teclar('a: |', '['), 'a: [|]');
  assert.equal(teclar('(|)', '('), '((|))');
  assert.equal(teclar('|', '"'), '"|"');
});

test('pares: não abre antes de texto colado', () => {
  assert.equal(teclar('|abc', '{'), null);
  assert.equal(teclar('|abc', '"'), null);
});

test('pares: aspas não abrem par no meio de palavra (don\'t)', () => {
  assert.equal(teclar('don|', '"'), null);
  assert.equal(teclar('don|', "'", 'html'), null);
  assert.equal(teclar('<p>don|</p>', "'", 'html'), null);
});

test('pares: o fechamento que já está à direita só avança o cursor', () => {
  assert.equal(teclar('{|}', '}'), '{}|');
  assert.equal(teclar('[1|]', ']'), '[1]|');
  assert.equal(teclar('"abc|"', '"'), '"abc"|');
  assert.equal(teclar('Accept: "x|"', '"', 'cabecalhos'), 'Accept: "x"|');
});

test('pares: Backspace entre um par vazio apaga os dois', () => {
  assert.equal(teclar('{|}', 'Backspace'), '|');
  assert.equal(teclar('a"|"', 'Backspace'), 'a|');
  assert.equal(teclar('{a|}', 'Backspace'), null);
  assert.equal(teclar('{|]', 'Backspace'), null);
  assert.equal(teclar('«{}»', 'Backspace'), null, 'com seleção, o navegador apaga');
});

test('pares: com seleção, envolve o texto no par', () => {
  assert.equal(teclar('a«bc»', '"'), 'a"«bc»"');
  assert.equal(teclar('«x»', '{'), '{«x»}');
  assert.equal(teclar('«x»', '('), '(«x»)');
});

test('pares por modo: cabeçalhos só têm aspas; html tem \'\' e ()', () => {
  assert.equal(teclar('|', '{', 'cabecalhos'), null);
  assert.equal(teclar('|', '(', 'cabecalhos'), null);
  assert.equal(teclar('X: |', '"', 'cabecalhos'), 'X: "|"');
  assert.equal(teclar('|', "'", 'json'), null);
  assert.equal(teclar('<p title=|', "'", 'html'), "<p title='|'");
  assert.equal(teclar('<p>|', '(', 'html'), '<p>(|)');
  assert.equal(teclar('p |', '{', 'html'), 'p {|}');
});

test('pares: teclas comuns não mexem', () => {
  assert.equal(teclar('ab|', 'c'), null);
  assert.equal(teclar('ab|', 'ArrowLeft'), null);
  assert.equal(teclar('ab|', 'Delete'), null);
});

// ---------- Enter ----------

test('Enter: entre {|} abre um nível e põe o fechamento na linha de baixo', () => {
  assert.equal(teclar('{|}', 'Enter'), '{\n  |\n}');
  assert.equal(teclar('  "a": [|]', 'Enter'), '  "a": [\n    |\n  ]');
});

test('Enter: depois de { sem fechamento, só abre um nível', () => {
  assert.equal(teclar('{|', 'Enter'), '{\n  |');
});

test('Enter: mantém o recuo da linha', () => {
  assert.equal(teclar('  a|', 'Enter'), '  a\n  |');
  assert.equal(teclar('a|', 'Enter'), 'a\n|');
  assert.equal(teclar('    <li>x</li>|', 'Enter', 'html'), '    <li>x</li>\n    |');
});

test('Enter: com seleção, troca a seleção pela quebra', () => {
  assert.equal(teclar('  a«bc»', 'Enter'), '  a\n  |');
});

test('Enter: entre <nav>|</nav> abre um nível no meio', () => {
  assert.equal(teclar('<nav>|</nav>', 'Enter', 'html'), '<nav>\n  |\n</nav>');
  assert.equal(teclar('  <ul class="x">|</ul>', 'Enter', 'html'), '  <ul class="x">\n    |\n  </ul>');
  assert.equal(teclar('<p>|</div>', 'Enter', 'html'), '<p>\n|</div>', 'tags diferentes: só mantém o recuo');
});

test('Enter: no modo cabecalhos só mantém o recuo (que é zero)', () => {
  assert.equal(teclar('Accept: x|', 'Enter', 'cabecalhos'), 'Accept: x\n|');
  assert.equal(teclar('X: {|}', 'Enter', 'cabecalhos'), 'X: {\n|}');
});

// ---------- Tab ----------

test('Tab: põe 2 espaços', () => {
  assert.equal(teclar('a|', 'Tab'), 'a  |');
  assert.equal(teclar('|<p>', 'Tab', 'html'), '  |<p>');
});

test('Shift+Tab: tira até 2 espaços do começo da linha', () => {
  assert.equal(teclar('    a|', 'Tab', 'json', true), '  a|');
  assert.equal(teclar(' a|', 'Tab', 'json', true), 'a|');
  assert.equal(teclar('a|', 'Tab', 'json', true), null, 'nada para tirar: o foco volta (Shift+Tab do navegador)');
  assert.equal(teclar('«a\nb»', 'Tab', 'html', true), null);
  assert.equal(teclar('x\n  |b', 'Tab', 'html', true), 'x\n|b');
});

test('Tab: com várias linhas selecionadas, recua todas (e Shift+Tab desfaz)', () => {
  assert.equal(teclar('«a\nb»', 'Tab'), '  «a\n  b»');
  assert.equal(teclar('x\n«a\n  b»\ny', 'Tab', 'html'), 'x\n  «a\n    b»\ny');
  assert.equal(teclar('  «a\n    b»', 'Tab', 'json', true), '«a\n  b»');
  assert.equal(teclar('«a\n»b', 'Tab'), '  «a\n»b', 'a linha em que a seleção só encosta fica como está');
});

test('Tab: no modo cabecalhos devolve null (o Tab sai do campo)', () => {
  assert.equal(teclar('a|', 'Tab', 'cabecalhos'), null);
  assert.equal(teclar('  a|', 'Tab', 'cabecalhos', true), null);
});

// ---------- Tags ----------

test('tags: > numa tag de abertura insere o fechamento depois do cursor', () => {
  assert.equal(teclar('<nav|', '>', 'html'), '<nav>|</nav>');
  assert.equal(teclar('<ul>\n  <li class="a"|', '>', 'html'), '<ul>\n  <li class="a">|</li>');
  assert.equal(teclar('<H1|', '>', 'html'), '<H1>|</H1>');
});

test('tags: > não fecha tag sem fechamento', () => {
  assert.equal(teclar('<img src="x"|', '>', 'html'), null);
  for (const t of ['br', 'input', 'meta', 'hr', 'link']) assert.equal(teclar(`<${t}|`, '>', 'html'), null, t);
  assert.equal(teclar('<p /|', '>', 'html'), null, 'tag que já se fecha');
  assert.deepEqual([...TAGS_VAZIAS].sort(),
    ['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
});

test('tags: > não fecha </x>, <!doctype> nem dentro de aspas', () => {
  assert.equal(teclar('</nav|', '>', 'html'), null);
  assert.equal(teclar('<!doctype html|', '>', 'html'), null);
  assert.equal(teclar('<!-- x --|', '>', 'html'), null);
  assert.equal(teclar('<a title="x|', '>', 'html'), null);
  assert.equal(teclar("<a title='x|", '>', 'html'), null);
  assert.equal(teclar('<p>a |', '>', 'html'), null, 'texto solto');
  assert.equal(teclar('<nav|', '>', 'json'), null, 'só no modo html');
});

test('tags: se o fechamento já está à direita, não duplica', () => {
  assert.equal(teclar('<nav|</nav>', '>', 'html'), null);
  assert.equal(teclar('<p|</P>', '>', 'html'), null);
});

test('tags: </ completa a última tag aberta', () => {
  assert.equal(teclar('<ul><li>texto<|', '/', 'html'), '<ul><li>texto</li>|');
  assert.equal(teclar('<ul><li>a</li>\n<|', '/', 'html'), '<ul><li>a</li>\n</ul>|');
  assert.equal(teclar('<p>a</p><|', '/', 'html'), null, 'nada aberto');
  assert.equal(teclar('a <|', '/', 'json'), null, 'só no modo html');
  assert.equal(teclar('<p>a /|', '/', 'html'), null);
});

test('tagsAbertas: pilha das tags ainda abertas', () => {
  assert.deepEqual(tagsAbertas('<ul><li>a</li><li>'), ['ul', 'li']);
  assert.deepEqual(tagsAbertas('<!doctype html><html><head><meta charset="utf-8"><title>x</title></head><body><img src="a.png"><br/><p>'),
    ['html', 'body', 'p']);
  assert.deepEqual(tagsAbertas('<a title="1 > 0"><!-- <b> --><i>'), ['a', 'i']);
  assert.deepEqual(tagsAbertas('<div><p>x</div><span>'), ['span']);
  assert.deepEqual(tagsAbertas(''), []);
});

// ---------- Digitando tudo, tecla por tecla ----------

/**
 * Digita `teclas` como o jogador: cada tecla passa pelo núcleo (com o eco da
 * casca) e, quando ele devolve null, entra como o navegador faria.
 * Teclas especiais entre chaves: {Enter}, {Backspace}.
 */
function digitar(marcado, teclas, modo = 'html') {
  let e = { ...estado(marcado), eco: '' };
  for (const [, especial, letra] of teclas.matchAll(/\{(\w+)\}|([\s\S])/g)) {
    const tecla = especial ?? letra;
    const novo = aoTeclar(e, tecla, { modo, shift: false });
    if (novo) { e = { eco: '', ...novo }; continue; }
    e.eco = '';
    e.engolido = '';
    const { texto, inicio, fim } = e;
    if (tecla === 'Backspace') {
      const a = inicio === fim ? inicio - 1 : inicio;
      e = { ...e, texto: texto.slice(0, a) + texto.slice(fim), inicio: a, fim: a };
    } else if (tecla.length === 1) {
      e = { ...e, texto: texto.slice(0, inicio) + tecla + texto.slice(fim), inicio: inicio + 1, fim: inicio + 1 };
    }
  }
  return marcar(e);
}

test('digitando: um elemento inteiro, tecla por tecla, não duplica o fechamento', () => {
  assert.equal(digitar('|', '<p>texto</p>'), '<p>texto</p>|');
  assert.equal(digitar('|', '<a href="x">y</a>'), '<a href="x">y</a>|');
  assert.equal(digitar('|', '<h1 class="t">Oi</h1>'), '<h1 class="t">Oi</h1>|');
});

test('digitando: elementos aninhados, tecla por tecla', () => {
  assert.equal(digitar('|', '<ul><li>a</li><li>b</li></ul>'), '<ul><li>a</li><li>b</li></ul>|');
  assert.equal(digitar('|', '<nav>{Enter}<ul>{Enter}<li>x</li>{Enter}</ul>{Enter}</nav>'),
    '<nav>\n  <ul>\n    <li>x</li>\n  </ul>\n</nav>|',
    'o </ numa linha em branco usa o fechamento de baixo, sem sobrar linha');
  assert.equal(teclar('<ul>\n  <li>x</li>\n  <|\n</ul>', '/', 'html'), '<ul>\n  <li>x</li>\n</ul>|');
  assert.equal(teclar('<ul>\n  <li>x</li> <|\n</ul>', '/', 'html'), '<ul>\n  <li>x</li> </ul>|\n</ul>',
    'linha com texto: completa ali mesmo');
});

test('digitando: </ com o fechamento já à direita usa ele, sem duplicar', () => {
  assert.equal(teclar('<ul><li>x<|</li>', '/', 'html'), '<ul><li>x</li>|');
  assert.equal(digitar('<ul><li>x|</li>', '</li>'), '<ul><li>x</li>|');
  assert.equal(digitar('<p>x|</p>', '</p> mais'), '<p>x</p> mais|');
});

test('digitando: depois do </ completado, outra tecla vira texto normal', () => {
  assert.equal(digitar('<p>x|', '</ ok'), '<p>x</p> ok|');
  assert.equal(digitar('<p>x|', '</pq'), '<p>x</p>pq|', 'letra diferente: o p engolido volta como texto');
  assert.equal(digitar('<b>x|', '</bom'), '<b>x</b>bom|', 'uma palavra logo depois do fechamento não perde a primeira letra');
  assert.equal(digitar('<b>x|', '</b>om'), '<b>x</b>om|', 'o eco acaba no >');
  assert.equal(digitar('<p>x|', '</p<'), '<p>x</p>p<|');
});

test('digitando: por cima de um </nome> existente, só avança', () => {
  assert.equal(teclar('<p>x<|/p>', '/', 'html'), '<p>x</|p>');
  assert.equal(teclar('<p>x</|p>', 'p', 'html'), '<p>x</p|>');
  assert.equal(teclar('<p>x</p|>', '>', 'html'), '<p>x</p>|');
});

test('consertando uma tag no meio do texto: <h1> → <h2> não põe fechamento', () => {
  assert.equal(digitar('<h|Olá</h1>', '2>'), '<h2>|Olá</h1>');
  assert.equal(digitar('<h1>Olá</h1|>', '{Backspace}2'), '<h1>Olá</h2|>');
  assert.equal(teclar('<p|>', '>', 'html'), '<p>|', '> com o > da tag à direita só avança');
  assert.equal(teclar('<p|x', '>', 'html'), null);
  assert.equal(teclar('<p| <b>', '>', 'html'), '<p>|</p> <b>');
  assert.equal(teclar('<p|<b>', '>', 'html'), '<p>|</p><b>');
});

test('tags: o fechamento à direita precisa ser o nome inteiro (</navigation> não conta)', () => {
  assert.equal(teclar('<nav|</navigation>', '>', 'html'), '<nav>|</nav></navigation>');
});

test('tags: </ dentro de um atributo entre aspas não completa', () => {
  assert.equal(teclar('<p><a title="x <|', '/', 'html'), null);
  assert.equal(teclar("<p><a title='1 > 0 <|", '/', 'html'), null);
  assert.equal(teclar('<p><a title="x">y <|', '/', 'html'), '<p><a title="x">y </a>|');
});

test('JSON digitado à mão: aspas não pulam a aspa que abre o próximo texto', () => {
  assert.equal(digitar('|', '["a", "b"]', 'json'), '["a", "b"]|');
  assert.equal(digitar('|', '{"a": "b"}', 'json'), '{"a": "b"}|');
  assert.equal(digitar('|', '{{Enter}"title": "Miau"', 'json'), '{\n  "title": "Miau"|\n}');
  assert.equal(teclar('["a", |"b"]', '"'), null);
  assert.equal(teclar('{"a": |"b"}', '"'), null);
  assert.equal(teclar('<a title=|"x">', '"', 'html'), null);
  assert.equal(teclar('"a\\"|"', '"'), '"a\\""|', 'aspa com barra não conta');
});

test('mesmo nome aninhado: o fechamento da direita é da tag de fora, então entra outro', () => {
  assert.equal(digitar('<div>|</div>', '<div>x</div>'), '<div><div>x</div>|</div>');
  assert.equal(digitar('<div>|</div>', '<div>x</'), '<div><div>x</div>|</div>');
  assert.equal(teclar('<div><div|</div>', '>', 'html'), '<div><div>|</div></div>', 'o <div> de dentro fecha sozinho');
  assert.equal(teclar('<div><div>x<|</div>', '/', 'html'), '<div><div>x</div>|</div>');
  assert.equal(teclar('<div>x<|</div><div>y</div>', '/', 'html'), '<div>x</div>|<div>y</div>', 'o </div> de depois é de outra');
  assert.equal(teclar('<div><div>x<|</div><div></div>', '/', 'html'), '<div><div>x</div>|</div><div></div>');
});

test('mesmo nome aninhado, na linha em branco: não usa o fechamento de fora', () => {
  assert.equal(digitar('<div>\n  <div>\n    |\n</div>', '</div>'), '<div>\n  <div>\n    </div>|\n</div>');
  assert.equal(digitar('<div>\n  <div>\n    |\n  </div>\n</div>', '</div>'), '<div>\n  <div>\n  </div>|\n</div>');
});

test('digitando: <div> duas vezes, conteúdo e os dois fechamentos à mão fica equilibrado', () => {
  const final = digitar('|', '<div><div>x</div></div>');
  assert.equal(final, '<div><div>x</div></div>|');
  const multi = digitar('|', '<div>{Enter}<div>{Enter}x{Enter}</div>{Enter}</div>');
  assert.deepEqual(tagsAbertas(multi.replace('|', '')), []);
  assert.equal((multi.match(/<\/div>/g) ?? []).length, 2);
});

// ---------- Casca ----------

/** Um textarea falso, com o que a casca usa. */
function textareaFalso(valor = '', cursor = valor.length) {
  const ouvintes = {};
  const atributos = {};
  const disparados = [];
  const ta = {
    id: 'campo-1', value: valor, selectionStart: cursor, selectionEnd: cursor, depois: [],
    addEventListener(tipo, f) { (ouvintes[tipo] ??= []).push(f); },
    dispatchEvent(ev) { disparados.push(ev.type); return true; },
    setSelectionRange(a, b) { this.selectionStart = a; this.selectionEnd = b; },
    setRangeText(texto, a, b) { this.value = this.value.slice(0, a) + texto + this.value.slice(b); },
    getAttribute: (k) => atributos[k] ?? null,
    setAttribute: (k, v) => { atributos[k] = String(v); },
    after(...nos) { this.depois.push(...nos); },
    parentNode: {},
  };
  return { ta, ouvintes, atributos, disparados };
}

function tecla(key, extra = {}) {
  return { key, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, isComposing: false,
    defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, getModifierState: () => false, ...extra };
}

/** document falso só para o el() criar o aviso. */
function comDocumento(f) {
  const antes = globalThis.document;
  globalThis.document = {
    createElement: (tag) => ({
      tag, filhos: [], atributos: {},
      setAttribute(k, v) { this.atributos[k] = v; },
      addEventListener() {},
      append(...f) { this.filhos.push(...f); },
    }),
  };
  try { return f(); } finally { globalThis.document = antes; }
}

/** Liga o editor com o document falso (o aviso é criado com el()). */
const ligar = (ta, modo) => comDocumento(() => ligarEditor(ta, { modo }));

const apertar = (ouvintes, ev) => { for (const f of ouvintes.keydown) f(ev); return ev; };

test('casca: isComposing e Unidentified não são interceptados', () => {
  const { ta, ouvintes } = textareaFalso('');
  ligar(ta, 'json');
  for (const ev of [tecla('{', { isComposing: true }), tecla('Unidentified'), tecla('Enter', { keyCode: 229 })]) {
    assert.equal(apertar(ouvintes, ev).defaultPrevented, false);
  }
  assert.equal(ta.value, '');
});

test('casca: Ctrl, Alt e Meta passam (atalhos do navegador)', () => {
  const { ta, ouvintes } = textareaFalso('{}', 1);
  ligar(ta, 'json');
  for (const extra of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }]) {
    assert.equal(apertar(ouvintes, tecla('Backspace', extra)).defaultPrevented, false);
  }
});

test('casca: aplica a ajuda, ajusta o cursor e dispara input', () => {
  const { ta, ouvintes, disparados } = textareaFalso('', 0);
  ligar(ta, 'json');
  const ev = apertar(ouvintes, tecla('{'));
  assert.equal(ev.defaultPrevented, true);
  assert.equal(ta.value, '{}');
  assert.deepEqual([ta.selectionStart, ta.selectionEnd], [1, 1]);
  assert.deepEqual(disparados, ['input']);
});

test('casca: só avançar o cursor não dispara input', () => {
  const { ta, ouvintes, disparados } = textareaFalso('{}', 1);
  ligar(ta, 'json');
  assert.equal(apertar(ouvintes, tecla('}')).defaultPrevented, true);
  assert.equal(ta.value, '{}');
  assert.equal(ta.selectionStart, 2);
  assert.deepEqual(disparados, []);
});

test('casca: Esc seguido de Tab não intercepta o Tab (nem com Shift)', () => {
  const { ta, ouvintes } = textareaFalso('a', 1);
  ligar(ta, 'html');
  assert.equal(apertar(ouvintes, tecla('Tab')).defaultPrevented, true, 'Tab recua');
  apertar(ouvintes, tecla('Escape'));
  assert.equal(apertar(ouvintes, tecla('Tab')).defaultPrevented, false, 'depois do Esc, sai');
  assert.equal(apertar(ouvintes, tecla('Tab')).defaultPrevented, true, 'de volta, o Tab recua de novo');
  apertar(ouvintes, tecla('Escape'));
  apertar(ouvintes, tecla('Shift', { shiftKey: true }));
  assert.equal(apertar(ouvintes, tecla('Tab', { shiftKey: true })).defaultPrevented, false, 'Esc, Shift+Tab sai para trás');
  apertar(ouvintes, tecla('Escape'));
  apertar(ouvintes, tecla('a'));
  assert.equal(apertar(ouvintes, tecla('Tab')).defaultPrevented, true, 'outra tecla depois do Esc cancela');
  apertar(ouvintes, tecla('Escape'));
  for (const f of ouvintes.blur) f({});
  assert.equal(apertar(ouvintes, tecla('Tab')).defaultPrevented, true, 'sair do campo cancela');
});

test('casca: aviso de teclado ligado por aria-describedby, somando aos ids que já existem', () => {
  comDocumento(() => {
    const { ta, atributos } = textareaFalso('');
    ta.setAttribute('aria-describedby', 'dica-1');
    const { aviso } = ligar(ta, 'html');
    assert.ok(aviso);
    assert.equal(aviso.atributos.id, 'campo-1-teclado');
    assert.deepEqual(aviso.filhos, [AVISO_TECLADO]);
    assert.equal(atributos['aria-describedby'], 'dica-1 campo-1-teclado');
    assert.deepEqual(ta.depois, [aviso]);
  });
  assert.equal(AVISO_TECLADO, 'Tab recua o texto. Para sair do campo com o teclado, aperte Esc e depois Tab.');
});

test('casca: nos cabeçalhos não há aviso e o Tab sai do campo', () => {
  const { ta, ouvintes, atributos } = textareaFalso('a', 1);
  const { aviso } = ligar(ta, 'cabecalhos');
  assert.equal(aviso, null);
  assert.equal(atributos['aria-describedby'], undefined);
  assert.equal(apertar(ouvintes, tecla('Tab')).defaultPrevented, false);
});

test('casca: usa execCommand(insertText) quando existe (mantém o desfazer)', () => {
  const { ta, ouvintes, disparados } = textareaFalso('<nav', 4);
  const chamadas = [];
  ta.ownerDocument = {
    execCommand(cmd, _ui, texto) {
      chamadas.push([cmd, texto, ta.selectionStart, ta.selectionEnd]);
      ta.value = ta.value.slice(0, ta.selectionStart) + texto + ta.value.slice(ta.selectionEnd);
      return true;
    },
  };
  ligar(ta, 'html');
  apertar(ouvintes, tecla('>'));
  assert.deepEqual(chamadas, [['insertText', '>', 4, 4], ['insertText', '</nav>', 5, 5]],
    'a tecla e o fechamento em dois passos: o primeiro Ctrl+Z tira só o fechamento');
  assert.equal(ta.value, '<nav></nav>');
  assert.equal(ta.selectionStart, 5);
  assert.deepEqual(disparados, [], 'o próprio execCommand dispara o input');
});

test('casca: depois do </ completado, digitar o resto (p, Shift, >) não vira texto', () => {
  const { ta, ouvintes } = textareaFalso('<p>x<', 5);
  ligar(ta, 'html');
  for (const k of ['/', 'p', 'Shift', '>']) apertar(ouvintes, tecla(k));
  assert.equal(ta.value, '<p>x</p>');
  assert.equal(ta.selectionStart, 8);
});

test('casca: clicar no campo solta o "Esc" e esquece o eco', () => {
  const { ta, ouvintes } = textareaFalso('<p>x<', 5);
  ligar(ta, 'html');
  apertar(ouvintes, tecla('/'));
  for (const f of ouvintes.pointerdown) f({});
  assert.equal(apertar(ouvintes, tecla('p')).defaultPrevented, false, 'depois do clique, o p é do navegador');
  apertar(ouvintes, tecla('Escape'));
  for (const f of ouvintes.pointerdown) f({});
  assert.equal(apertar(ouvintes, tecla('Tab')).defaultPrevented, true, 'o clique cancela o Esc');
});

test('casca: Shift+Tab sem recuo para tirar não é interceptado', () => {
  const { ta, ouvintes } = textareaFalso('a', 1);
  ligar(ta, 'json');
  assert.equal(apertar(ouvintes, tecla('Tab', { shiftKey: true })).defaultPrevented, false);
});

test('casca: campo sem id ganha um, para o aviso ter id próprio', () => {
  comDocumento(() => {
    const { ta, atributos } = textareaFalso('');
    ta.id = '';
    const { aviso } = ligarEditor(ta, { modo: 'json' });
    assert.ok(ta.id, 'o campo ganhou id');
    assert.equal(aviso.atributos.id, `${ta.id}-teclado`);
    assert.equal(atributos['aria-describedby'], `${ta.id}-teclado`);
  });
});

test('somarDescricao e tirarDescricao: mexem só no id pedido', () => {
  const atributos = {};
  const campo = {
    getAttribute: (k) => atributos[k] ?? null,
    setAttribute: (k, v) => { atributos[k] = v; },
    removeAttribute: (k) => { delete atributos[k]; },
  };
  somarDescricao(campo, 'c-teclado');
  somarDescricao(campo, 'c-teclado');
  assert.equal(atributos['aria-describedby'], 'c-teclado', 'sem repetir');
  somarDescricao(campo, 'c-erro', { primeiro: true });
  assert.equal(atributos['aria-describedby'], 'c-erro c-teclado', 'o erro vem antes do aviso');
  tirarDescricao(campo, 'c-erro');
  assert.equal(atributos['aria-describedby'], 'c-teclado', 'o ciclo do erro mantém o aviso');
  tirarDescricao(campo, 'nada');
  assert.equal(atributos['aria-describedby'], 'c-teclado');
  tirarDescricao(campo, 'c-teclado');
  assert.equal('aria-describedby' in atributos, false, 'vazio: o atributo sai');
});

test('tela.js: o erro do campo entra antes do aviso e sai sem levar o aviso', () => {
  const tela = ler('js/tela.js');
  assert.match(tela, /somarDescricao\(alvo, idErro, \{ primeiro: true \}\)/);
  assert.match(tela, /tirarDescricao\(campos\[campo\], msg\.id\)/);
});

test('casca: o engolido volta como texto quando a próxima letra é outra', () => {
  const { ta, ouvintes } = textareaFalso('<b>x<', 5);
  ligar(ta, 'html');
  for (const k of ['/', 'b', 'o']) apertar(ouvintes, tecla(k));
  assert.equal(ta.value, '<b>x</b>bo');
  assert.equal(ta.selectionStart, 10);
});

// ---------- Ligação e versão ----------

test('ligação: os três campos usam o editor com o modo certo', () => {
  const tela = ler('js/tela.js');
  assert.match(tela, /ligarEditor\(campos\.cabecalhos, \{ modo: 'cabecalhos' \}\)/);
  assert.match(tela, /ligarEditor\(campos\.corpo, \{ modo: 'json' \}\)/);
  assert.match(ler('js/fases/codigo.js'), /ligarEditor\(caixa, \{ modo: 'html' \}\)/);
});

test('versão 1.2.0: package.json e import map com js/editor.js', () => {
  assert.equal(JSON.parse(ler('package.json')).version, '1.2.0');
  const html = ler('index.html');
  assert.ok(html.includes('"./js/editor.js": "./js/editor.js?v=1.2.0"'));
  assert.ok(html.includes('<script type="module" src="js/main.js?v=1.2.0"></script>'));
  assert.doesNotMatch(html, /v=1\.1\.0/);
  assert.ok(ler('estudos.html').includes('js/estudos.js?v=1.2.0'));
  assert.match(ler('CHANGELOG.md'), /## \[1\.2\.0\] - 2026-12-03[\s\S]*## \[1\.1\.0\]/);
});
