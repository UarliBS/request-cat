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

// Pares [texto, fundo] usados de verdade no CSS.
const pares = [
  ['texto', 'fundo'],               // corpo da página, campos
  ['texto', 'superficie'],          // painel do desafio, botão padrão, nó liberado, aviso da trilha bloqueada
  ['texto-suave', 'superficie'],    // rótulos, avisos, rodapé
  ['texto-suave', 'fundo'],         // dicas, placeholder
  ['texto-suave', 'roxo'],          // nó bloqueado, botão desativado, aba de trilha
  ['texto', 'roxo'],                // aba de trilha sob o mouse
  ['rosa', 'fundo'],                // terminal do gato hacker: "acesso negado"
  ['rosa', 'superficie'],           // mensagem de erro do campo, "Preso!", timer nos 10 s finais
  ['ciano', 'fundo'],
  ['ciano', 'superficie'],          // títulos dos cartões de teoria, títulos de cabeçalhos e corpo
  ['verde', 'superficie'],          // "Hackeado! 😼"
  ['verde', 'fundo'],               // código gerado, terminal do gato hacker
  ['amarelo', 'superficie'],        // dica e número do timer do desafio hacker
  ['amarelo', 'fundo'],             // títulos de nível, destaque das dicas, "ACESSO LIBERADO"
  ['fundo', 'rosa'],                // botão rosa
  ['fundo', 'ciano'],               // botão ciano, nó atual, aba ativa
  ['fundo', 'verde'],               // nó concluído
  ['fundo', 'amarelo'],             // selo, XP
  ['verde', 'fundo-verde'],         // resultado: acerto
  ['amarelo', 'fundo-amarelo'],     // resultado: atalho
  ['ciano', 'fundo-ciano'],         // resultado: código diferente
  ['rosa', 'fundo-rosa'],           // resultado: erro, aviso de atenção do reinício
];
// O cartão da lição usa ['amarelo', 'fundo'] (títulos) e ['texto', 'fundo'] (texto), já listados.
// O Modo hacker não traz cor nova: a lista usa texto, texto-suave e verde sobre fundo;
// o código em Base64, ciano sobre fundo; "Não é isso.", rosa sobre superficie.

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

// Cada estado do nó da trilha precisa ter cor de texto e de fundo legíveis.
// Se a regra .no--<estado> não definir a cor, vale a da regra base .no.
function regras(css) {
  const lista = [];
  for (const [, seletores, corpo] of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    lista.push({ seletores: seletores.split(',').map((s) => s.trim()), corpo });
  }
  return lista;
}
function propriedade(lista, seletor, nome) {
  let valor = null;
  for (const r of lista) {
    if (!r.seletores.includes(seletor)) continue;
    for (const decl of r.corpo.split(';')) {
      const [prop, ...resto] = decl.split(':');
      const m = resto.join(':').match(/^\s*var\(--([\w-]+)\)\s*$/);
      if (prop.trim() === nome && m) valor = m[1];
    }
  }
  return valor;
}

for (const estado of ['liberado', 'atual', 'feito', 'bloqueado']) {
  test(`nó da trilha .no--${estado} tem contraste ≥ ${MINIMO}:1`, () => {
    const lista = regras(readFileSync(new URL('../css/componentes.css', import.meta.url), 'utf8'));
    const tokens = lerTokens();
    const seletor = `.no--${estado}`;
    assert.ok(lista.some((r) => r.seletores.includes(seletor)), `falta a regra ${seletor} em css/componentes.css`);
    const cor = propriedade(lista, seletor, 'color') ?? propriedade(lista, '.no', 'color');
    const fundo = propriedade(lista, seletor, 'background') ?? propriedade(lista, '.no', 'background');
    const razao = contraste(tokens[cor], tokens[fundo]);
    assert.ok(razao >= MINIMO, `${seletor}: --${cor} sobre --${fundo} = ${razao.toFixed(2)}:1`);
  });
}

// A contagem flutuante do minimizar (Task 33): texto sobre superficie e, nos 10 s finais, rosa.
for (const seletor of ['.contagem__botao', '.contagem--urgente .contagem__botao']) {
  test(`contagem flutuante ${seletor} tem contraste ≥ ${MINIMO}:1`, () => {
    const lista = regras(readFileSync(new URL('../css/componentes.css', import.meta.url), 'utf8'));
    const tokens = lerTokens();
    const cor = propriedade(lista, seletor, 'color') ?? propriedade(lista, '.contagem__botao', 'color');
    const fundo = propriedade(lista, seletor, 'background') ?? propriedade(lista, '.contagem__botao', 'background');
    assert.ok(cor && fundo, `${seletor}: color e background em var(--token)`);
    const razao = contraste(tokens[cor], tokens[fundo]);
    assert.ok(razao >= MINIMO, `${seletor}: --${cor} sobre --${fundo} = ${razao.toFixed(2)}:1`);
  });
}
