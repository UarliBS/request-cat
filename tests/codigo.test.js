import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gerarFetch, gerarCurl } from '../js/codigo.js';

const get = { metodo: 'GET', url: 'https://httpbin.org/get', cabecalhos: {}, corpo: '' };
const post = {
  metodo: 'POST', url: 'https://httpbin.org/posts',
  cabecalhos: { 'Content-Type': 'application/json' }, corpo: '{"a":1}',
};

test('gerarFetch GET', () => {
  const c = gerarFetch(get);
  assert.ok(c.includes("await fetch('https://httpbin.org/get'"));
  assert.ok(!c.includes('body'));
  assert.ok(!c.includes('headers'));
  assert.ok(c.includes('console.log(resposta.status)'));
});

test('gerarFetch POST', () => {
  const c = gerarFetch(post);
  assert.ok(c.includes("method: 'POST'"));
  assert.ok(c.includes("'Content-Type': 'application/json'"));
  assert.ok(c.includes('body:'));
});

test('gerarFetch escapa aspas e quebras de linha', () => {
  const c = gerarFetch({ ...post, corpo: "it's\nok" });
  assert.ok(c.includes("body: 'it\\'s\\nok'"));
});

test('gerarCurl POST', () => {
  assert.equal(
    gerarCurl(post),
    `curl -i -X POST 'https://httpbin.org/posts' -H 'Content-Type: application/json' -d '{"a":1}'`,
  );
});

test('gerarCurl GET sem -X nem -d', () => {
  assert.equal(gerarCurl(get), "curl -i 'https://httpbin.org/get'");
  assert.ok(!gerarCurl({ ...get, corpo: 'x' }).includes('-d'));
});

test('gerarCurl escapa aspa simples', () => {
  assert.ok(gerarCurl({ ...post, corpo: "a'b" }).includes(`-d 'a'\\''b'`));
});
