import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SECOES_ESTUDO } from '../js/estudos.js';

const ler = (caminho) => readFileSync(new URL(`../${caminho}`, import.meta.url), 'utf8');
const html = ler('estudos.html');
const css = ler('css/estudos.css');
const contar = (re) => (html.match(re) ?? []).length;

test('estudos.html: documento pt-BR com landmarks', () => {
  assert.match(html, /<html lang="pt-BR">/);
  assert.match(html, /<meta name="viewport"/);
  assert.match(html, /<title>[^<]+<\/title>/);
  assert.equal(contar(/<main[\s>]/g), 1, 'um <main>');
  assert.equal(contar(/<nav aria-label="Sumário"/g), 1, 'um <nav aria-label="Sumário">');
  assert.equal(contar(/<article[\s>]/g), 1, 'um <article>');
});

/** Cada <section id="…"> com o seu conteúdo até a próxima seção. */
function secoes() {
  const ids = [...html.matchAll(/<section id="([^"]+)"/g)];
  return ids.map((m, i) => ({
    id: m[1],
    corpo: html.slice(m.index, ids[i + 1]?.index ?? html.length),
  }));
}

test('estudos.html: seções na ordem do SECOES_ESTUDO', () => {
  const lista = secoes();
  assert.deepEqual(lista.map((s) => s.id), SECOES_ESTUDO);
  for (const s of lista) assert.match(s.corpo, /<h2[\s>]/, `#${s.id} sem <h2>`);
});

test('estudos.html: sumário aponta para todas as seções', () => {
  const nav = html.match(/<nav aria-label="Sumário"[\s\S]*?<\/nav>/);
  assert.ok(nav, 'falta o <nav> do sumário');
  const alvos = [...nav[0].matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(alvos, SECOES_ESTUDO);
});

test('estudos.html: toda imagem tem alt', () => {
  const imgs = html.match(/<img\b[^>]*>/g) ?? [];
  assert.ok(imgs.length > 0, 'a página tem pelo menos uma imagem');
  for (const img of imgs) assert.match(img, /alt="[^"]+"/, img);
});

test('estudos.html: links relativos e voltar ao início', () => {
  assert.ok(html.includes('href="./"') || html.includes('href="index.html"'), 'falta o link para o início');
  assert.doesNotMatch(html, /href="\//);
});

test('estudos.html: "Sobre o projeto" abre o diálogo direto no app', () => {
  assert.match(html, /<a href="\.\/#sobre">Sobre o projeto<\/a>/);
  const main = ler('js/main.js');
  assert.match(main, /location\.hash === '#sobre'/, 'main.js abre o Sobre quando chega com #sobre');
});

test('estudos.html: formulário de exemplo não envia para fora', () => {
  const form = html.match(/<form\b[^>]*>/);
  assert.ok(form, 'falta o <form>');
  assert.doesNotMatch(form[0], /action="http/);
  assert.match(html, /role="status"/);
});

test('estudos.html: carrega js/estudos.js como módulo e os CSS', () => {
  assert.match(html, /<script type="module" src="js\/estudos\.js\?v=[\w.-]+"><\/script>/);
  assert.match(html, /<link rel="stylesheet" href="css\/base\.css">/);
  assert.match(html, /<link rel="stylesheet" href="css\/estudos\.css">/);
});

test('estudos.css: pre e tabela rolam dentro do bloco', () => {
  assert.match(css, /pre[^{]*\{[^}]*overflow-x:\s*auto/);
  assert.match(css, /\.estudos__tabela[^{]*\{[^}]*overflow-x:\s*auto/);
  assert.match(html, /class="estudos__tabela"[^>]*>\s*<table/);
});

test('estudos.css: seções não somem atrás do topo', () => {
  assert.match(css, /scroll-margin-top/);
});

test('estudos.html: sem "provoc"', () => {
  assert.doesNotMatch(html, /provoc/i);
});

test('home linka os estudos', () => {
  assert.match(ler('js/tela.js'), /estudos\.html/);
});

test('estudos.css: região de status do formulário nunca fica escondida', () => {
  // Uma região viva com display: none sai da árvore de acessibilidade e a mensagem pode não ser lida.
  for (const [, seletor, corpo] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!seletor.includes('exemplo-form__status')) continue;
    assert.doesNotMatch(corpo, /display:\s*none|visibility:\s*hidden/, `regra "${seletor.trim()}" esconde o status`);
  }
  assert.doesNotMatch(html, /role="status"[^>]*hidden/);
});

test('estudos.html: todo exemplo de fetch em #verbos confere resposta.ok', () => {
  const verbos = secoes().find((s) => s.id === 'verbos');
  const exemplos = [...verbos.corpo.matchAll(/<pre><code>([\s\S]*?)<\/code><\/pre>/g)]
    .map((m) => m[1]).filter((c) => c.includes('fetch('));
  assert.equal(exemplos.length, 5, 'GET, POST, PUT, PATCH e DELETE');
  for (const c of exemplos) assert.match(c, /if \(!resposta\.ok\) throw new Error/, c.split('\n')[0]);
  assert.match(verbos.corpo, /não cai no <code>catch<\/code>/);
});
