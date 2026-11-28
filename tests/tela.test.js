import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maiorAjuda, idAtual, cortar, textoDoStatus, mensagemResultado, LIMITE_CORPO } from '../js/tela.js';
import { DESAFIOS, TEORIA } from '../js/desafios.js';

const vazio = () => ({ concluidos: {}, teoriaVista: [], xp: 0, som: false });
const concluir = (ids) => ({ ...vazio(), concluidos: Object.fromEntries(ids.map((id) => [id, 3])) });
const ids = (nivel) => DESAFIOS.filter((d) => d.nivel === nivel).map((d) => d.id);

test('maiorAjuda: passo > dicas > sem, e nunca diminui', () => {
  assert.equal(maiorAjuda('sem', 'dicas'), 'dicas');
  assert.equal(maiorAjuda('dicas', 'passo'), 'passo');
  assert.equal(maiorAjuda('passo', 'sem'), 'passo');
  assert.equal(maiorAjuda('dicas', 'sem'), 'dicas');
  assert.equal(maiorAjuda('sem', 'sem'), 'sem');
});

test('idAtual: começa no primeiro desafio', () => {
  assert.equal(idAtual(DESAFIOS, vazio()), DESAFIOS[0].id);
});

test('idAtual: pula os concluídos', () => {
  assert.equal(idAtual(DESAFIOS, concluir(['200'])), '404');
  assert.equal(idAtual(DESAFIOS, concluir(['200', '201'])), '404');
});

test('idAtual: não aponta para nível bloqueado', () => {
  const p = concluir(['200', '404']);
  assert.equal(idAtual(DESAFIOS, p), '201');
});

test('idAtual: nível 1 completo passa para o nível 2', () => {
  assert.equal(idAtual(DESAFIOS, concluir(ids(1))), ids(2)[0]);
});

test('idAtual: tudo concluído aponta para o laboratório até ver a teoria', () => {
  const p = concluir([...ids(1), ...ids(2)]);
  assert.equal(idAtual(DESAFIOS, p), 'laboratorio');
  assert.equal(idAtual(DESAFIOS, { ...p, teoriaVista: TEORIA.map((t) => t.id) }), null);
});

test('cortar: mantém textos curtos e corta em 2 000 caracteres', () => {
  assert.equal(LIMITE_CORPO, 2000);
  assert.equal(cortar('abc'), 'abc');
  assert.equal(cortar('x'.repeat(2000)), 'x'.repeat(2000));
  const cortado = cortar('x'.repeat(2500));
  assert.ok(cortado.startsWith('x'.repeat(2000) + '\n'));
  assert.ok(!cortado.includes('x'.repeat(2001)));
  assert.match(cortado, /cortado em 2 000 caracteres/);
  assert.equal(cortar(undefined), '');
});

test('textoDoStatus: usa o statusText e cai na frase padrão quando vem vazio (HTTP/2)', () => {
  assert.equal(textoDoStatus(404, 'Not Found'), 'Not Found');
  assert.equal(textoDoStatus(404, ''), 'Not Found');
  assert.equal(textoDoStatus(302), 'Found');
  assert.equal(textoDoStatus(299, ''), '');
});

test('mensagemResultado: atalho é neutro e cita o código recebido', () => {
  const d200 = DESAFIOS.find((d) => d.id === '200');
  const m = mensagemResultado(d200, { resultado: 'atalho', esperado: 200, recebido: 200 }, { status: 200, redirecionado: false });
  assert.match(m, /200/);
  assert.doesNotMatch(m, /erro/i);
  assert.match(m, /caminho/);
});

test('mensagemResultado: atalho no 302 cita o 302, acerto e diferente', () => {
  const d302 = DESAFIOS.find((d) => d.id === '302');
  const d404 = DESAFIOS.find((d) => d.id === '404');
  assert.match(mensagemResultado(d302, { resultado: 'atalho', esperado: 200, recebido: 200 }, { status: 200, redirecionado: true }), /^Deu 302/);
  assert.match(mensagemResultado(d404, { resultado: 'acerto', esperado: 404, recebido: 404 }, { status: 404 }), /Acertou/);
  assert.equal(mensagemResultado(d404, { resultado: 'diferente', esperado: 404, recebido: 200 }, { status: 200 }),
    'O servidor respondeu 200, o desafio pede 404.');
});
