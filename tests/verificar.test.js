import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validarPedido, verificarTentativa } from '../js/verificar.js';
import { DESAFIOS } from '../js/desafios.js';
const d = id => DESAFIOS.find(x => x.id === id);
const resp = (status, extra = {}) => ({ status, statusText: '', redirecionado: false, url: '', cabecalhos: {}, corpo: '', ...extra });

test('normaliza url sem https, com espaços, e método minúsculo', () => {
  const r = validarPedido({ metodo: 'post', url: '  httpbin.org/get ', cabecalhosTexto: '', corpo: '' });
  assert.equal(r.ok, true);
  assert.equal(r.pedido.url, 'https://httpbin.org/get');
  assert.equal(r.pedido.metodo, 'POST');
});
test('url inválida → erro no campo url', () => {
  assert.deepEqual(validarPedido({ metodo: 'GET', url: 'http://', cabecalhosTexto: '', corpo: '' }).campo, 'url');
});
test('domínio fora do desafio → erro no campo url', () => {
  const r = validarPedido({ metodo: 'GET', url: 'https://google.com', cabecalhosTexto: '', corpo: '' }, d('200'));
  assert.equal(r.ok, false); assert.equal(r.campo, 'url'); assert.match(r.erro, /httpbin\.org/);
});
test('cabeçalhos "Nome: valor" por linha; linha sem ":" → erro', () => {
  const ok = validarPedido({ metodo: 'GET', url: 'httpbin.org/get', cabecalhosTexto: 'Authorization: Bearer x\nX-A: 1', corpo: '' });
  assert.deepEqual(ok.pedido.cabecalhos, { Authorization: 'Bearer x', 'X-A': '1' });
  assert.equal(validarPedido({ metodo: 'GET', url: 'httpbin.org/get', cabecalhosTexto: 'quebrado', corpo: '' }).campo, 'cabecalhos');
});
test('corpo JSON inválido com Content-Type json → erro no corpo', () => {
  const r = validarPedido({ metodo: 'POST', url: 'jsonplaceholder.typicode.com/posts', cabecalhosTexto: 'Content-Type: application/json', corpo: '{title:' });
  assert.equal(r.campo, 'corpo');
});
test('acerto para a solução de cada desafio real', () => {
  const casos = [
    ['200', 'GET', 'https://httpbin.org/get', resp(200)],
    ['404', 'GET', 'https://jsonplaceholder.typicode.com/posts/99999', resp(404)],
    ['201', 'POST', 'https://jsonplaceholder.typicode.com/posts', resp(201)],
    ['405', 'POST', 'https://httpbin.org/get/', resp(405)],
    ['401', 'GET', 'https://httpbin.org/bearer', resp(401)],
    ['302', 'GET', 'https://httpbin.org/redirect-to?url=/get', resp(200, { redirecionado: true })],
    ['206', 'GET', 'https://httpbin.org/range/10', resp(206)],
    ['416', 'GET', 'https://httpbin.org/range/10', resp(416)],
    ['304', 'GET', 'https://httpbin.org/etag/miau', resp(304)],
    ['412', 'GET', 'https://httpbin.org/etag/miau', resp(412)],
    ['406', 'GET', 'https://httpbin.org/image', resp(406)],
  ];
  for (const [id, metodo, url, r] of casos)
    assert.equal(verificarTentativa(d(id), { metodo, url, cabecalhos: {}, corpo: '' }, r).resultado, 'acerto', id);
});
test('atalho /status/404 no desafio 404 → atalho', () => {
  const p = { metodo: 'GET', url: 'https://httpbin.org/status/404', cabecalhos: {}, corpo: '' };
  assert.equal(verificarTentativa(d('404'), p, resp(404)).resultado, 'atalho');
});
test('código diferente → diferente, com esperado e recebido', () => {
  const p = { metodo: 'GET', url: 'https://httpbin.org/get', cabecalhos: {}, corpo: '' };
  assert.deepEqual(verificarTentativa(d('405'), p, resp(200)), { resultado: 'diferente', esperado: 405, recebido: 200 });
});
test('302 sem redirecionamento → diferente', () => {
  const p = { metodo: 'GET', url: 'https://httpbin.org/get', cabecalhos: {}, corpo: '' };
  assert.equal(verificarTentativa(d('302'), p, resp(200)).resultado, 'diferente');
});
test('http:// vira https:// (no Pages, http seria bloqueado como conteúdo misto)', () => {
  const r = validarPedido({ metodo: 'GET', url: 'http://httpbin.org/get', cabecalhosTexto: '', corpo: '' }, d('200'));
  assert.equal(r.ok, true);
  assert.equal(r.pedido.url, 'https://httpbin.org/get');
  const m = validarPedido({ metodo: 'GET', url: 'HTTP://httpbin.org/bearer', cabecalhosTexto: '', corpo: '' });
  assert.equal(m.pedido.url, 'https://httpbin.org/bearer');
});
test('desafio 200: enviar o formulário como veio já é acerto, não atalho', () => {
  const ini = d('200').inicial;
  const r = validarPedido({ metodo: ini.metodo, url: ini.url, cabecalhosTexto: ini.cabecalhos ?? '', corpo: ini.corpo ?? '' }, d('200'));
  assert.equal(r.ok, true);
  assert.equal(verificarTentativa(d('200'), r.pedido, resp(200)).resultado, 'acerto');
});

test('validarPedido: método vazio pede para escolher', () => {
  const r = validarPedido({ metodo: '', url: 'https://httpbin.org/get', cabecalhosTexto: '', corpo: '' }, d('200'));
  assert.deepEqual(r, { ok: false, campo: 'metodo', erro: 'Escolha um método.' });
});
