import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SKINS, GRADE, pixelsDaSkin, desenharSkin, pixelsDoGatoHacker, desenharGatoHacker } from '../js/skins.js';

const HEX = /^#[0-9a-f]{6}$/i;

test('são 6 skins com ids únicos, nome e descrição', () => {
  assert.equal(SKINS.length, 6);
  assert.equal(new Set(SKINS.map((s) => s.id)).size, 6);
  for (const s of SKINS) {
    assert.ok(typeof s.id === 'string' && s.id, 'id');
    assert.ok(typeof s.nome === 'string' && s.nome, `nome de ${s.id}`);
    assert.ok(typeof s.descricao === 'string' && s.descricao, `descrição de ${s.id}`);
    assert.ok(s.cores && typeof s.cores === 'object', `cores de ${s.id}`);
  }
});

test('pelo menos 3 têm acessório, entre eles chapéu, óculos e headset', () => {
  const acessorios = SKINS.map((s) => s.acessorio).filter(Boolean);
  assert.ok(acessorios.length >= 3);
  for (const a of ['chapeu', 'oculos', 'headset']) assert.ok(acessorios.includes(a), a);
});

test('as cores de pelo são diferentes entre as skins', () => {
  assert.equal(new Set(SKINS.map((s) => s.cores.pelo.toLowerCase())).size, 6);
});

for (const digitando of [false, true]) {
  test(`pixelsDaSkin${digitando ? ' digitando' : ''}: dentro da grade, cores hex, sem pixel repetido`, () => {
    for (const s of SKINS) {
      const px = pixelsDaSkin(s, { digitando });
      assert.ok(px.length > 50, `${s.id} tem pixels`);
      const vistos = new Set();
      for (const { x, y, cor } of px) {
        assert.ok(Number.isInteger(x) && x >= 0 && x < GRADE, `${s.id}: x=${x}`);
        assert.ok(Number.isInteger(y) && y >= 0 && y < GRADE, `${s.id}: y=${y}`);
        assert.match(cor, HEX, `${s.id}: cor ${cor}`);
        assert.ok(!vistos.has(`${x},${y}`), `${s.id}: pixel ${x},${y} repetido`);
        vistos.add(`${x},${y}`);
      }
    }
  });
}

test('skins diferentes geram pixels diferentes', () => {
  const desenhos = SKINS.map((s) => JSON.stringify(pixelsDaSkin(s)));
  assert.equal(new Set(desenhos).size, SKINS.length);
});

test('digitando: muda o desenho e marca as patas esquerda e direita', () => {
  for (const s of SKINS) {
    const px = pixelsDaSkin(s, { digitando: true });
    assert.notDeepEqual(px, pixelsDaSkin(s));
    assert.ok(px.some((p) => p.classe === 'pata-esq'), `${s.id}: pata esquerda`);
    assert.ok(px.some((p) => p.classe === 'pata-dir'), `${s.id}: pata direita`);
  }
});

test('digitando: o contorno da pata anda junto com a pata', () => {
  for (const s of SKINS) {
    const px = pixelsDaSkin(s, { digitando: true });
    for (const [x0, classe] of [[2, 'pata-esq'], [18, 'pata-dir']]) {
      const pata = px.filter((p) => p.x >= x0 && p.x <= x0 + 3 && p.y >= 19 && p.y <= 21);
      assert.equal(pata.length, 12, `${s.id}: ${classe} tem 4x3 pixels`);
      for (const p of pata) assert.equal(p.classe, classe, `${s.id}: (${p.x},${p.y}) sem ${classe}`);
      assert.ok(pata.some((p) => p.cor === s.cores.contorno), `${s.id}: ${classe} tem contorno`);
    }
  }
});

test('pixelsDaSkin é puro e não muta a skin', () => {
  const s = SKINS[0];
  const antes = JSON.stringify(s);
  assert.deepEqual(pixelsDaSkin(s), pixelsDaSkin(s));
  assert.equal(JSON.stringify(s), antes);
});

test('desenharSkin existe (só roda no navegador)', () => {
  assert.equal(typeof desenharSkin, 'function');
});

test('gato hacker: pixel art própria na grade, de headset, diferente das skins', () => {
  const px = pixelsDoGatoHacker();
  assert.ok(px.length > 50);
  const vistos = new Set();
  for (const { x, y, cor } of px) {
    assert.ok(Number.isInteger(x) && x >= 0 && x < GRADE);
    assert.ok(Number.isInteger(y) && y >= 0 && y < GRADE);
    assert.match(cor, HEX);
    assert.ok(!vistos.has(`${x},${y}`));
    vistos.add(`${x},${y}`);
  }
  // as conchas do headset nas laterais da cabeça
  assert.ok(px.some((p) => p.x === 0 && p.y === 10) && px.some((p) => p.x === 23 && p.y === 10), 'headset');
  for (const s of SKINS) assert.notDeepEqual(px, pixelsDaSkin(s));
});

test('desenharGatoHacker: devolve um <svg> escondido do leitor de tela', () => {
  const criados = [];
  const no = (tag) => {
    const n = { tag, attrs: {}, filhos: [], style: { setProperty() {} },
      setAttribute(k, v) { n.attrs[k] = v; }, append(...f) { n.filhos.push(...f); } };
    criados.push(n);
    return n;
  };
  const antes = globalThis.document;
  globalThis.document = { createElementNS: (_ns, tag) => no(tag) };
  try {
    const svg = desenharGatoHacker({ tamanho: 20 });
    assert.equal(svg.tag, 'svg');
    assert.equal(svg.attrs['aria-hidden'], 'true');
    assert.equal(svg.attrs.width, '20');
    assert.equal(svg.attrs.role, undefined);
    assert.ok(svg.filhos.some((f) => f.tag === 'rect'));
  } finally {
    globalThis.document = antes;
  }
});
