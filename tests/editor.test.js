// Ajudas de edição dos campos de código (js/editor.js): o núcleo puro e a casca
// com um textarea e eventos falsos. Nos ajudantes, `|` marca o cursor e «…» a seleção.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { aoTeclar, tagsAbertas, TAGS_VAZIAS, ligarEditor, AVISO_TECLADO } from '../js/editor.js';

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
  assert.equal(teclar('a|', 'Tab', 'json', true), 'a|');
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
  assert.deepEqual(chamadas, [['insertText', '></nav>', 4, 4]], 'só o trecho que mudou');
  assert.equal(ta.value, '<nav></nav>');
  assert.equal(ta.selectionStart, 5);
  assert.deepEqual(disparados, [], 'o próprio execCommand dispara o input');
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
