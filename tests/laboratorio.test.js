import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avisoXpTeoria, mensagemTeoria } from '../js/tela.js';

test('avisoXpTeoria: +5 XP na primeira vez e aviso sem XP depois', () => {
  assert.equal(avisoXpTeoria(5), '+5 XP');
  assert.equal(avisoXpTeoria(0), 'Você já tinha visto este código, então não ganha XP de novo.');
  assert.equal(avisoXpTeoria(undefined), null);
});

test('mensagemTeoria: confirma quando o servidor devolve o código esperado', () => {
  assert.equal(mensagemTeoria(418, 418), 'Aconteceu! O servidor respondeu 418.');
  assert.equal(mensagemTeoria(503, 200), 'O servidor respondeu 200 desta vez, não o 503 esperado.');
});
