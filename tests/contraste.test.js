import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const MINIMO = 4.5;

function lerTokens() {
  const css = readFileSync(new URL('../css/base.css', import.meta.url), 'utf8');
  const raiz = css.match(/:root\s*\{([^}]*)\}/);
  assert.ok(raiz, 'css/base.css precisa ter um bloco :root');
  const tokens = {};
  for (const [, nome, hex] of raiz[1].matchAll(/--([\w-]+)\s*:\s*#([0-9a-fA-F]{6})\s*;/g)) {
    tokens[nome] = hex.toLowerCase();
  }
  return tokens;
}

function luminancia(hex) {
  const [r, g, b] = [0, 2, 4].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(a, b) {
  const [claro, escuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (escuro + 0.05);
}

const pares = [
  ['texto', 'fundo'],
  ['texto', 'superficie'],
  ['texto-suave', 'superficie'],
  ['rosa', 'fundo'],
  ['ciano', 'fundo'],
  ['verde', 'superficie'],
  ['amarelo', 'superficie'],
  ['fundo', 'rosa'],
];

test('texto-suave é #a99fd0', () => {
  assert.equal(lerTokens()['texto-suave'], 'a99fd0');
});

for (const [frente, fundo] of pares) {
  test(`contraste ${frente} sobre ${fundo} ≥ ${MINIMO}:1`, () => {
    const tokens = lerTokens();
    assert.ok(tokens[frente], `token --${frente} ausente ou não é hex de 6 dígitos`);
    assert.ok(tokens[fundo], `token --${fundo} ausente ou não é hex de 6 dígitos`);
    const razao = contraste(tokens[frente], tokens[fundo]);
    assert.ok(razao >= MINIMO, `--${frente}/--${fundo} = ${razao.toFixed(2)}:1`);
  });
}
