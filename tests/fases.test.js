import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { conferirEscolha } from '../js/fases/escolha.js';
import { arvoreDe, conferirCodigo, dentroDe, primeiro, temAtributo } from '../js/fases/arvore.js';
import { LIMITE_CODIGO, textoConferido, CSP_PREVIA, REMOVIDOS_DA_PREVIA } from '../js/fases/codigo.js';
import { registrarAcerto, carregarProgresso, salvarProgresso } from '../js/progresso.js';

// Fases de exemplo, só para os testes: as de verdade chegam com a Oficina de Tags.
const FASE_ESCOLHA = {
  id: 'teste-escolha', tipo: 'escolha', nivel: 1, titulo: 'Menu', objetivo: 'Qual tag?', cenario: '',
  dicas: ['a', 'b', 'c'], passoAPasso: ['p'], saibaMais: [],
  opcoes: [
    { valor: 'div', texto: '<div>', explicacao: 'A div não diz nada sobre o conteúdo.' },
    { valor: 'nav', texto: '<nav>', explicacao: 'Isso: é o bloco de links de navegação.' },
    { valor: 'menu', texto: '<menu>', explicacao: 'O menu é uma lista de comandos, não de links do site.' },
  ],
  resposta: 'nav',
};

const FASE_CODIGO = {
  id: 'teste-codigo', tipo: 'codigo', nivel: 1, titulo: 'Imagem', objetivo: '', cenario: '',
  dicas: ['a', 'b', 'c'], passoAPasso: ['p'], saibaMais: [], inicial: '<img src="gato.png">',
  regras: [
    { descricao: 'Toda imagem tem alt.', conferir: (a) => primeiro(a, 'img') !== null && temAtributo(primeiro(a, 'img'), 'alt') },
    { descricao: 'A imagem está dentro de um figure.', conferir: (a) => dentroDe(a, 'img', 'figure') },
  ],
};

// Nó falso com a forma de um elemento do DOM (o DOMParser só existe no navegador).
const no = (tagName, attrs = {}, ...children) => ({
  tagName, attributes: Object.entries(attrs).map(([name, value]) => ({ name, value })), children,
  textContent: children.map((c) => c.textContent).join(''),
});

test('conferirEscolha: a certa dá acerto com a explicação dela', () => {
  assert.deepEqual(conferirEscolha(FASE_ESCOLHA, 'nav'),
    { acerto: true, explicacao: 'Isso: é o bloco de links de navegação.' });
});

test('conferirEscolha: a errada diz por que aquela opção não serve', () => {
  assert.deepEqual(conferirEscolha(FASE_ESCOLHA, 'div'),
    { acerto: false, explicacao: 'A div não diz nada sobre o conteúdo.' });
  assert.equal(conferirEscolha(FASE_ESCOLHA, 'menu').explicacao, 'O menu é uma lista de comandos, não de links do site.');
});

test('conferirEscolha: sem opção, ou com valor que não existe, pede para escolher', () => {
  for (const v of [undefined, null, '', 'section']) {
    const r = conferirEscolha(FASE_ESCOLHA, v);
    assert.equal(r.acerto, false);
    assert.match(r.explicacao, /Escolha uma das opções/);
  }
});

test('fluxo completo da escolha: errar não custa estrela, acertar guarda a opção e volta do storage', () => {
  assert.equal(conferirEscolha(FASE_ESCOLHA, 'div').acerto, false);
  const r = conferirEscolha(FASE_ESCOLHA, 'nav');
  assert.ok(r.acerto);
  const a = registrarAcerto({ concluidos: {}, teoriaVista: [], xp: 0, resolvidos: {} }, FASE_ESCOLHA.id, 'sem', { opcao: 'nav' });
  assert.equal(a.estrelas, 3);
  assert.equal(a.xpGanho, 30);
  const m = new Map();
  const s = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  salvarProgresso(a.progresso, s);
  assert.deepEqual(carregarProgresso(s).resolvidos[FASE_ESCOLHA.id], { opcao: 'nav' });
});

test('fluxo completo do código: o inicial falha, o consertado passa e o texto fica salvo', () => {
  const inicial = arvoreDe(no('HTML', {}, no('BODY', {}, no('IMG', { src: 'gato.png' }))));
  assert.deepEqual(conferirCodigo(FASE_CODIGO, inicial).faltando,
    ['Toda imagem tem alt.', 'A imagem está dentro de um figure.']);
  const certo = arvoreDe(no('HTML', {}, no('BODY', {}, no('FIGURE', {}, no('IMG', { src: 'gato.png', alt: 'Um gato' })))));
  assert.deepEqual(conferirCodigo(FASE_CODIGO, certo), { acerto: true, faltando: [] });
  const codigo = '<figure><img src="gato.png" alt="Um gato"></figure>';
  const a = registrarAcerto({ concluidos: {}, teoriaVista: [], xp: 0, resolvidos: {} }, FASE_CODIGO.id, 'dicas', { codigo });
  assert.equal(a.estrelas, 2);
  assert.deepEqual(a.progresso.resolvidos[FASE_CODIGO.id], { codigo });
});

// ---------- HTML hostil do jogador (Review Focus 3) ----------

const fonte = (arquivo) => readFileSync(new URL(`../js/fases/${arquivo}`, import.meta.url), 'utf8');

test('js/fases não monta HTML com texto (sem innerHTML, outerHTML = nem insertAdjacentHTML)', () => {
  for (const arquivo of readdirSync(new URL('../js/fases/', import.meta.url))) {
    const src = fonte(arquivo);
    assert.doesNotMatch(src, /innerHTML|insertAdjacentHTML|document\.write|outerHTML\s*=/, arquivo);
  }
});

test('codigo.js: a prévia é um iframe com sandbox vazio, sem allow-scripts', () => {
  const src = fonte('codigo.js');
  assert.doesNotMatch(src, /allow-/, 'nenhuma permissão do sandbox (allow-scripts, allow-same-origin, allow-top-navigation...)');
  assert.match(src, /el\('iframe', \{ sandbox: '',/, 'o sandbox vem antes do srcdoc, já na criação');
});

test('textoConferido corta acima de 20 000 caracteres e avisa', () => {
  assert.equal(LIMITE_CODIGO, 20000);
  assert.deepEqual(textoConferido('<p>oi</p>'), { texto: '<p>oi</p>', cortado: false });
  const enorme = '<p>' + 'a'.repeat(50000) + '</p>';
  const r = textoConferido(enorme);
  assert.equal(r.texto.length, 20000);
  assert.equal(r.cortado, true);
  assert.deepEqual(textoConferido(undefined), { texto: '', cortado: false });
  assert.equal(textoConferido('x'.repeat(20000)).cortado, false, 'exatamente no limite não corta');
});

test('montarCodigo confere o texto cortado (passa pelo textoConferido)', () => {
  const src = fonte('codigo.js');
  assert.match(src, /textoConferido\(caixa\.value\)/);
  assert.match(src, /maxlength: LIMITE_CODIGO/);
});

test('a prévia leva uma CSP que bloqueia tudo menos imagem, mídia e estilo, e tira o que navega ou embute', () => {
  assert.match(CSP_PREVIA, /default-src 'none'/);
  assert.match(CSP_PREVIA, /script-src 'none'/);
  assert.match(CSP_PREVIA, /form-action 'none'/);
  assert.doesNotMatch(CSP_PREVIA, /unsafe-eval|script-src [^;]*https/);
  for (const tag of ['script', 'meta[http-equiv]', 'base', 'iframe', 'object', 'embed', 'frame']) {
    assert.ok(REMOVIDOS_DA_PREVIA.split(',').map((t) => t.trim()).includes(tag), tag);
  }
  const src = fonte('codigo.js');
  assert.match(src, /head\.prepend\(csp\)/, 'a CSP entra como o primeiro filho do head');
});

test('montarCodigo: a prévia de quando a fase abre também usa o corte de 20 000 caracteres', () => {
  const src = fonte('codigo.js');
  assert.match(src, /atualizarPrevia\(textoConferido\(caixa\.value\)\.texto\)/);
  assert.doesNotMatch(src, /atualizarPrevia\(caixa\.value\)/);
});

test('codigo.js: o comentário diz que a limpeza é melhor esforço e a garantia é o sandbox vazio + a CSP', () => {
  assert.match(fonte('codigo.js'), /melhor esforço/);
});
