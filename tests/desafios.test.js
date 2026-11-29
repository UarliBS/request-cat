import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DESAFIOS, TEORIA } from '../js/desafios.js';
import { semResposta } from './regras.js';
import { SECOES_ESTUDO } from '../js/estudos.js';

// Estes testes conferem o formato de cada bloco, sem fixar quais desafios
// existem: quem adicionar um desafio novo não quebra o CI, mas um bloco
// mal escrito (ex.: url em texto em vez de RegExp) é pego aqui.

const METODOS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
const textoCheio = (v) => typeof v === 'string' && v.trim().length > 0;

test('há desafios, e os ids são únicos (entre desafios e teoria)', () => {
  assert.ok(DESAFIOS.length > 0);
  const ids = [...DESAFIOS, ...TEORIA].map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length, `ids repetidos: ${ids}`);
  assert.ok(!ids.includes('laboratorio'), '"laboratorio" é reservado para o nó do laboratório');
});

test('níveis são inteiros ≥ 1 e começam no 1, sem pular nível', () => {
  const niveis = [...new Set(DESAFIOS.map((x) => x.nivel))].sort((a, b) => a - b);
  for (const n of niveis) assert.ok(Number.isInteger(n) && n >= 1, `nível ${n}`);
  niveis.forEach((n, i) => assert.equal(n, i + 1, `níveis ${niveis}`));
});

for (const x of DESAFIOS) {
  test(`desafio ${x.id}: campos obrigatórios`, () => {
    assert.ok(Number.isInteger(x.codigo) && x.codigo >= 100 && x.codigo <= 599, 'codigo');
    assert.equal(x.id, String(x.codigo), 'id é o código em texto');
    for (const campo of ['titulo', 'objetivo', 'cenario', 'altGato']) assert.ok(textoCheio(x[campo]), campo);
    assert.equal(x.dicas.length, 3, 'exatamente 3 dicas');
    assert.ok(x.dicas.every(textoCheio), 'dicas sem texto');
    assert.ok(Array.isArray(x.passoAPasso) && x.passoAPasso.length >= 2, 'passoAPasso com 2 passos ou mais');
    assert.ok(x.passoAPasso.every(textoCheio), 'passo sem texto');
  });

  test(`desafio ${x.id}: dicas não entregam a resposta`, () => {
    for (const d of x.dicas) assert.deepEqual(semResposta(d, x), []);
  });

  test(`desafio ${x.id}: saibaMais e estudo`, () => {
    assert.ok(Array.isArray(x.saibaMais) && x.saibaMais.length >= 2 && x.saibaMais.length <= 3, 'saibaMais com 2 ou 3 parágrafos');
    assert.ok(x.saibaMais.every(textoCheio), 'parágrafo sem texto');
    for (const p of x.saibaMais) {
      assert.deepEqual(semResposta(p, x), []);
      assert.doesNotMatch(p, /provoque|provocou/i);
    }
    assert.ok(SECOES_ESTUDO.includes(x.estudo), `estudo "${x.estudo}" não é uma seção`);
  });

  test(`desafio ${x.id}: formulário inicial`, () => {
    const ini = x.inicial;
    assert.ok(ini.metodo === '' || METODOS.includes(ini.metodo), `inicial.metodo ${ini.metodo}`);
    assert.match(ini.url, /^https:\/\/[^/\s]+\//, 'inicial.url com https e domínio');
    for (const campo of ['cabecalhos', 'corpo']) {
      assert.ok(ini[campo] === undefined || typeof ini[campo] === 'string', `inicial.${campo}`);
    }
  });

  test(`desafio ${x.id}: regra de verificar`, () => {
    const v = x.verificar;
    assert.ok(Number.isInteger(v.status) && v.status >= 100 && v.status <= 599, 'verificar.status');
    assert.ok(Array.isArray(v.metodos) && v.metodos.length > 0, 'verificar.metodos não vazio');
    for (const m of v.metodos) assert.ok(METODOS.includes(m), `método ${m} (em maiúsculas, um dos ${METODOS})`);
    assert.ok(v.url instanceof RegExp, 'verificar.url precisa ser uma RegExp, não texto');
    assert.ok(v.redirecionado === undefined || typeof v.redirecionado === 'boolean', 'verificar.redirecionado');
    assert.ok(!v.url.test(`https://httpbin.org/status/${x.codigo}`), 'a regra não pode aceitar o atalho /status/{código}');
  });
}

for (const t of TEORIA) {
  test(`teoria ${t.id}: campos obrigatórios`, () => {
    assert.ok(Number.isInteger(t.codigo), 'codigo');
    assert.equal(t.id, String(t.codigo));
    for (const campo of ['titulo', 'cenario', 'altGato']) assert.ok(textoCheio(t[campo]), campo);
    assert.equal(t.url, `https://httpbin.org/status/${t.codigo}`);
  });
}

test('só o aquecimento 200 abre com método pronto', () => {
  for (const x of DESAFIOS) assert.equal(x.inicial.metodo, x.id === '200' ? 'GET' : '', `fase ${x.id}`);
});
