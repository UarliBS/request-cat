import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TAGS } from '../js/trilhas/tags.js';
import { arvoreDe, conferirCodigo } from '../js/fases/arvore.js';
import { SECOES_ESTUDO } from '../js/estudos.js';
import { semResposta, PROIBIDAS } from './regras.js';

// Oficina de Tags: o conteúdo das 11 fases. O DOMParser só existe no navegador,
// então aqui o HTML vira uma árvore montada à mão: um leitor de HTML bem
// pequeno, que só entende o HTML simples das soluções e dos códigos iniciais
// (tags, atributos com ou sem valor, tags vazias como <img> e texto).

const VAZIAS = new Set(['img', 'input', 'br', 'hr', 'meta', 'link', 'source', 'track', 'col', 'area', 'wbr']);

/** Nó falso com a forma de um elemento do DOM. */
function noFalso(tagName, attributes = []) {
  return { tagName, attributes, children: [], partes: [], get textContent() {
    return this.partes.map((p) => (typeof p === 'string' ? p : p.textContent)).join('');
  } };
}

/** HTML simples → nó falso de <html> com <head> vazio e o trecho no <body>, como faz o DOMParser. */
function ler(html) {
  const body = noFalso('BODY');
  const raiz = noFalso('HTML');
  const head = noFalso('HEAD');
  raiz.children.push(head, body);
  raiz.partes.push(head, body);
  const pilha = [body];
  const re = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^\s=>/]+(?:\s*=\s*"[^"]*")?)*)\s*\/?>|([^<]+)/g;
  for (const m of html.matchAll(re)) {
    const atual = pilha[pilha.length - 1];
    if (m[4] !== undefined) { atual.partes.push(m[4]); continue; }
    const tag = m[2].toUpperCase();
    if (m[1]) {
      const i = pilha.map((n) => n.tagName).lastIndexOf(tag);
      if (i > 0) pilha.length = i;
      continue;
    }
    const attrs = [...m[3].matchAll(/([^\s=>/]+)(?:\s*=\s*"([^"]*)")?/g)].map(([, name, value]) => ({ name, value: value ?? '' }));
    const novo = noFalso(tag, attrs);
    atual.children.push(novo);
    atual.partes.push(novo);
    if (!VAZIAS.has(tag.toLowerCase())) pilha.push(novo);
  }
  return arvoreDe(raiz);
}

const fase = (id) => {
  const f = TAGS.fases.find((x) => x.id === id);
  assert.ok(f, `fase ${id}`);
  return f;
};
const faltando = (id, html) => conferirCodigo(fase(id), ler(html)).faltando;

const IDS = ['tag-nav', 'tag-main', 'tag-article', 'tag-esqueleto', 'tag-div-soup',
  'tag-label', 'tag-tipo-data', 'tag-fieldset', 'tag-alt', 'tag-figure', 'tag-video'];
const CONSERTAR = ['tag-div-soup', 'tag-fieldset', 'tag-alt'];
const ESTUDO_DO_NIVEL = { 1: 'semantica', 2: 'formularios', 3: 'multimidia' };

test('o leitor de teste monta a árvore como o DOMParser', () => {
  const a = ler('<p class="x">Oi <b>gato</b></p><img src="a.png" alt=""><input required>');
  assert.equal(a.tag, 'html');
  assert.deepEqual(a.filhos.map((f) => f.tag), ['head', 'body']);
  const [p, img, input] = a.filhos[1].filhos;
  assert.equal(p.texto, 'Oi gato');
  assert.deepEqual(p.atributos, { class: 'x' });
  assert.equal(p.filhos[0].tag, 'b');
  assert.deepEqual(img.atributos, { src: 'a.png', alt: '' });
  assert.deepEqual(input.atributos, { required: '' });
});

test('Oficina de Tags: id, nome, níveis e as 11 fases na ordem da spec', () => {
  assert.equal(TAGS.id, 'tags');
  assert.equal(TAGS.nome, 'Oficina de Tags');
  assert.deepEqual(TAGS.niveis, { 1: 'Nível 1 · Estrutura', 2: 'Nível 2 · Formulários', 3: 'Nível 3 · Multimídia' });
  assert.deepEqual(TAGS.fases.map((f) => f.id), IDS);
  assert.deepEqual(TAGS.fases.map((f) => f.nivel), [1, 1, 1, 1, 1, 2, 2, 2, 3, 3, 3]);
  assert.deepEqual(TAGS.fases.map((f) => f.tipo), ['escolha', 'escolha', 'escolha', 'codigo', 'codigo',
    'codigo', 'escolha', 'codigo', 'codigo', 'codigo', 'codigo']);
});

test('as respostas das escolhas são as da spec', () => {
  assert.equal(fase('tag-nav').resposta, 'nav');
  assert.equal(fase('tag-main').resposta, 'main');
  assert.equal(fase('tag-article').resposta, 'article');
  assert.equal(fase('tag-tipo-data').resposta, 'date');
});

for (const f of TAGS.fases) {
  test(`${f.id}: campos comuns, para iniciantes`, () => {
    for (const campo of ['titulo', 'objetivo', 'cenario', 'selo']) {
      assert.ok(typeof f[campo] === 'string' && f[campo].trim() !== '', campo);
    }
    assert.equal(f.dicas.length, 3, '3 dicas');
    assert.ok(Array.isArray(f.passoAPasso) && f.passoAPasso.length >= 2, 'passo a passo');
    assert.ok(Array.isArray(f.saibaMais) && f.saibaMais.length >= 2 && f.saibaMais.length <= 3, 'saibaMais com 2 ou 3 parágrafos');
    assert.ok(f.selo.length <= 7, `selo curto para caber no nó: ${f.selo}`);
    assert.equal(f.estudo, ESTUDO_DO_NIVEL[f.nivel], 'estudo do nível');
    assert.ok(SECOES_ESTUDO.includes(f.estudo), `estudo ${f.estudo}`);
  });

  test(`${f.id}: dicas e saibaMais não entregam a resposta`, () => {
    assert.ok((PROIBIDAS[f.id] ?? []).length > 0, 'a fase tem palavras proibidas');
    for (const t of [...f.dicas, ...f.saibaMais]) assert.deepEqual(semResposta(t, f), []);
  });

  test(`${f.id}: textos sem "provoque" e imagens só do http.cat`, () => {
    const textos = [f.titulo, f.objetivo, f.cenario, f.pergunta ?? '', f.rotulo ?? '', ...f.dicas, ...f.passoAPasso,
      ...f.saibaMais, f.inicial ?? '', f.solucao ?? '', ...(f.opcoes ?? []).flatMap((o) => [o.texto, o.explicacao])];
    for (const t of textos) {
      assert.doesNotMatch(t, /provoque|provocou/i);
      for (const [src] of t.matchAll(/https?:\/\/[^\s"<>]+/g)) {
        assert.match(src, /^https:\/\/http\.cat\/\d{3}$/, `imagem fora do http.cat: ${src}`);
      }
    }
  });
}

for (const f of TAGS.fases.filter((x) => x.tipo === 'codigo')) {
  test(`${f.id}: o passo a passo mostra a solução, e ela passa em todas as regras`, () => {
    assert.ok(typeof f.solucao === 'string' && f.solucao.includes('<'), 'solucao');
    assert.ok(f.passoAPasso.some((p) => p.includes(f.solucao)), 'o passo a passo traz a solução inteira');
    assert.deepEqual(conferirCodigo(f, ler(f.solucao)), { acerto: true, faltando: [] });
  });

  test(`${f.id}: a caixa vazia não passa`, () => {
    assert.ok(conferirCodigo(f, ler('')).faltando.length > 0);
  });
}

for (const id of CONSERTAR) {
  test(`${id} (consertar): o código inicial falha em pelo menos uma regra`, () => {
    const f = fase(id);
    assert.ok(typeof f.inicial === 'string' && f.inicial.trim() !== '', 'inicial');
    assert.ok(conferirCodigo(f, ler(f.inicial)).faltando.length > 0);
  });
}

test('só as fases de consertar abrem com código', () => {
  for (const f of TAGS.fases.filter((x) => x.tipo === 'codigo')) {
    assert.equal(typeof f.inicial === 'string', CONSERTAR.includes(f.id), f.id);
  }
});

// ---------- As regras, caso a caso ----------

test('tag-esqueleto: dois main, ou h1 fora do header, não passam', () => {
  assert.equal(faltando('tag-esqueleto', '<header><h1>Oi</h1></header><nav></nav><main></main><main></main><footer></footer>').length, 1);
  assert.equal(faltando('tag-esqueleto', '<h1>Oi</h1><header></header><nav></nav><main></main><footer></footer>').length, 1);
  assert.equal(faltando('tag-esqueleto', '<header><h1></h1></header><nav></nav><main></main><footer></footer>').length, 1, 'h1 sem texto');
  assert.deepEqual(faltando('tag-esqueleto', '<header><h1>Oi</h1><nav><a href="#a">A</a></nav></header><main></main><footer></footer>'), [],
    'o nav dentro do header também vale');
});

test('tag-div-soup: sobrou uma div com a classe antiga', () => {
  const quase = '<header><h1>Blog</h1></header><nav><a href="#p">Posts</a></nav><main><p>Oi</p></main><div class="rodape"><p>Fim</p></div>';
  assert.equal(faltando('tag-div-soup', quase).length, 2, 'falta o footer e sobrou a div.rodape');
  assert.deepEqual(faltando('tag-div-soup', quase.replace('<div class="rodape">', '<footer class="rodape">').replace('</div>', '</footer>')), []);
});

test('tag-label: o for precisa ser igual ao id, e o campo precisa ser email e obrigatório', () => {
  const certo = '<label for="email">E-mail</label><input type="email" id="email" required>';
  assert.deepEqual(faltando('tag-label', certo), []);
  assert.equal(faltando('tag-label', certo.replace('for="email"', 'for="mail"')).length, 1);
  assert.equal(faltando('tag-label', certo.replace(' required', '')).length, 1);
  assert.ok(faltando('tag-label', certo.replace('type="email"', 'type="text"')).length > 0);
  assert.equal(faltando('tag-label', '<label for="email"></label><input type="email" id="email" required>').length, 1, 'label sem texto');
  assert.deepEqual(faltando('tag-label', '<label for="e">E-mail</label><input type="EMAIL" id="e" required>'), [], 'type em maiúsculas vale');
});

test('tag-fieldset: label em volta do rádio também vale; legend tem de abrir o fieldset', () => {
  const embrulhado = '<fieldset><legend>Petisco?</legend><label><input type="radio" name="p" value="a"> Peixe</label>'
    + '<label><input type="radio" name="p" value="b"> Frango</label><label><input type="radio" name="p" value="c"> Sachê</label></fieldset>';
  assert.deepEqual(faltando('tag-fieldset', embrulhado), []);
  assert.equal(faltando('tag-fieldset', embrulhado.replace('<legend>Petisco?</legend>', '')).length, 1);
  assert.equal(faltando('tag-fieldset', embrulhado.replace('name="p" value="c"', 'name="q" value="c"')).length, 1, 'name diferente');
  const umFora = `${embrulhado}<label><input type="radio" name="p" value="d"> Atum</label>`;
  assert.equal(faltando('tag-fieldset', umFora).length, 1, 'um rádio ficou fora do fieldset');
  const semRotulo = embrulhado.replace('<label><input type="radio" name="p" value="b"> Frango</label>', '<input type="radio" name="p" value="b"> Frango');
  assert.equal(faltando('tag-fieldset', semRotulo).length, 1);
});

test('tag-alt: foto com alt vazio não passa; o enfeite pode ter alt vazio', () => {
  const f = fase('tag-alt');
  const certo = f.solucao;
  assert.match(certo, /class="enfeite"[^>]*alt=""|alt=""[^>]*class="enfeite"/, 'a solução ensina o alt vazio no enfeite');
  const fotoVazia = certo.replace(/alt="[^"]+"/, 'alt=""');
  assert.equal(conferirCodigo(f, ler(fotoVazia)).faltando.length, 1);
  assert.ok(conferirCodigo(f, ler(certo.replace(/<img[^>]*>/, ''))).faltando.length > 0, 'apagar uma imagem não vale');
});

test('tag-figure: a img e a legenda têm de estar dentro do figure', () => {
  assert.deepEqual(faltando('tag-figure', '<figure><img src="a.png" alt="Gato"><figcaption>Legenda</figcaption></figure>'), []);
  assert.equal(faltando('tag-figure', '<img src="a.png" alt="Gato"><figure><figcaption>Legenda</figcaption></figure>').length, 3);
  assert.equal(faltando('tag-figure', '<figure><img src="a.png" alt="Gato"></figure><figure><figcaption>Legenda</figcaption></figure>').length, 1);
  assert.equal(faltando('tag-figure', '<figure><img src="a.png" alt="Gato"><figcaption></figcaption></figure>').length, 1);
});

test('tag-video: sem controls, ou com a track de outro tipo, não passa; source também vale', () => {
  const certo = '<video src="gato.mp4" controls><track kind="captions" src="leg.vtt" srclang="pt-BR"></video>';
  assert.deepEqual(faltando('tag-video', certo), []);
  assert.equal(faltando('tag-video', certo.replace(' controls', '')).length, 1);
  assert.equal(faltando('tag-video', certo.replace('captions', 'chapters')).length, 1);
  assert.deepEqual(faltando('tag-video', '<video controls><source src="g.mp4" type="video/mp4"><track kind="captions" src="l.vtt"></video>'), []);
  assert.ok(faltando('tag-video', '<video controls></video><track kind="captions" src="l.vtt">').length > 0, 'track fora do video');
});
