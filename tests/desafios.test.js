import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DESAFIOS, TEORIA } from '../js/desafios.js';

test('ids e níveis dos desafios', () => {
  assert.deepEqual(DESAFIOS.map(x => x.id), ['200', '404', '201', '405', '401', '302']);
  assert.deepEqual(DESAFIOS.map(x => x.nivel), [1, 1, 1, 2, 2, 2]);
});
test('ids da teoria', () => {
  assert.deepEqual(TEORIA.map(x => x.id), ['418', '500', '503']);
});
test('todo desafio tem 3 dicas, passo a passo e gato', () => {
  for (const x of DESAFIOS) {
    assert.equal(x.dicas.length, 3, x.id);
    assert.ok(x.passoAPasso.length >= 2, x.id);
    assert.ok(x.altGato.trim().length > 0, x.id);
    assert.equal(String(x.codigo), x.id);
  }
});
test('teoria completa', () => {
  for (const t of TEORIA) {
    assert.equal(t.url, `https://httpbin.org/status/${t.codigo}`);
    assert.ok(t.cenario && t.altGato && t.titulo, t.id);
  }
});
