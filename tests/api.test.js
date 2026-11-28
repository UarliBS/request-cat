import { test } from 'node:test';
import assert from 'node:assert/strict';
import { enviarRequisicao, ErroApi } from '../js/api.js';

const get = { metodo: 'GET', url: 'https://httpbin.org/get', cabecalhos: {}, corpo: '' };

test('resposta 404 resolve com Resposta (não é erro)', async () => {
  const fetchFn = async () => ({
    status: 404, statusText: 'Not Found', redirected: false, url: 'u',
    headers: new Headers({ 'content-type': 'text/plain' }), text: async () => 'x',
  });
  const r = await enviarRequisicao(get, { fetchFn });
  assert.deepEqual(r, {
    status: 404, statusText: 'Not Found', redirecionado: false, url: 'u',
    cabecalhos: { 'content-type': 'text/plain' }, corpo: 'x',
  });
});

test('falha de rede vira ErroApi tipo rede', async () => {
  const fetchFn = async () => { throw new TypeError('Failed to fetch'); };
  await assert.rejects(enviarRequisicao(get, { fetchFn }), e => e instanceof ErroApi && e.tipo === 'rede');
});

test('tempo limite vira ErroApi tipo tempo', async () => {
  const fetchFn = (url, opts) => new Promise((_, rej) => {
    opts.signal.addEventListener('abort', () => rej(new DOMException('aborted', 'AbortError')));
  });
  await assert.rejects(
    enviarRequisicao(get, { tempoLimite: 20, fetchFn }),
    e => e instanceof ErroApi && e.tipo === 'tempo',
  );
});

test('GET ignora o corpo', async () => {
  let recebido;
  const fetchFn = async (url, opts) => {
    recebido = opts;
    return { status: 200, statusText: 'OK', redirected: false, url, headers: new Headers(), text: async () => '' };
  };
  await enviarRequisicao({ ...get, corpo: 'abc' }, { fetchFn });
  assert.equal(recebido.body, undefined);
});

test('POST envia o corpo', async () => {
  let recebido;
  const fetchFn = async (url, opts) => {
    recebido = opts;
    return { status: 201, statusText: 'Created', redirected: false, url, headers: new Headers(), text: async () => '' };
  };
  await enviarRequisicao({ ...get, metodo: 'POST', corpo: 'abc' }, { fetchFn });
  assert.equal(recebido.body, 'abc');
});

test('cabeçalho inválido vira ErroApi tipo pedido e não chama o fetch', async () => {
  let chamado = false;
  const fetchFn = async () => { chamado = true; };
  const p = { ...get, cabecalhos: { 'Meu Cabeçalho': 'x' } };
  await assert.rejects(enviarRequisicao(p, { fetchFn }), e => e instanceof ErroApi && e.tipo === 'pedido');
  assert.equal(chamado, false);
});

test('método inválido vira ErroApi tipo pedido', async () => {
  const fetchFn = async () => {};
  await assert.rejects(
    enviarRequisicao({ ...get, metodo: 'GE T' }, { fetchFn }),
    e => e instanceof ErroApi && e.tipo === 'pedido',
  );
});
