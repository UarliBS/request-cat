import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAVE, carregarProgresso, salvarProgresso, registrarAcerto, registrarTeoria, nivelLiberado, definirPerfil,
  reiniciarProgresso, definirTrilha, faseLiberada, trilhaCompleta, trilhaLiberada, trilhaExigida, trilhaAberta, podeAbrirFase,
  marcarHackeado,
} from '../js/progresso.js';
import { TRILHAS, trilhaPorId } from '../js/trilhas/index.js';
import { DESAFIOS } from '../js/desafios.js';
import { SKINS } from '../js/skins.js';

const vazio = () => ({
  concluidos: {}, teoriaVista: [], xp: 0, som: false, resolvidos: {}, apelido: null, skin: null, trilha: 'pedidos',
  hackeados: [], volume: 1,
});
const falso = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v) };
};

test('ida e volta preserva o objeto', () => {
  const s = falso();
  const p = {
    concluidos: { 200: 3 }, teoriaVista: ['418'], xp: 35, som: true, apelido: 'Miau', skin: SKINS[1].id, trilha: 'pedidos',
    hackeados: ['xp', 'cadeado'], volume: 0.4,
    resolvidos: { 200: { metodo: 'GET', url: 'https://httpbin.org/get', cabecalhosTexto: '', corpo: '' } },
  };
  salvarProgresso(p, s);
  assert.deepEqual(carregarProgresso(s), p);
  assert.ok(CHAVE);
});

test('getItem que lança devolve o padrão', () => {
  assert.deepEqual(carregarProgresso({ getItem() { throw new Error('x'); } }), vazio());
});

test('JSON quebrado devolve o padrão', () => {
  assert.deepEqual(carregarProgresso({ getItem: () => '{quebrado' }), vazio());
});

test('storage ausente ou JSON de forma errada devolve o padrão', () => {
  assert.deepEqual(carregarProgresso(null), vazio());
  assert.deepEqual(carregarProgresso({ getItem: () => 'null' }), vazio());
  assert.deepEqual(carregarProgresso({ getItem: () => '{"xp":5}' }), { ...vazio(), xp: 5 });
});

test('setItem que lança não propaga', () => {
  assert.doesNotThrow(() => salvarProgresso(vazio(), { setItem() { throw new Error('x'); } }));
  assert.doesNotThrow(() => salvarProgresso(vazio(), null));
});

const pedidoA = { metodo: 'GET', url: 'https://httpbin.org/status/200', cabecalhosTexto: '', corpo: '' };
const pedidoB = { metodo: 'POST', url: 'https://httpbin.org/post', cabecalhosTexto: 'Content-Type: application/json', corpo: '{"a":1}' };

test('a primeira conclusão dá XP, guarda as estrelas e o pedido, e não muta', () => {
  const p0 = vazio();
  const a = registrarAcerto(p0, '200', 'dicas', pedidoA);
  assert.equal(a.estrelas, 2);
  assert.equal(a.melhor, 2);
  assert.equal(a.xpGanho, 20);
  assert.equal(a.repeticao, false);
  assert.equal(a.progresso.xp, 20);
  assert.equal(a.progresso.concluidos['200'], 2);
  assert.deepEqual(a.progresso.resolvidos['200'], pedidoA);
  assert.deepEqual(p0, vazio());
});

test('refazer com 3★ depois de 1★ dá 0 XP e mantém as estrelas salvas', () => {
  const a = registrarAcerto(vazio(), '200', 'passo', pedidoA);
  const b = registrarAcerto(a.progresso, '200', 'sem', pedidoB);
  assert.equal(b.xpGanho, 0);
  assert.equal(b.repeticao, true);
  assert.equal(b.estrelas, 3); // as desta tentativa
  assert.equal(b.melhor, 1);
  assert.equal(b.progresso.concluidos['200'], 1);
  assert.equal(b.progresso.xp, 10);
  // O pedido salvo passa a ser o último que acertou.
  assert.deepEqual(b.progresso.resolvidos['200'], pedidoB);
  assert.deepEqual(a.progresso.resolvidos['200'], pedidoA);
});

test('registrarAcerto aceita progresso antigo sem resolvidos e pedido ausente', () => {
  const antigo = { concluidos: {}, teoriaVista: [], xp: 0, som: false };
  const r = registrarAcerto(antigo, '404', 'sem');
  assert.equal(r.xpGanho, 30);
  assert.deepEqual(r.progresso.resolvidos, {}); // sem pedido não há o que guardar
  assert.deepEqual(r.progresso.concluidos, { 404: 3 });
});

test('resolvidos corrompido carrega como {}', () => {
  const carregar = (resolvidos) =>
    carregarProgresso({ getItem: () => JSON.stringify({ ...vazio(), resolvidos }) }).resolvidos;
  assert.deepEqual(carregar('x'), {});
  assert.deepEqual(carregar([1]), {});
  assert.deepEqual(carregar(null), {});
  assert.deepEqual(carregar({ 200: 'GET' }), {});
  assert.deepEqual(carregar({ 200: { ...pedidoA, url: 5 } }), {});
  assert.deepEqual(carregar({ 200: { metodo: 'GET', url: 'x', cabecalhosTexto: '' } }), {});
  assert.deepEqual(carregar({ 200: pedidoA }), { 200: pedidoA });
});

test('progresso antigo, sem resolvidos, carrega mantendo fases e XP', () => {
  const antigo = { concluidos: { 200: 3, 404: 1 }, teoriaVista: ['418'], xp: 45, som: true };
  assert.deepEqual(
    carregarProgresso({ getItem: () => JSON.stringify(antigo) }),
    { ...antigo, resolvidos: {}, apelido: null, skin: null, trilha: 'pedidos', hackeados: [], volume: 1 },
  );
});

// ---------- Motor de trilhas (Task 22) ----------

const guardado = (obj) => ({ getItem: () => JSON.stringify(obj) });

test('progresso da 1.0.0 sem trilha carrega na Rota', () => {
  // Formato exato da 1.0.0: sem `trilha`, resolvidos só com pedidos.
  const v100 = {
    concluidos: { 200: 3, 404: 2, 201: 1 }, teoriaVista: ['418'], xp: 65, som: true, apelido: 'Miau', skin: SKINS[0].id,
    resolvidos: { 200: pedidoA, 201: pedidoB },
  };
  const p = carregarProgresso(guardado(v100));
  assert.equal(p.trilha, 'pedidos');
  assert.deepEqual(p.concluidos, v100.concluidos); // nenhuma estrela perdida
  assert.equal(p.xp, 65); // nem XP
  assert.deepEqual(p.resolvidos, v100.resolvidos);
  assert.deepEqual(p, { ...v100, trilha: 'pedidos', hackeados: [], volume: 1 });
});

test('trilha inválida (número) vira pedidos', () => {
  for (const trilha of [7, null, true, [], {}, '']) {
    assert.equal(carregarProgresso(guardado({ ...vazio(), trilha })).trilha, 'pedidos', JSON.stringify(trilha));
  }
});

test('trilha que é texto é aceita como está (o motor resolve ids desconhecidos)', () => {
  assert.equal(carregarProgresso(guardado({ ...vazio(), trilha: 'tags' })).trilha, 'tags');
  assert.equal(carregarProgresso(guardado({ ...vazio(), trilha: 'xyz' })).trilha, 'xyz');
});

test('resolvidos com uma entrada inválida descarta só ela', () => {
  const resolvidos = {
    200: pedidoA, // válido
    404: 'GET', // lixo
    201: { ...pedidoB, url: 5 }, // pedido quebrado
    405: null,
    'tag-nav': { opcao: 'nav' }, // formatos dos outros tipos, em ids que não são da Rota
    'tag-esqueleto': { codigo: '<header></header>' },
    'flag-fonte': { flag: true },
    'tag-x': { opcao: 3 }, // opção que não é texto
    'flag-y': { flag: 'sim' }, // flag que não é true
  };
  assert.deepEqual(carregarProgresso(guardado({ ...vazio(), resolvidos })).resolvidos, {
    200: pedidoA,
    'tag-nav': { opcao: 'nav' },
    'tag-esqueleto': { codigo: '<header></header>' },
    'flag-fonte': { flag: true },
  });
});

test('resolvidos com o formato de outro tipo numa fase da Rota é descartado', () => {
  const resolvidos = { 200: { codigo: '<p>oi</p>' }, 404: { flag: true }, 201: pedidoB };
  assert.deepEqual(carregarProgresso(guardado({ ...vazio(), resolvidos })).resolvidos, { 201: pedidoB });
});

test('concluidos com ids de fases que não existem carrega sem quebrar, e estrelas que não são número somem', () => {
  const p = carregarProgresso(guardado({ ...vazio(), concluidos: { 200: 3, 'fase-velha': 2, 404: 'muitas', 201: null } }));
  assert.deepEqual(p.concluidos, { 200: 3, 'fase-velha': 2 });
  assert.equal(nivelLiberado(p, 2), false);
});

test('registrarAcerto guarda { codigo }', () => {
  const r = registrarAcerto(vazio(), 'tag-esqueleto', 'sem', { codigo: '<main></main>' });
  assert.deepEqual(r.progresso.resolvidos['tag-esqueleto'], { codigo: '<main></main>' });
  assert.equal(r.xpGanho, 30);
});

test('registrarAcerto guarda { opcao } e { flag: true }', () => {
  const a = registrarAcerto(vazio(), 'tag-nav', 'dicas', { opcao: 'nav' });
  assert.deepEqual(a.progresso.resolvidos['tag-nav'], { opcao: 'nav' });
  const b = registrarAcerto(a.progresso, 'flag-fonte', 'passo', { flag: true });
  assert.deepEqual(b.progresso.resolvidos['flag-fonte'], { flag: true });
  assert.equal(b.progresso.xp, 30);
});

test('registrarAcerto normaliza pelo tipo real da fase, não pelas chaves', () => {
  // '200' é um pedido: um resolvido com cara de outro tipo vira pedido (campos crus do formulário).
  const a = registrarAcerto(vazio(), '200', 'sem', { codigo: '<p>oi</p>', metodo: 'GET', url: 'u' });
  assert.deepEqual(a.progresso.resolvidos['200'], { metodo: 'GET', url: 'u', cabecalhosTexto: '', corpo: '' });
  // Sem nenhum campo de pedido, não guarda nada; o acerto conta igual.
  const b = registrarAcerto(vazio(), '200', 'sem', { flag: true });
  assert.deepEqual(b.progresso.resolvidos, {});
  assert.equal(b.progresso.concluidos['200'], 3);
});

test('registrarAcerto: flag precisa ser true; formato errado numa fase desconhecida não é guardado', () => {
  for (const ruim of [{ flag: 'sim' }, { flag: 1 }, { flag: false }, { codigo: 5 }, { opcao: null }]) {
    const r = registrarAcerto(vazio(), 'fase-desconhecida', 'sem', ruim);
    assert.deepEqual(r.progresso.resolvidos, {}, JSON.stringify(ruim));
    assert.equal(r.progresso.concluidos['fase-desconhecida'], 3);
  }
});

test('registrarAcerto: o que ele guarda carrega de volta igual', () => {
  const s = falso();
  let p = vazio();
  p = registrarAcerto(p, '200', 'sem', pedidoA).progresso;
  p = registrarAcerto(p, 'tag-nav', 'sem', { opcao: 'nav' }).progresso;
  p = registrarAcerto(p, 'tag-esqueleto', 'sem', { codigo: '<nav></nav>' }).progresso;
  p = registrarAcerto(p, 'flag-fonte', 'sem', { flag: true }).progresso;
  salvarProgresso(p, s);
  assert.deepEqual(carregarProgresso(s), p);
});

test('definirTrilha', () => {
  const p0 = vazio();
  const p1 = definirTrilha(p0, 'pedidos');
  assert.equal(p1.trilha, 'pedidos');
  assert.notEqual(p1, p0); // novo objeto
  assert.deepEqual(p0, vazio()); // não muta
  assert.equal(definirTrilha(p0, 'xyz').trilha, 'pedidos'); // id que não existe cai na primeira trilha
  assert.deepEqual({ ...definirTrilha({ ...p0, xp: 40 }, 'pedidos'), trilha: undefined }, { ...p0, xp: 40, trilha: undefined });
});

test('reiniciarProgresso mantém a trilha escolhida', () => {
  const r = reiniciarProgresso({ ...vazio(), trilha: 'tags', xp: 30, concluidos: { 'tag-nav': 3 } });
  assert.equal(r.trilha, 'tags');
  assert.equal(r.xp, 0);
  assert.deepEqual(r.concluidos, {});
});

test('registrarTeoria dá XP só na primeira vez', () => {
  const a = registrarTeoria(vazio(), '418');
  assert.equal(a.xpGanho, 5);
  assert.deepEqual(a.progresso.teoriaVista, ['418']);
  const b = registrarTeoria(a.progresso, '418');
  assert.equal(b.xpGanho, 0);
  assert.deepEqual(b.progresso.teoriaVista, ['418']);
});

test('nivelLiberado', () => {
  assert.equal(nivelLiberado(vazio(), 1), true);
  const p = (ids) => ({ ...vazio(), concluidos: Object.fromEntries(ids.map((i) => [i, 1])) });
  assert.equal(nivelLiberado(p(['200', '404']), 2), false);
  assert.equal(nivelLiberado(p(['200', '404', '201']), 2), true);
  assert.equal(nivelLiberado(p(['200', '404', '201']), 3), false);
  assert.equal(nivelLiberado(p(['200', '404', '201', '405', '401']), 3), false);
  assert.equal(nivelLiberado(p(['200', '404', '201', '405', '401', '302']), 3), true);
});

test('localStorage global que lança no acesso não quebra', (t) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() { throw new Error('SecurityError'); },
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  });
  assert.deepEqual(carregarProgresso(), vazio());
  assert.doesNotThrow(() => salvarProgresso(vazio()));
});

test('definirPerfil apara o apelido e guarda a skin, sem mutar', () => {
  const p0 = { ...vazio(), xp: 40, concluidos: { 200: 3 } };
  const r = definirPerfil(p0, '  Miau  ', SKINS[2].id);
  assert.equal(r.ok, true);
  assert.equal(r.progresso.apelido, 'Miau');
  assert.equal(r.progresso.skin, SKINS[2].id);
  assert.equal(r.progresso.xp, 40);
  assert.deepEqual(r.progresso.concluidos, { 200: 3 });
  assert.equal(p0.apelido, null);
});

test('definirPerfil recusa apelido vazio ou só com espaços', () => {
  for (const apelido of ['', '   ', '\t\n', null, undefined, 5]) {
    const r = definirPerfil(vazio(), apelido, SKINS[0].id);
    assert.equal(r.ok, false, JSON.stringify(apelido));
    assert.ok(typeof r.erro === 'string' && r.erro);
  }
});

test('definirPerfil aceita 16 caracteres e recusa 17', () => {
  assert.equal(definirPerfil(vazio(), 'a'.repeat(16), SKINS[0].id).ok, true);
  const r = definirPerfil(vazio(), 'a'.repeat(17), SKINS[0].id);
  assert.equal(r.ok, false);
  assert.match(r.erro, /16/);
});

test('definirPerfil recusa skin inexistente', () => {
  for (const skin of ['gato-fantasma', null, undefined, 3]) {
    const r = definirPerfil(vazio(), 'Miau', skin);
    assert.equal(r.ok, false, String(skin));
    assert.ok(r.erro);
  }
});

test('definirPerfil guarda HTML como texto puro', () => {
  assert.equal(definirPerfil(vazio(), '<b>x</b>', SKINS[0].id).progresso.apelido, '<b>x</b>');
});

test('carregarProgresso: apelido ou skin inválidos viram null', () => {
  const carregar = (extra) => carregarProgresso({ getItem: () => JSON.stringify({ ...vazio(), xp: 10, ...extra }) });
  assert.equal(carregar({ apelido: 5 }).apelido, null);
  assert.equal(carregar({ apelido: { a: 1 } }).apelido, null);
  assert.equal(carregar({ apelido: '   ' }).apelido, null);
  assert.equal(carregar({ apelido: 'a'.repeat(17) }).apelido, null);
  assert.equal(carregar({ apelido: 'Miau' }).apelido, 'Miau');
  assert.equal(carregar({ skin: 'gato-fantasma' }).skin, null);
  assert.equal(carregar({ skin: 7 }).skin, null);
  assert.equal(carregar({ skin: SKINS[3].id }).skin, SKINS[3].id);
  assert.equal(carregar({ apelido: 5 }).xp, 10);
});

test('reiniciarProgresso zera fases, XP, teoria e pedidos, mas mantém apelido, skin, som e volume', () => {
  const p = {
    concluidos: { 200: 3, 404: 2 }, teoriaVista: ['418'], xp: 55, som: true, apelido: 'Miau', skin: SKINS[2].id, volume: 0.35,
    resolvidos: { 200: { metodo: 'GET', url: 'https://httpbin.org/get', cabecalhosTexto: '', corpo: '' } },
  };
  const copia = structuredClone(p);
  const r = reiniciarProgresso(p);
  assert.deepEqual(r, { ...vazio(), som: true, apelido: 'Miau', skin: SKINS[2].id, volume: 0.35 });
  assert.deepEqual(p, copia); // não muta
  assert.notEqual(r.concluidos, p.concluidos);
});

test('reiniciarProgresso de progresso sem perfil fica no padrão', () => {
  assert.deepEqual(reiniciarProgresso({ concluidos: { 200: 1 }, teoriaVista: [], xp: 10, som: false }), vazio());
});

// ---------- Progressão em fila (Task 26) ----------

const feitos = (ids) => ({ ...vazio(), concluidos: Object.fromEntries(ids.map((i) => [i, 2])) });
const TAGS_FASES = trilhaPorId('tags').fases;
const tudoDaRota = () => DESAFIOS.map((d) => d.id);

test('faseLiberada: progresso vazio libera só a primeira fase', () => {
  const abertas = DESAFIOS.filter((d) => faseLiberada(vazio(), DESAFIOS, d.id)).map((d) => d.id);
  assert.deepEqual(abertas, ['200']);
  assert.equal(faseLiberada(vazio(), TAGS_FASES, TAGS_FASES[0].id), true);
  assert.equal(faseLiberada(vazio(), TAGS_FASES, TAGS_FASES[1].id), false);
});

test('faseLiberada: com a 1ª fase feita, a 2ª libera (e a 3ª não)', () => {
  const p = feitos(['200']);
  assert.equal(faseLiberada(p, DESAFIOS, '404'), true);
  assert.equal(faseLiberada(p, DESAFIOS, '201'), false);
});

test('faseLiberada: a fila atravessa os níveis (a 1ª do Nível 2 libera com a última do Nível 1)', () => {
  assert.equal(faseLiberada(feitos(['200', '404', '201']), DESAFIOS, '405'), true);
  assert.equal(faseLiberada(feitos(['200', '404']), DESAFIOS, '405'), false);
});

test('faseLiberada: progresso fora de ordem (404 feito, 200 não)', () => {
  const p = feitos(['404']);
  assert.equal(faseLiberada(p, DESAFIOS, '200'), true, '200 é a primeira');
  assert.equal(faseLiberada(p, DESAFIOS, '404'), true, '404 está feita');
  assert.equal(faseLiberada(p, DESAFIOS, '201'), true, '201 vem depois de uma feita');
  assert.equal(faseLiberada(p, DESAFIOS, '405'), false);
});

test('faseLiberada: id inexistente (ou de outra trilha) devolve false', () => {
  assert.equal(faseLiberada(vazio(), DESAFIOS, 'nao-existe'), false);
  assert.equal(faseLiberada(feitos(['nao-existe']), DESAFIOS, 'nao-existe'), false);
  assert.equal(faseLiberada(vazio(), DESAFIOS, TAGS_FASES[0].id), false);
});

test('trilhaCompleta: todas as fases concluídas (o laboratório não conta)', () => {
  const rota = trilhaPorId('pedidos');
  assert.equal(trilhaCompleta(vazio(), rota), false);
  assert.equal(trilhaCompleta(feitos(tudoDaRota().slice(1)), rota), false);
  assert.equal(trilhaCompleta(feitos(tudoDaRota()), rota), true);
});

test('trilhaLiberada: a primeira sempre; tags só com a Rota inteira feita', () => {
  assert.equal(trilhaLiberada(vazio(), TRILHAS, 'pedidos'), true);
  assert.equal(trilhaLiberada(vazio(), TRILHAS, 'tags'), false);
  assert.equal(trilhaLiberada(feitos(tudoDaRota().slice(0, -1)), TRILHAS, 'tags'), false);
  assert.equal(trilhaLiberada(feitos(tudoDaRota()), TRILHAS, 'tags'), true);
  // Fases da Trilha 2 feitas não liberam a Trilha 2 sozinhas.
  assert.equal(trilhaLiberada(feitos(TAGS_FASES.map((f) => f.id)), TRILHAS, 'tags'), false);
  assert.equal(trilhaLiberada(vazio(), TRILHAS, 'nao-existe'), false);
});

test('trilhaLiberada: sem `exige`, vale a trilha anterior da lista', () => {
  const a = { id: 'a', fases: [{ id: 'a1' }] };
  const b = { id: 'b', fases: [{ id: 'b1' }] };
  const c = { id: 'c', fases: [{ id: 'c1' }] };
  const lista = [a, b, c];
  assert.equal(trilhaLiberada(feitos(['a1']), lista, 'b'), true);
  assert.equal(trilhaLiberada(feitos(['a1']), lista, 'c'), false);
  assert.equal(trilhaLiberada(feitos(['b1']), lista, 'c'), true);
});

test('trilhaExigida: a de `exige` ou, sem ela, a anterior da lista', () => {
  assert.equal(trilhaExigida(TRILHAS, 'tags')?.id, 'pedidos');
  assert.equal(trilhaExigida(TRILHAS, 'pedidos'), undefined);
  const a = { id: 'a', fases: [] };
  const b = { id: 'b', fases: [] };
  const c = { id: 'c', exige: 'a', fases: [] };
  assert.equal(trilhaExigida([a, b, c], 'b'), a);
  assert.equal(trilhaExigida([a, b, c], 'c'), a);
  assert.equal(trilhaExigida([a, b, c], 'nao-existe'), undefined);
});

test('trilhaAberta: trilha salva bloqueada (ou desconhecida) vira a primeira liberada', () => {
  assert.equal(trilhaAberta({ ...vazio(), trilha: 'tags' }, TRILHAS), 'pedidos');
  assert.equal(trilhaAberta({ ...vazio(), trilha: 'lixo' }, TRILHAS), 'pedidos');
  assert.equal(trilhaAberta({ ...feitos(tudoDaRota()), trilha: 'tags' }, TRILHAS), 'tags');
  assert.equal(trilhaAberta({ ...feitos(tudoDaRota()), trilha: 'pedidos' }, TRILHAS), 'pedidos');
});

test('podeAbrirFase: o escolher recusa fase bloqueada, de trilha bloqueada ou inexistente', () => {
  assert.equal(podeAbrirFase(vazio(), '200'), true);
  assert.equal(podeAbrirFase(vazio(), '404'), false);
  assert.equal(podeAbrirFase(vazio(), 'nao-existe'), false);
  assert.equal(podeAbrirFase(feitos(['404']), '404'), true, 'concluída fora de ordem continua aberta');
  assert.equal(podeAbrirFase(vazio(), TAGS_FASES[0].id), false, 'Trilha 2 bloqueada');
  assert.equal(podeAbrirFase(feitos(tudoDaRota()), TAGS_FASES[0].id), true);
  assert.equal(podeAbrirFase(feitos(tudoDaRota()), TAGS_FASES[1].id), false);
});

// ---------- Mini desafios hackeados (Task 29) ----------

const comHackeados = (hackeados) => ({ getItem: () => JSON.stringify({ xp: 10, hackeados }) });

test('hackeados: progresso antigo sem o campo carrega com []', () => {
  assert.deepEqual(carregarProgresso({ getItem: () => '{"xp":5}' }).hackeados, []);
});

test('hackeados: lixo é descartado (não string, vazia, duplicata) e o máximo é 20', () => {
  assert.deepEqual(carregarProgresso(comHackeados(['xp', 7, '', 'xp', null, { a: 1 }, 'cadeado', '   '])).hackeados, ['xp', 'cadeado']);
  const muitos = Array.from({ length: 25 }, (_, i) => `id-${i}`);
  const r = carregarProgresso(comHackeados(muitos)).hackeados;
  assert.equal(r.length, 20);
  assert.deepEqual(r, muitos.slice(0, 20));
  assert.deepEqual(carregarProgresso(comHackeados('xp')).hackeados, []);
  assert.deepEqual(carregarProgresso(comHackeados({ 0: 'xp' })).hackeados, []);
  assert.equal(carregarProgresso(comHackeados(5)).xp, 10); // o resto do progresso fica
});

test('reiniciarProgresso mantém hackeados', () => {
  const r = reiniciarProgresso({ ...vazio(), xp: 30, concluidos: { 200: 3 }, hackeados: ['xp', 'base64'] });
  assert.deepEqual(r.hackeados, ['xp', 'base64']);
  assert.equal(r.xp, 0);
  assert.deepEqual(reiniciarProgresso({ concluidos: {}, xp: 5 }).hackeados, []);
});

test('marcarHackeado acrescenta sem duplicar e sem mutar', () => {
  const p0 = vazio();
  const p1 = marcarHackeado(p0, 'xp');
  assert.deepEqual(p1.hackeados, ['xp']);
  assert.deepEqual(p0.hackeados, []);
  assert.equal(marcarHackeado(p1, 'xp').hackeados.length, 1);
  assert.deepEqual(marcarHackeado(p1, 'cadeado').hackeados, ['xp', 'cadeado']);
  assert.deepEqual(marcarHackeado({ xp: 0, concluidos: {} }, 'xp').hackeados, ['xp']); // sem o campo
});

// ---------- Volume (Task 36) ----------

test('volume: progresso sem volume carrega com 1', () => {
  const semVolume = { ...vazio() };
  delete semVolume.volume;
  assert.equal(carregarProgresso(guardado(semVolume)).volume, 1);
  assert.equal(carregarProgresso(falso()).volume, 1); // nada salvo
});

test('volume: lixo ou fora de 0–1 vira 1, e um valor válido fica', () => {
  for (const volume of ['x', 2, -0.1, null, true, [], {}, NaN, '0.5']) {
    assert.equal(carregarProgresso(guardado({ ...vazio(), volume })).volume, 1, String(volume));
  }
  for (const volume of [0, 0.4, 1]) {
    assert.equal(carregarProgresso(guardado({ ...vazio(), volume })).volume, volume);
  }
});

test('reiniciarProgresso: volume inválido no objeto vira 1', () => {
  assert.equal(reiniciarProgresso({ ...vazio(), volume: 'x' }).volume, 1);
  assert.equal(reiniciarProgresso({ ...vazio(), volume: 0 }).volume, 0);
});
