import { test } from 'node:test';
import assert from 'node:assert/strict';
import { arvoreDe, todos, primeiro, temAtributo, dentroDe, porId, conferirCodigo } from '../js/fases/arvore.js';

// Nó falso com a mesma forma de um elemento do DOM: tagName (maiúsculo, como
// no HTML), attributes (lista de { name, value }), childNodes (com nós de
// texto no meio) e textContent calculado dos filhos.
function no(tagName, attrs = {}, ...filhos) {
  const childNodes = filhos.map((f) => (typeof f === 'string' ? { nodeType: 3, textContent: f } : f));
  return {
    nodeType: 1,
    tagName,
    attributes: Object.entries(attrs).map(([name, value]) => ({ name, value })),
    childNodes,
    get children() { return childNodes.filter((c) => c.nodeType === 1); },
    get textContent() { return childNodes.map((c) => c.textContent).join(''); },
  };
}

const pagina = () => no('HTML', {},
  no('HEAD', {}),
  no('BODY', {},
    no('HEADER', {}, '\n  ', no('H1', {}, '  Miau  '), '\n'),
    no('NAV', { 'aria-label': 'Principal' }, no('A', { href: '#' }, 'Início')),
    no('MAIN', { id: 'conteudo' },
      no('FORM', {},
        no('LABEL', { for: 'email' }, 'E-mail'),
        no('INPUT', { id: 'email', type: 'email', required: '' }))),
    no('FOOTER', {}, 'Rodapé')));

test('arvoreDe converte um nó aninhado em { tag, atributos, filhos, texto }', () => {
  const a = arvoreDe(no('DIV', { class: 'topo' }, ' oi ', no('P', {}, 'um'), ' ', no('SPAN', {}, 'dois')));
  assert.equal(a.tag, 'div');
  assert.deepEqual(a.atributos, { class: 'topo' });
  assert.equal(a.filhos.length, 2, 'só elementos viram filhos');
  assert.deepEqual(a.filhos.map((f) => f.tag), ['p', 'span']);
  assert.equal(a.texto, 'oi um dois');
  assert.deepEqual(a.filhos[0], { tag: 'p', atributos: {}, filhos: [], texto: 'um' });
});

test('arvoreDe aceita atributos como objeto e nó sem nada', () => {
  assert.deepEqual(arvoreDe({ tagName: 'IMG', attributes: { alt: '' } }),
    { tag: 'img', atributos: { alt: '' }, filhos: [], texto: '' });
  assert.deepEqual(arvoreDe(null), { tag: '', atributos: {}, filhos: [], texto: '' });
  assert.deepEqual(arvoreDe({}), { tag: '', atributos: {}, filhos: [], texto: '' });
});

test('arvoreDe aguenta uma árvore muito funda sem estourar a pilha', () => {
  let raiz = { tagName: 'B', children: [], textContent: 'fim' };
  for (let i = 0; i < 20000; i++) raiz = { tagName: 'I', children: [raiz], textContent: 'fim' };
  const a = arvoreDe(raiz);
  assert.equal(a.tag, 'i');
  assert.equal(todos(a, 'b').length, 1);
});

test('todos, primeiro e porId acham nós em qualquer profundidade, na ordem do documento', () => {
  const a = arvoreDe(pagina());
  assert.deepEqual(todos(a, 'h1').map((n) => n.texto), ['Miau']);
  assert.equal(todos(a, 'section').length, 0);
  assert.equal(todos(a, 'HTML').length, 1, 'a tag é comparada em minúsculas');
  assert.equal(primeiro(a, 'input').atributos.type, 'email');
  assert.equal(primeiro(a, 'video'), null);
  assert.equal(porId(a, 'email').tag, 'input');
  assert.equal(porId(a, 'conteudo').tag, 'main');
  assert.equal(porId(a, 'nada'), null);
});

test('temAtributo vale para atributo vazio e nunca lança com nó ausente', () => {
  const input = primeiro(arvoreDe(pagina()), 'input');
  assert.equal(temAtributo(input, 'required'), true);
  assert.equal(temAtributo(input, 'disabled'), false);
  assert.equal(temAtributo(null, 'alt'), false);
  assert.equal(temAtributo({ tag: 'p', atributos: {} }, 'toString'), false, 'nada herdado do Object');
});

test('dentroDe confere descendente (não só filho direto)', () => {
  const a = arvoreDe(pagina());
  assert.equal(dentroDe(a, 'h1', 'header'), true);
  assert.equal(dentroDe(a, 'input', 'main'), true, 'neto também vale');
  assert.equal(dentroDe(a, 'h1', 'footer'), false);
  assert.equal(dentroDe(a, 'nav', 'nav'), false, 'o próprio nó não está dentro de si');
});

const faseExemplo = {
  regras: [
    { descricao: 'Tem um <header> com um <h1> dentro.', conferir: (a) => dentroDe(a, 'h1', 'header') },
    { descricao: 'Tem um <nav>.', conferir: (a) => primeiro(a, 'nav') !== null },
    { descricao: 'Tem um <aside>.', conferir: (a) => primeiro(a, 'aside') !== null },
    { descricao: 'Regra quebrada.', conferir: (a) => a.naoExiste.mesmo },
  ],
};

test('conferirCodigo lista só as regras que falharam (regra que lança conta como falha)', () => {
  const r = conferirCodigo(faseExemplo, arvoreDe(pagina()));
  assert.equal(r.acerto, false);
  assert.deepEqual(r.faltando, ['Tem um <aside>.', 'Regra quebrada.']);
});

test('conferirCodigo dá acerto quando todas passam', () => {
  const fase = { regras: faseExemplo.regras.slice(0, 2) };
  assert.deepEqual(conferirCodigo(fase, arvoreDe(pagina())), { acerto: true, faltando: [] });
});

test('conferirCodigo com árvore vazia ou ausente não lança', () => {
  const fase = { regras: faseExemplo.regras.slice(0, 3) };
  for (const vazia of [arvoreDe(null), null, undefined, arvoreDe(no('HTML', {}, no('HEAD'), no('BODY')))]) {
    const r = conferirCodigo(fase, vazia);
    assert.equal(r.acerto, false);
    assert.equal(r.faltando.length, 3);
  }
  assert.deepEqual(conferirCodigo({}, null), { acerto: true, faltando: [] }, 'fase sem regras');
});
