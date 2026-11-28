import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAVE, carregarProgresso, salvarProgresso, registrarAcerto, registrarTeoria, nivelLiberado, definirPerfil,
  reiniciarProgresso,
} from '../js/progresso.js';
import { SKINS } from '../js/skins.js';

const vazio = () => ({ concluidos: {}, teoriaVista: [], xp: 0, som: false, resolvidos: {}, apelido: null, skin: null });
const falso = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v) };
};

test('ida e volta preserva o objeto', () => {
  const s = falso();
  const p = {
    concluidos: { 200: 3 }, teoriaVista: ['418'], xp: 35, som: true, apelido: 'Miau', skin: SKINS[1].id,
    resolvidos: { 200: { metodo: 'GET', url: 'https://httpbin.org/get', cabecalhosTexto: '', corpo: '' } },
  };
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

const pedidoA = { metodo: 'GET', url: 'https://httpbin.org/status/200', cabecalhosTexto: '', corpo: '' };
const pedidoB = { metodo: 'POST', url: 'https://httpbin.org/post', cabecalhosTexto: 'Content-Type: application/json', corpo: '{"a":1}' };

test('a primeira conclusão dá XP, guarda as estrelas e o pedido, e não muta', () => {
  const p0 = vazio();
  const a = registrarAcerto(p0, '200', 'dicas', pedidoA);
  assert.equal(a.estrelas, 2);
  assert.equal(a.melhor, 2);
  assert.equal(a.xpGanho, 20);
  assert.equal(a.repeticao, false);
  assert.equal(a.progresso.xp, 20);
  assert.equal(a.progresso.concluidos['200'], 2);
  assert.deepEqual(a.progresso.resolvidos['200'], pedidoA);
  assert.deepEqual(p0, vazio());
});

test('refazer com 3★ depois de 1★ dá 0 XP e mantém as estrelas salvas', () => {
  const a = registrarAcerto(vazio(), '200', 'passo', pedidoA);
  const b = registrarAcerto(a.progresso, '200', 'sem', pedidoB);
  assert.equal(b.xpGanho, 0);
  assert.equal(b.repeticao, true);
  assert.equal(b.estrelas, 3); // as desta tentativa
  assert.equal(b.melhor, 1);
  assert.equal(b.progresso.concluidos['200'], 1);
  assert.equal(b.progresso.xp, 10);
  // O pedido salvo passa a ser o último que acertou.
  assert.deepEqual(b.progresso.resolvidos['200'], pedidoB);
  assert.deepEqual(a.progresso.resolvidos['200'], pedidoA);
});

test('registrarAcerto aceita progresso antigo sem resolvidos e pedido ausente', () => {
  const antigo = { concluidos: {}, teoriaVista: [], xp: 0, som: false };
  const r = registrarAcerto(antigo, '404', 'sem');
  assert.equal(r.xpGanho, 30);
  assert.deepEqual(r.progresso.resolvidos, {}); // sem pedido não há o que guardar
  assert.deepEqual(r.progresso.concluidos, { 404: 3 });
});

test('resolvidos corrompido carrega como {}', () => {
  const carregar = (resolvidos) =>
    carregarProgresso({ getItem: () => JSON.stringify({ ...vazio(), resolvidos }) }).resolvidos;
  assert.deepEqual(carregar('x'), {});
  assert.deepEqual(carregar([1]), {});
  assert.deepEqual(carregar(null), {});
  assert.deepEqual(carregar({ 200: 'GET' }), {});
  assert.deepEqual(carregar({ 200: { ...pedidoA, url: 5 } }), {});
  assert.deepEqual(carregar({ 200: { metodo: 'GET', url: 'x', cabecalhosTexto: '' } }), {});
  assert.deepEqual(carregar({ 200: pedidoA }), { 200: pedidoA });
});

test('progresso antigo, sem resolvidos, carrega mantendo fases e XP', () => {
  const antigo = { concluidos: { 200: 3, 404: 1 }, teoriaVista: ['418'], xp: 45, som: true };
  assert.deepEqual(
    carregarProgresso({ getItem: () => JSON.stringify(antigo) }),
    { ...antigo, resolvidos: {}, apelido: null, skin: null },
  );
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

test('definirPerfil apara o apelido e guarda a skin, sem mutar', () => {
  const p0 = { ...vazio(), xp: 40, concluidos: { 200: 3 } };
  const r = definirPerfil(p0, '  Miau  ', SKINS[2].id);
  assert.equal(r.ok, true);
  assert.equal(r.progresso.apelido, 'Miau');
  assert.equal(r.progresso.skin, SKINS[2].id);
  assert.equal(r.progresso.xp, 40);
  assert.deepEqual(r.progresso.concluidos, { 200: 3 });
  assert.equal(p0.apelido, null);
});

test('definirPerfil recusa apelido vazio ou só com espaços', () => {
  for (const apelido of ['', '   ', '\t\n', null, undefined, 5]) {
    const r = definirPerfil(vazio(), apelido, SKINS[0].id);
    assert.equal(r.ok, false, JSON.stringify(apelido));
    assert.ok(typeof r.erro === 'string' && r.erro);
  }
});

test('definirPerfil aceita 16 caracteres e recusa 17', () => {
  assert.equal(definirPerfil(vazio(), 'a'.repeat(16), SKINS[0].id).ok, true);
  const r = definirPerfil(vazio(), 'a'.repeat(17), SKINS[0].id);
  assert.equal(r.ok, false);
  assert.match(r.erro, /16/);
});

test('definirPerfil recusa skin inexistente', () => {
  for (const skin of ['gato-fantasma', null, undefined, 3]) {
    const r = definirPerfil(vazio(), 'Miau', skin);
    assert.equal(r.ok, false, String(skin));
    assert.ok(r.erro);
  }
});

test('definirPerfil guarda HTML como texto puro', () => {
  assert.equal(definirPerfil(vazio(), '<b>x</b>', SKINS[0].id).progresso.apelido, '<b>x</b>');
});

test('carregarProgresso: apelido ou skin inválidos viram null', () => {
  const carregar = (extra) => carregarProgresso({ getItem: () => JSON.stringify({ ...vazio(), xp: 10, ...extra }) });
  assert.equal(carregar({ apelido: 5 }).apelido, null);
  assert.equal(carregar({ apelido: { a: 1 } }).apelido, null);
  assert.equal(carregar({ apelido: '   ' }).apelido, null);
  assert.equal(carregar({ apelido: 'a'.repeat(17) }).apelido, null);
  assert.equal(carregar({ apelido: 'Miau' }).apelido, 'Miau');
  assert.equal(carregar({ skin: 'gato-fantasma' }).skin, null);
  assert.equal(carregar({ skin: 7 }).skin, null);
  assert.equal(carregar({ skin: SKINS[3].id }).skin, SKINS[3].id);
  assert.equal(carregar({ apelido: 5 }).xp, 10);
});

test('reiniciarProgresso zera fases, XP, teoria e pedidos, mas mantém apelido, skin e som', () => {
  const p = {
    concluidos: { 200: 3, 404: 2 }, teoriaVista: ['418'], xp: 55, som: true, apelido: 'Miau', skin: SKINS[2].id,
    resolvidos: { 200: { metodo: 'GET', url: 'https://httpbin.org/get', cabecalhosTexto: '', corpo: '' } },
  };
  const copia = structuredClone(p);
  const r = reiniciarProgresso(p);
  assert.deepEqual(r, { ...vazio(), som: true, apelido: 'Miau', skin: SKINS[2].id });
  assert.deepEqual(p, copia); // não muta
  assert.notEqual(r.concluidos, p.concluidos);
});

test('reiniciarProgresso de progresso sem perfil fica no padrão', () => {
  assert.deepEqual(reiniciarProgresso({ concluidos: { 200: 1 }, teoriaVista: [], xp: 10, som: false }), vazio());
});
