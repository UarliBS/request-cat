// Versão dos módulos (?v=): o import map de index.html cobre todo o grafo de
// módulos do app, para o navegador nunca misturar um módulo novo com um antigo do cache.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ler = (caminho) => readFileSync(new URL(`../${caminho}`, import.meta.url), 'utf8');
const { version } = JSON.parse(ler('package.json'));
const index = ler('index.html');

/** Os imports relativos de um módulo, como caminhos a partir da raiz ("js/dom.js"). */
function importsDe(caminho) {
  const codigo = ler(caminho).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const especificadores = [...codigo.matchAll(/(?:from\s*|import\s*\(?\s*)['"](\.{1,2}\/[^'"]+)['"]/g)].map((m) => m[1]);
  return especificadores.map((e) => new URL(e, `file:///${caminho}`).pathname.slice(1));
}

/** Todos os módulos alcançáveis a partir de `inicio`, incluindo ele. */
function grafo(inicio) {
  const vistos = new Set();
  const fila = [inicio];
  while (fila.length) {
    const atual = fila.shift();
    if (vistos.has(atual)) continue;
    vistos.add(atual);
    fila.push(...importsDe(atual));
  }
  return [...vistos].sort();
}

function importMap(html) {
  const bloco = html.match(/<script type="importmap">([\s\S]*?)<\/script>/);
  assert.ok(bloco, 'falta o <script type="importmap">');
  return JSON.parse(bloco[1]).imports;
}

test('index.html: o import map tem cada módulo do app com a versão do package.json', () => {
  const mapa = importMap(index);
  const modulos = grafo('js/main.js');
  assert.ok(modulos.length > 10, 'o grafo deveria ter os módulos do app');
  for (const m of modulos) {
    assert.equal(mapa[`./${m}`], `./${m}?v=${version}`, `${m} sem entrada versionada no import map`);
  }
  // E nada sobrando no mapa (módulo removido ou renomeado).
  assert.deepEqual(Object.keys(mapa).sort(), modulos.map((m) => `./${m}`));
});

test('index.html: import map e aviso de falha vêm antes do módulo, que já sai versionado', () => {
  const mapa = index.indexOf('<script type="importmap">');
  const aviso = index.indexOf("querySelector('#app .carregando')");
  const modulo = index.indexOf(`<script type="module" src="js/main.js?v=${version}"></script>`);
  assert.ok(modulo > 0, 'o src do main.js deve levar ?v= da versão');
  assert.ok(mapa >= 0 && mapa < modulo, 'o import map precisa vir antes de qualquer módulo');
  assert.ok(aviso >= 0 && aviso < modulo, 'o aviso de falha precisa vir antes do módulo');
  assert.equal(index.match(/<script type="module"/g).length, 1);
});

test('index.html: o aviso de falha só usa textContent', () => {
  const classico = index.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(classico, 'falta o script do aviso');
  assert.match(classico[1], /textContent/);
  assert.doesNotMatch(classico[1], /innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
});

test('estudos.html: estudos.js não importa nada e sai com a mesma versão', () => {
  assert.deepEqual(importsDe('js/estudos.js'), [], 'se estudos.js passar a importar, estudos.html precisa de import map');
  assert.ok(ler('estudos.html').includes(`<script type="module" src="js/estudos.js?v=${version}"></script>`));
});
