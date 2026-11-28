import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAVE, carregarProgresso, salvarProgresso, registrarAcerto, registrarTeoria, nivelLiberado,
} from '../js/progresso.js';

const vazio = () => ({ concluidos: {}, teoriaVista: [], xp: 0, som: false });
const falso = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v) };
};

test('ida e volta preserva o objeto', () => {
  const s = falso();
  const p = { concluidos: { 200: 3 }, teoriaVista: ['418'], xp: 35, som: true };
  salvarProgresso(p, s);
  assert.deepEqual(carregarProgresso(s), p);
  assert.ok(CHAVE);
});

test('getItem que lança devolve o padrão', () => {
  assert.deepEqual(carregarProgresso({ getItem() { throw new Error('x'); } }), vazio());
});

test('JSON quebrado devolve o padrão', () => {
  assert.deepEqual(carregarProgresso({ getItem: () => '{quebrado' }), vazio());
});

test('storage ausente ou JSON de forma errada devolve o padrão', () => {
  assert.deepEqual(carregarProgresso(null), vazio());
  assert.deepEqual(carregarProgresso({ getItem: () => 'null' }), vazio());
  assert.deepEqual(carregarProgresso({ getItem: () => '{"xp":5}' }), { ...vazio(), xp: 5 });
});

test('setItem que lança não propaga', () => {
  assert.doesNotThrow(() => salvarProgresso(vazio(), { setItem() { throw new Error('x'); } }));
  assert.doesNotThrow(() => salvarProgresso(vazio(), null));
});

test('registrarAcerto guarda a melhor nota e não muta', () => {
  const p0 = vazio();
  const a = registrarAcerto(p0, '200', 'dicas');
  assert.equal(a.estrelas, 2);
  assert.equal(a.xpGanho, 20);
  assert.deepEqual(p0, vazio());
  const b = registrarAcerto(a.progresso, '200', 'sem');
  assert.equal(b.estrelas, 3);
  assert.equal(b.xpGanho, 10);
  assert.equal(b.melhor, 3);
  const c = registrarAcerto(b.progresso, '200', 'passo');
  // estrelas = as desta tentativa; melhor = o recorde que fica salvo.
  assert.equal(c.estrelas, 1);
  assert.equal(c.melhor, 3);
  assert.equal(c.progresso.concluidos['200'], 3);
  assert.equal(c.xpGanho, 0);
  assert.equal(c.progresso.xp, 30);
});

test('registrarTeoria dá XP só na primeira vez', () => {
  const a = registrarTeoria(vazio(), '418');
  assert.equal(a.xpGanho, 5);
  assert.deepEqual(a.progresso.teoriaVista, ['418']);
  const b = registrarTeoria(a.progresso, '418');
  assert.equal(b.xpGanho, 0);
  assert.deepEqual(b.progresso.teoriaVista, ['418']);
});

test('nivelLiberado', () => {
  assert.equal(nivelLiberado(vazio(), 1), true);
  const p = (ids) => ({ ...vazio(), concluidos: Object.fromEntries(ids.map((i) => [i, 1])) });
  assert.equal(nivelLiberado(p(['200', '404']), 2), false);
  assert.equal(nivelLiberado(p(['200', '404', '201']), 2), true);
  assert.equal(nivelLiberado(p(['200', '404', '201']), 3), false);
  assert.equal(nivelLiberado(p(['200', '404', '201', '405', '401']), 3), false);
  assert.equal(nivelLiberado(p(['200', '404', '201', '405', '401', '302']), 3), true);
});

test('localStorage global que lança no acesso não quebra', (t) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() { throw new Error('SecurityError'); },
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  });
  assert.deepEqual(carregarProgresso(), vazio());
  assert.doesNotThrow(() => salvarProgresso(vazio()));
});
