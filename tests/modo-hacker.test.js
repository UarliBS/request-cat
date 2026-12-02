// Modo hacker (Task 30): o fluxo puro de um mini desafio (trava, restauração e
// ✔), as pré-condições, os segredos plantados de propósito em js/modo-hacker.js
// e o botão do rodapé.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DESAFIOS_HACKER } from '../js/hacker.js';
import { CHAVE, carregarProgresso } from '../js/progresso.js';
import { TRILHAS } from '../js/trilhas/index.js';
import {
  iniciarDesafioHacker, podeAbrirModoHacker, TEXTOS_MODO_HACKER, API_KEY, SEGREDO_BASE64, TERMINAL_HACKER,
  estadoTela,
} from '../js/modo-hacker.js';

const ler = (caminho) => readFileSync(new URL(`../${caminho}`, import.meta.url), 'utf8');
const porId = (id) => DESAFIOS_HACKER.find((d) => d.id === id);

const ORIGINAL = {
  concluidos: { 200: 3, 404: 2 }, teoriaVista: [], xp: 30, som: true, resolvidos: {},
  apelido: 'Miau', skin: 'byte', trilha: 'pedidos', hackeados: ['cadeado'],
};

function storageFalso(inicial = JSON.stringify(ORIGINAL)) {
  const m = new Map();
  if (inicial != null) m.set(CHAVE, inicial);
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    clear: () => m.clear(),
  };
}

function relogioFalso() {
  let t = 0;
  let cb = null;
  return {
    agora: () => t,
    intervalo: (f) => { cb = f; return 1; },
    parar: () => { cb = null; },
    rodando: () => cb !== null,
    avancar(ms) { for (let i = 0; i < ms; i += 500) { t += 500; cb?.(); } },
  };
}

function montar(id, { storage = storageFalso(), progresso = carregarProgresso(storage) } = {}) {
  const rel = relogioFalso();
  const reg = { vitorias: [], derrotas: 0, trava: [] };
  const sessao = iniciarDesafioHacker({
    desafio: porId(id),
    progresso,
    storage,
    pausarSalvamento: (v) => reg.trava.push(v),
    agora: rel.agora,
    intervalo: rel.intervalo,
    parar: rel.parar,
    aoVencer: (p) => reg.vitorias.push(p),
    aoPerder: () => reg.derrotas++,
  });
  if (!sessao.erro) sessao.iniciar();
  return { rel, reg, sessao, storage, progresso };
}

const trapacaXp = (s) => s.setItem(CHAVE, JSON.stringify({ ...ORIGINAL, xp: 9999 }));
const trapacaTrilha = (s) => s.setItem(CHAVE, JSON.stringify({
  ...ORIGINAL, concluidos: Object.fromEntries(TRILHAS[0].fases.map((f) => [f.id, 3])),
}));
const lido = (s) => carregarProgresso(s);

for (const [id, trapaca] of [['xp', trapacaXp], ['trilha', trapacaTrilha]]) {
  test(`${id}: trava o salvamento no começo`, () => {
    const { reg, sessao } = montar(id);
    assert.ok(!sessao.erro);
    assert.deepEqual(reg.trava, [true]);
    sessao.encerrar();
  });

  test(`${id}: trapaceia e perde → o storage volta ao progresso original`, () => {
    const { rel, reg, sessao, storage, progresso } = montar(id);
    rel.avancar(1000);
    storage.setItem(CHAVE, JSON.stringify({ ...ORIGINAL, xp: 50 })); // trapaça que não vence
    rel.avancar(porId(id).tempo * 1000);
    assert.equal(reg.derrotas, 1);
    assert.equal(sessao.ativo(), false);
    assert.deepEqual(lido(storage), progresso);
    assert.deepEqual(reg.trava, [true, false]);
  });

  test(`${id}: trapaceia e desiste (Esc, Fechar) → o storage volta ao original`, () => {
    const { rel, reg, sessao, storage, progresso } = montar(id);
    rel.avancar(1000);
    storage.setItem(CHAVE, JSON.stringify({ ...ORIGINAL, xp: 70, concluidos: {} }));
    sessao.encerrar();
    sessao.encerrar(); // de novo: não quebra nem grava duas vezes errado
    assert.deepEqual(lido(storage), progresso);
    assert.deepEqual(reg.trava, [true, false]);
    rel.avancar(200000);
    assert.equal(reg.derrotas, 0);
    assert.equal(reg.vitorias.length, 0);
  });

  test(`${id}: vence → o storage volta ao original mais o ✔ em hackeados`, () => {
    const { rel, reg, sessao, storage, progresso } = montar(id);
    rel.avancar(1000);
    trapaca(storage);
    rel.avancar(500);
    assert.equal(reg.vitorias.length, 1);
    const esperado = { ...progresso, hackeados: ['cadeado', id] };
    assert.deepEqual(lido(storage), esperado);
    assert.deepEqual(reg.vitorias[0], esperado);
    assert.deepEqual(reg.trava, [true, false]);
    sessao.encerrar(); // fechar depois de vencer não desfaz o ✔
    assert.deepEqual(lido(storage), esperado);
  });

  test(`${id}: storage bloqueado → mensagem clara e o desafio não começa`, () => {
    const bloqueado = { getItem() { throw new Error('SecurityError'); }, setItem() { throw new Error('SecurityError'); } };
    const { reg, sessao } = montar(id, { storage: bloqueado, progresso: carregarProgresso(storageFalso()) });
    assert.equal(sessao.erro, 'Não dá para fazer este desafio com o armazenamento bloqueado.');
    assert.deepEqual(reg.trava, []);
  });
}

test('trilha: com a Trilha 2 já liberada, mensagem e o desafio não começa', () => {
  const concluidos = Object.fromEntries(TRILHAS[0].fases.map((f) => [f.id, 3]));
  const storage = storageFalso(JSON.stringify({ ...ORIGINAL, concluidos }));
  const { reg, sessao } = montar('trilha', { storage });
  assert.equal(sessao.erro, 'Você já liberou a Trilha 2 jogando. Este desafio é para quem ainda não liberou.');
  assert.deepEqual(reg.trava, []);
});

test('xp: hackeados com lixo no storage não quebra a vitória', () => {
  const storage = storageFalso(JSON.stringify({ ...ORIGINAL, hackeados: [1, '', null, 'xp', 'xp'] }));
  const { rel, reg } = montar('xp', { storage });
  storage.setItem(CHAVE, JSON.stringify({ ...ORIGINAL, xp: 10000 }));
  rel.avancar(500);
  assert.deepEqual(lido(storage).hackeados, ['xp']);
  assert.equal(reg.vitorias.length, 1);
});

for (const id of ['cadeado', 'chave', 'base64', 'escondido']) {
  test(`${id}: resposta errada não para o tempo; a certa vence e grava o ✔ (sem trava)`, () => {
    const storage = storageFalso(JSON.stringify({ ...ORIGINAL, hackeados: [] }));
    const { rel, reg, sessao, progresso } = montar(id, { storage });
    assert.deepEqual(reg.trava, []);
    assert.equal(sessao.conferir('não é'), false);
    assert.equal(sessao.ativo(), true);
    rel.avancar(1000);
    assert.equal(sessao.conferir(`  ${porId(id).resposta}  `), true);
    assert.equal(reg.vitorias.length, 1);
    assert.deepEqual(lido(storage), { ...progresso, hackeados: [id] });
    assert.deepEqual(reg.trava, []);
  });
}

// Regressão: o progresso da memória muda no meio (som desligado no topo, fases
// jogadas com a tela minimizada). O fim grava o ATUAL, nunca a foto do começo.
function montarVivo(id) {
  const storage = storageFalso(JSON.stringify({ ...ORIGINAL, hackeados: [] }));
  let memoria = carregarProgresso(storage);
  const rel = relogioFalso();
  const reg = { vitorias: [], derrotas: 0 };
  const sessao = iniciarDesafioHacker({
    desafio: porId(id),
    progresso: memoria,
    obterProgresso: () => memoria,
    storage,
    agora: rel.agora,
    intervalo: rel.intervalo,
    parar: rel.parar,
    aoVencer: (p) => reg.vitorias.push(p),
    aoPerder: () => reg.derrotas++,
  });
  sessao.iniciar();
  rel.avancar(1000);
  // No meio: desliga o som e ganha XP e estrelas numa fase (só na memória).
  memoria = { ...memoria, som: false, xp: memoria.xp + 10, concluidos: { ...memoria.concluidos, 500: 2 } };
  const atual = memoria;
  return { rel, reg, sessao, storage, atual };
}

for (const id of ['xp', 'trilha', 'cadeado']) {
  test(`${id}: vencer grava o progresso ATUAL da memória (som, xp, estrelas) mais o ✔`, () => {
    const { rel, reg, sessao, storage, atual } = montarVivo(id);
    if (id === 'xp') trapacaXp(storage);
    else if (id === 'trilha') trapacaTrilha(storage);
    else sessao.conferir(porId(id).resposta);
    rel.avancar(500);
    const esperado = { ...atual, hackeados: [id] };
    assert.equal(reg.vitorias.length, 1);
    assert.deepEqual(lido(storage), esperado);
    assert.deepEqual(reg.vitorias[0], esperado);
    assert.equal(lido(storage).som, false);
  });
}

for (const id of ['xp', 'trilha']) {
  test(`${id}: perder grava o progresso ATUAL da memória (sem a trapaça)`, () => {
    const { rel, reg, storage, atual } = montarVivo(id);
    storage.setItem(CHAVE, JSON.stringify({ ...ORIGINAL, xp: 50 }));
    rel.avancar(porId(id).tempo * 1000);
    assert.equal(reg.derrotas, 1);
    assert.deepEqual(lido(storage), atual);
  });

  test(`${id}: desistir (Esc, pagehide) grava o progresso ATUAL da memória (sem a trapaça)`, () => {
    const { sessao, storage, atual } = montarVivo(id);
    storage.setItem(CHAVE, JSON.stringify({ ...ORIGINAL, xp: 9999 }));
    sessao.encerrar();
    assert.deepEqual(lido(storage), atual);
  });
}

test('main.js: o mini desafio recebe obterProgresso, o progresso de agora', () => {
  assert.match(ler('js/main.js'), /obterProgresso: \(\) => progresso/);
});

test('resposta: perder não grava nada', () => {
  const storage = storageFalso();
  const { rel, reg } = montar('cadeado', { storage });
  rel.avancar(porId('cadeado').tempo * 1000);
  assert.equal(reg.derrotas, 1);
  assert.equal(storage.getItem(CHAVE), JSON.stringify(ORIGINAL));
});

test('o reinício não passa por aqui (ele tem o fluxo próprio)', () => {
  assert.throws(() => montar('reinicio'));
});

// ---------- Os segredos plantados de propósito ----------

const fonte = ler('js/modo-hacker.js');

test('cadeado: a senha está numa comparação legível em js/modo-hacker.js', () => {
  const m = fonte.match(/if \(senha === '([^']+)'\)/);
  assert.ok(m, 'falta a comparação legível da senha');
  assert.equal(m[1], porId('cadeado').resposta);
});

test('chave: a API_KEY falsa está no código, com aviso de que é falsa', () => {
  const m = fonte.match(/export const API_KEY = '([^']+)';/);
  assert.ok(m, 'falta a constante API_KEY');
  assert.equal(m[1], porId('chave').resposta);
  assert.equal(API_KEY, porId('chave').resposta);
  const linha = fonte.split('\n').findIndex((l) => l.includes('export const API_KEY'));
  const antes = fonte.split('\n').slice(Math.max(0, linha - 4), linha).join(' ');
  assert.match(antes, /FALSA/);
  assert.match(porId('chave').missao, /falsa/);
});

test('base64: o texto codificado decodifica para a resposta', () => {
  const m = fonte.match(/export const SEGREDO_BASE64 = '([A-Za-z0-9+/=]+)';/);
  assert.ok(m);
  assert.equal(atob(m[1]), porId('base64').resposta);
  assert.equal(atob(SEGREDO_BASE64), porId('base64').resposta);
});

test('escondido: o código fica num elemento display: none', () => {
  const m = fonte.match(/style: 'display: none'[^\n]*'Código do admin: ([^']+)'/);
  assert.ok(m, 'falta o elemento escondido com o código');
  assert.equal(m[1], porId('escondido').resposta);
});

test('TERMINAL_HACKER: linhas próprias para cada mini desafio', () => {
  for (const d of DESAFIOS_HACKER.filter((x) => x.id !== 'reinicio')) {
    assert.ok(TERMINAL_HACKER[d.id]?.inicio.length > 0, d.id);
    assert.ok(TERMINAL_HACKER[d.id]?.fim.length > 0, d.id);
  }
});

test('TEXTOS_MODO_HACKER: os avisos do spec', () => {
  assert.equal(TEXTOS_MODO_HACKER.devtools, 'Você vai precisar do DevTools (F12) de um computador.');
  assert.equal(TEXTOS_MODO_HACKER.soNeste, 'Tudo aqui acontece só neste site e no seu navegador.');
  assert.equal(TEXTOS_MODO_HACKER.errado, 'Não é isso.');
  assert.equal(TEXTOS_MODO_HACKER.feito, '✔ hackeado');
  assert.doesNotMatch(JSON.stringify(TEXTOS_MODO_HACKER), /provo[cq]/i);
});

test('js/modo-hacker.js: DOM só via el(), sem innerHTML, sem "provoc"', () => {
  const codigo = fonte.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(codigo, /innerHTML|outerHTML|insertAdjacentHTML/);
  assert.doesNotMatch(fonte, /provo[cq]/i);
});

// ---------- Um diálogo só ----------

test('podeAbrirModoHacker: ignorado com o #dialogo (ou o "Saiba mais") aberto', () => {
  assert.equal(podeAbrirModoHacker({ dialogoAberto: false, infoAberto: false }), true);
  assert.equal(podeAbrirModoHacker({ dialogoAberto: true, infoAberto: false }), false);
  assert.equal(podeAbrirModoHacker({ dialogoAberto: false, infoAberto: true }), false);
});

test('main.js: o Modo hacker usa a guarda e o close do #dialogo devolve o foco à origem', () => {
  const main = ler('js/main.js');
  assert.match(main, /podeAbrirModoHacker\(/);
  const trecho = main.match(/dialogo\.addEventListener\('close'[\s\S]*?\n\}\);/)?.[0] ?? '';
  assert.ok(trecho);
  assert.doesNotMatch(trecho, /botaoReiniciar\.focus/);
  assert.match(trecho, /origem/);
});

// ---------- Página e versão ----------

test('index.html: #botao-modo-hacker no rodapé chama "Mini desafios", sem o 🕵️', () => {
  const html = ler('index.html');
  const rodape = html.slice(html.indexOf('<footer'));
  assert.match(rodape, /<button[^>]*id="botao-modo-hacker"[^>]*>[\s\S]*?Mini desafios<\/button>/);
  assert.doesNotMatch(html, /🕵/);
  assert.doesNotMatch(rodape, /Modo hacker/);
});

test('o gato hacker em pixel art entra no botão do rodapé e na lista, escondido do leitor', () => {
  const main = ler('js/main.js');
  assert.match(main, /botaoModoHacker\.prepend\(desenharGatoHacker\(/);
  const src = ler('js/modo-hacker.js');
  assert.doesNotMatch(src, /🕵/);
  assert.match(src, /desenharGatoHacker\(/);
});

test('título da lista: "Gato hacker"', () => {
  assert.equal(TEXTOS_MODO_HACKER.titulo, 'Gato hacker');
});

test('main.js: os dois botões de som usam a mesma alternarSom()', () => {
  const main = ler('js/main.js');
  assert.match(main, /function alternarSom\(\)/);
  assert.match(main, /botaoSom\.addEventListener\('click', alternarSom\)/);
  assert.equal((main.match(/aoAlternarSom: alternarSom/g) ?? []).length, 2, 'reinício e mini desafio');
  const trecho = main.match(/function alternarSom\(\) \{[\s\S]*?\n\}/)?.[0] ?? '';
  assert.match(trecho, /silenciarTrilha\(\)/, 'desligar para a música');
  assert.match(trecho, /tocarLaco\(trilhaAtual\)/, 'religar retoma a mesma trilha');
  assert.match(trecho, /acelerar\(\)/, 'nos 10 s finais, retoma acelerada');
});

test('main.js: todo cronômetro sorteia a trilha (nunca a espiao fixa)', () => {
  const main = ler('js/main.js');
  assert.doesNotMatch(main, /tocarLaco\('espiao'\)/);
  assert.match(main, /sortearTrilha\(/);
});

test('versão 1.1.0: package.json, import map (com js/modo-hacker.js), main.js e estudos.js', () => {
  assert.equal(JSON.parse(ler('package.json')).version, '1.1.0');
  const html = ler('index.html');
  assert.ok(html.includes('"./js/modo-hacker.js": "./js/modo-hacker.js?v=1.1.0"'));
  assert.ok(html.includes('<script type="module" src="js/main.js?v=1.1.0"></script>'));
  assert.doesNotMatch(html, /v=1\.0\.0/);
  assert.ok(ler('estudos.html').includes('js/estudos.js?v=1.1.0'));
});

test('main.js: recarregar ou fechar a página no meio de um mini desafio restaura o progresso (pagehide, só com sessão)', () => {
  const main = ler('js/main.js');
  const trecho = main.match(/addEventListener\('pagehide'[\s\S]*?\n\}\);/)?.[0] ?? '';
  assert.ok(trecho, 'falta o handler de pagehide');
  assert.match(trecho, /if \(sessao\)/, 'só para o mini desafio (o reinício não regrava)');
  assert.match(trecho, /encerrarDesafio\(\)/);
});

test('main.js: voltar pelo bfcache (pageshow persistido) fecha o diálogo aberto', () => {
  const main = ler('js/main.js');
  const trecho = main.match(/addEventListener\('pageshow'[\s\S]*?\n\}\);/)?.[0] ?? '';
  assert.ok(trecho, 'falta o handler de pageshow');
  assert.match(trecho, /if \(!e\.persisted\) return;/);
  assert.match(trecho, /if \(dialogo\.open \|\| contagem\) fecharDialogo\(\)/, 'aberto ou minimizado');
  // Minimizado não há evento "close": o conteúdo é limpo aqui, sem roubar o foco.
  assert.match(trecho, /if \(!dialogo\.open\) \{\s*dialogo\.replaceChildren\(\);/);
  assert.doesNotMatch(trecho, /\.focus\(/);
});

test('modo-hacker.js: digitar na resposta tira o aria-invalid e limpa o aviso', () => {
  const src = ler('js/modo-hacker.js');
  const trecho = src.match(/oninput:[\s\S]*?\},\n\s*onsubmit/)?.[0] ?? '';
  assert.match(trecho, /removeAttribute\('aria-invalid'\)/);
  assert.match(trecho, /status\.textContent = ''/);
});

test('tela.js: a vitória do hacker abre rolada ao topo (320 px)', () => {
  const src = ler('js/tela.js');
  const trecho = src.match(/export function dialogoHackeado[\s\S]*?\n\}\n/)?.[0] ?? '';
  assert.match(trecho, /d\.scrollTop = 0/);
});

test('xp: encerrar ao esconder a página (pagehide) desfaz a trapaça que ainda não venceu', () => {
  const { rel, sessao, storage, progresso } = montar('xp');
  rel.avancar(1000);
  storage.setItem(CHAVE, JSON.stringify({ ...ORIGINAL, xp: 5000 }));
  sessao.encerrar(); // o que o pagehide chama, via encerrarDesafio
  assert.deepEqual(lido(storage), progresso);
});

// ---------- Minimizar (Task 33) ----------

test('estadoTela: minimizar não encerra; restaurar volta a abrir', () => {
  assert.equal(estadoTela('aberta', 'minimizar'), 'minimizada');
  assert.equal(estadoTela('minimizada', 'restaurar'), 'aberta');
  assert.equal(estadoTela('minimizada', 'minimizar'), 'minimizada');
  assert.equal(estadoTela('aberta', 'restaurar'), 'aberta');
});

test('estadoTela: vencer e perder, aberta ou minimizada, levam ao fim (que reabre)', () => {
  for (const atual of ['aberta', 'minimizada']) {
    assert.equal(estadoTela(atual, 'vencer'), 'fim');
    assert.equal(estadoTela(atual, 'perder'), 'fim');
    assert.equal(estadoTela(atual, 'encerrar'), 'fim');
  }
});

test('estadoTela: o fim não volta (nem minimiza nem restaura); evento desconhecido não muda nada', () => {
  for (const ev of ['minimizar', 'restaurar', 'vencer', 'perder', 'encerrar']) assert.equal(estadoTela('fim', ev), 'fim');
  assert.equal(estadoTela('aberta', 'pular'), 'aberta');
});

test('podeAbrirModoHacker: com um desafio minimizado, a lista não abre', () => {
  assert.equal(podeAbrirModoHacker({ dialogoAberto: false, infoAberto: false, minimizado: true }), false);
});

test('main.js: o close do #dialogo não encerra o desafio quando é o minimizar', () => {
  const main = ler('js/main.js');
  const trecho = main.match(/dialogo\.addEventListener\('close'[\s\S]*?\n\}\);/)?.[0] ?? '';
  const flag = trecho.indexOf('if (minimizando)');
  assert.ok(flag > 0, 'o handler lê a flag minimizando');
  assert.ok(flag < trecho.indexOf('encerrarDesafio()'), 'a flag vem antes do encerrarDesafio');
  assert.match(trecho.slice(flag, trecho.indexOf('encerrarDesafio()')), /return;/);
  const minimizar = main.match(/function minimizar\(\) \{[\s\S]*?\n\}/)?.[0] ?? '';
  assert.ok(minimizar.indexOf('minimizando = true') >= 0, 'liga a flag');
  assert.ok(minimizar.indexOf('minimizando = true') < minimizar.indexOf('dialogo.close()'), 'antes de fechar');
  assert.match(minimizar, /estadoTela\(estado, 'minimizar'\)/);
  assert.doesNotMatch(minimizar, /encerrarDesafio|pararTrilha|silenciarTrilha|pausarSalvamento/, 'minimizar não para nada');
});

test('main.js: o pagehide continua encerrando com a tela minimizada (não depende do diálogo aberto)', () => {
  const main = ler('js/main.js');
  const trecho = main.match(/addEventListener\('pagehide'[\s\S]*?\n\}\);/)?.[0] ?? '';
  assert.match(trecho, /if \(sessao\) encerrarDesafio\(\)/);
  assert.doesNotMatch(trecho, /dialogo\.open|minimiz/);
  const encerrar = main.match(/function encerrarDesafio\(\) \{[\s\S]*?\n\}/)?.[0] ?? '';
  assert.match(encerrar, /removerContagem\(\)/, 'encerrar tira a contagem flutuante');
});

test('main.js: os dois cronômetros minimizam, e vencer ou perder reabre com o resultado', () => {
  const main = ler('js/main.js');
  assert.equal((main.match(/aoMinimizar: minimizar/g) ?? []).length, 2, 'reinício e mini desafio');
  const fim = main.match(/function mostrarFim\([^)]*\) \{[\s\S]*?\n\}/)?.[0] ?? '';
  assert.match(fim, /removerContagem\(\)/);
  assert.match(fim, /if \(!dialogo\.open\) dialogo\.showModal\(\)/);
  for (const nome of ['venceu', 'perdeu', 'miniVenceu', 'miniPerdeu']) {
    const corpo = main.match(new RegExp(`function ${nome}\\([^)]*\\) \\{[\\s\\S]*?\\n\\}`))?.[0] ?? '';
    assert.match(corpo, /mostrarFim\(/, `${nome} chama mostrarFim`);
  }
});

test('main.js: com a tela minimizada, o 🗑️ e os Mini desafios não abrem outro fluxo', () => {
  const main = ler('js/main.js');
  assert.match(main, /if \(dialogo\.open \|\| contagem\) return;/);
  assert.match(main, /minimizado: contagem !== null/);
});

test('main.js: restaurar reabre o mesmo conteúdo com showModal', () => {
  const main = ler('js/main.js');
  const restaurar = main.match(/function restaurar\(\) \{[\s\S]*?\n\}/)?.[0] ?? '';
  assert.match(restaurar, /estadoTela\(estado, 'restaurar'\)/);
  assert.match(restaurar, /dialogo\.showModal\(\)/);
  assert.doesNotMatch(restaurar, /replaceChildren|dialogoTimer|dialogoDesafioHacker/, 'o conteúdo é o mesmo');
});

test('modo-hacker.js: no desafio de resposta o campo tem o autofocus (vale ao reabrir)', () => {
  const src = ler('js/modo-hacker.js');
  const trecho = src.match(/export function dialogoDesafioHacker[\s\S]*?\n\}\n/)?.[0] ?? '';
  assert.match(trecho, /campo\.setAttribute\('autofocus', ''\)/);
});
