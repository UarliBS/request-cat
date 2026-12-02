import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TEMPO_HACKER, criarDesafioHacker, criarCronometro, foiHackeado, DESAFIOS_HACKER, IDS_MINI_DESAFIOS, temMiniDesafioFeito,
} from '../js/hacker.js';
import { CHAVE } from '../js/progresso.js';

const CHEIO = JSON.stringify({ concluidos: { 200: 3 }, teoriaVista: [], xp: 30, som: false, apelido: 'Miau', skin: 'byte' });

function storageFalso(inicial = CHEIO) {
  const m = new Map();
  if (inicial != null) m.set(CHAVE, inicial);
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    clear: () => m.clear(),
  };
}

// Relógio e intervalo falsos: avancar(ms) anda de 500 em 500 ms chamando o intervalo.
function relogioFalso() {
  let t = 0;
  let cb = null;
  let proximoId = 0;
  const r = {
    ms: null,
    parados: [],
    agora: () => t,
    intervalo: (f, ms) => { cb = f; r.ms = ms; return ++proximoId; },
    parar: (id) => { cb = null; r.parados.push(id); },
    rodando: () => cb !== null,
    avancar(ms) {
      for (let i = 0; i < ms; i += 500) { t += 500; cb?.(); }
    },
  };
  return r;
}

function montar(storage = storageFalso()) {
  const rel = relogioFalso();
  const reg = { tiques: [], vitorias: 0, derrotas: 0 };
  const desafio = criarDesafioHacker({
    storage,
    agora: rel.agora,
    intervalo: rel.intervalo,
    parar: rel.parar,
    aoTique: (n) => reg.tiques.push(n),
    aoVencer: () => reg.vitorias++,
    aoPerder: () => reg.derrotas++,
  });
  return { rel, reg, desafio, storage };
}

test('TEMPO_HACKER é 30 segundos', () => {
  assert.equal(TEMPO_HACKER, 30);
});

test('confere a cada 500 ms e fica ativo depois de iniciar', () => {
  const { rel, desafio } = montar();
  assert.equal(desafio.ativo(), false);
  desafio.iniciar();
  assert.equal(rel.ms, 500);
  assert.equal(desafio.ativo(), true);
});

test('vence quando a chave é removida no meio', () => {
  const { rel, reg, desafio, storage } = montar();
  desafio.iniciar();
  rel.avancar(5000);
  assert.equal(reg.vitorias, 0);
  storage.removeItem(CHAVE);
  rel.avancar(500);
  assert.equal(reg.vitorias, 1);
  assert.equal(desafio.ativo(), false);
  assert.equal(rel.rodando(), false);
  rel.avancar(60000);
  assert.equal(reg.vitorias, 1);
  assert.equal(reg.derrotas, 0);
});

test('vence com localStorage.clear()', () => {
  const { rel, reg, desafio, storage } = montar();
  desafio.iniciar();
  rel.avancar(29000);
  storage.clear();
  rel.avancar(500);
  assert.equal(reg.vitorias, 1);
  rel.avancar(5000);
  assert.equal(reg.derrotas, 0);
});

test('vence com progresso vazio (0 XP e nenhuma fase), mesmo com apelido', () => {
  const { rel, reg, desafio, storage } = montar();
  desafio.iniciar();
  storage.setItem(CHAVE, JSON.stringify({ concluidos: {}, teoriaVista: [], xp: 0, apelido: 'Miau', skin: 'byte' }));
  rel.avancar(500);
  assert.equal(reg.vitorias, 1);
});

test('perde aos 30 s, chamando aoPerder uma vez', () => {
  const { rel, reg, desafio } = montar();
  desafio.iniciar();
  rel.avancar(29500);
  assert.equal(reg.derrotas, 0);
  rel.avancar(500);
  assert.equal(reg.derrotas, 1);
  assert.equal(desafio.ativo(), false);
  assert.equal(rel.rodando(), false);
  rel.avancar(10000);
  assert.equal(reg.derrotas, 1);
  assert.equal(reg.vitorias, 0);
});

test('cancelar para tudo e não chama aoPerder nem aoVencer', () => {
  const { rel, reg, desafio, storage } = montar();
  desafio.iniciar();
  rel.avancar(3000);
  const tiques = reg.tiques.length;
  desafio.cancelar();
  assert.equal(desafio.ativo(), false);
  assert.equal(rel.rodando(), false);
  assert.equal(rel.parados.length, 1);
  storage.clear();
  rel.avancar(60000);
  assert.equal(reg.derrotas, 0);
  assert.equal(reg.vitorias, 0);
  assert.equal(reg.tiques.length, tiques);
  assert.doesNotThrow(() => desafio.cancelar());
});

test('aoTique recebe 30…0 sem repetir', () => {
  const { rel, reg, desafio } = montar();
  desafio.iniciar();
  rel.avancar(40000);
  assert.deepEqual(reg.tiques, Array.from({ length: 31 }, (_, i) => 30 - i));
});

test('iniciar duas vezes não cria outro intervalo', () => {
  const { rel, reg, desafio } = montar();
  desafio.iniciar();
  desafio.iniciar();
  rel.avancar(30000);
  assert.equal(reg.derrotas, 1);
  assert.equal(reg.tiques[0], 30);
  assert.equal(reg.tiques.filter((n) => n === 30).length, 1);
});

test('foiHackeado: chave ausente, progresso vazio ou JSON quebrado', () => {
  assert.equal(foiHackeado(storageFalso(null)), true);
  assert.equal(foiHackeado(storageFalso(JSON.stringify({ concluidos: {}, xp: 0 }))), true);
  assert.equal(foiHackeado(storageFalso('{quebrado')), true);
});

test('foiHackeado: com XP ou fase concluída não é vitória', () => {
  assert.equal(foiHackeado(storageFalso()), false);
  assert.equal(foiHackeado(storageFalso(JSON.stringify({ concluidos: {}, xp: 5 }))), false);
  assert.equal(foiHackeado(storageFalso(JSON.stringify({ concluidos: { 404: 1 }, xp: 0 }))), false);
});

test('foiHackeado: storage que lança ou ausente conta como hackeado, sem lançar', () => {
  assert.equal(foiHackeado({ getItem() { throw new Error('bloqueado'); } }), true);
  assert.equal(foiHackeado(null), true);
});

// ---------- Motor genérico (Task 29) ----------

function montarCronometro(extra = {}) {
  const rel = relogioFalso();
  const reg = { tiques: [], vitorias: 0, derrotas: 0 };
  const c = criarCronometro({
    tempo: 45,
    agora: rel.agora,
    intervalo: rel.intervalo,
    parar: rel.parar,
    aoTique: (n) => reg.tiques.push(n),
    aoVencer: () => reg.vitorias++,
    aoPerder: () => reg.derrotas++,
    ...extra,
  });
  return { rel, reg, c };
}

test('criarCronometro: vence quando venceu() fica verdadeira', () => {
  let pronto = false;
  const { rel, reg, c } = montarCronometro({ venceu: () => pronto });
  c.iniciar();
  rel.avancar(2000);
  assert.equal(reg.vitorias, 0);
  pronto = true;
  rel.avancar(500);
  assert.equal(reg.vitorias, 1);
  assert.equal(c.ativo(), false);
  assert.equal(rel.rodando(), false);
});

test('criarCronometro: conferir certo, com espaços nas pontas, vence', () => {
  const { reg, c, rel } = montarCronometro({ resposta: 'miau123' });
  c.iniciar();
  assert.equal(c.conferir('  miau123 \n'), true);
  assert.equal(reg.vitorias, 1);
  assert.equal(c.ativo(), false);
  assert.equal(rel.rodando(), false);
});

test('criarCronometro: conferir errado devolve false e não para o tempo', () => {
  const { reg, c, rel } = montarCronometro({ resposta: 'miau123' });
  c.iniciar();
  assert.equal(c.conferir('Miau123'), false);
  assert.equal(c.conferir(''), false);
  assert.equal(c.conferir(undefined), false);
  assert.equal(c.ativo(), true);
  assert.equal(rel.rodando(), true);
  assert.equal(reg.vitorias, 0);
});

test('criarCronometro: conferir antes de iniciar ou depois de encerrado não faz nada', () => {
  const { reg, c } = montarCronometro({ resposta: 'miau123' });
  assert.equal(c.conferir('miau123'), false);
  c.iniciar();
  c.cancelar();
  assert.equal(c.conferir('miau123'), false);
  assert.equal(reg.vitorias, 0);
  const outro = montarCronometro({ resposta: 'miau123' });
  outro.c.iniciar();
  outro.c.conferir('miau123');
  assert.equal(outro.c.conferir('miau123'), false);
  assert.equal(outro.reg.vitorias, 1);
});

test('criarCronometro: sem resposta, conferir devolve false', () => {
  const { reg, c } = montarCronometro();
  c.iniciar();
  assert.equal(c.conferir('qualquer'), false);
  assert.equal(reg.vitorias, 0);
});

test('criarCronometro: perde no 0, uma vez, com o tempo do desafio', () => {
  const { rel, reg, c } = montarCronometro();
  c.iniciar();
  assert.equal(reg.tiques[0], 45);
  rel.avancar(44500);
  assert.equal(reg.derrotas, 0);
  rel.avancar(500);
  assert.equal(reg.derrotas, 1);
  assert.equal(c.ativo(), false);
  rel.avancar(10000);
  assert.equal(reg.derrotas, 1);
  assert.equal(reg.vitorias, 0);
  assert.equal(c.conferir('x'), false);
});

test('criarCronometro: venceu() que lança não quebra o cronômetro', () => {
  const { rel, reg, c } = montarCronometro({ venceu: () => { throw new Error('storage'); } });
  c.iniciar();
  assert.doesNotThrow(() => rel.avancar(45000));
  assert.equal(reg.derrotas, 1);
});

test('DESAFIOS_HACKER: o reinício, com 30 s, storage, sem restaurar e com lição', () => {
  const r = DESAFIOS_HACKER.find((d) => d.id === 'reinicio');
  assert.ok(r);
  assert.equal(r.nome, 'Apagar o progresso');
  assert.equal(r.tempo, TEMPO_HACKER);
  assert.equal(r.tipo, 'storage');
  assert.equal(r.restaurar, false);
  for (const campo of ['falha', 'missao']) assert.ok(typeof r[campo] === 'string' && r[campo].length > 0, campo);
  assert.ok(r.licao.explorou.length > 0);
  assert.match(r.licao.projetoReal, /servidor/);
  assert.match(r.licao.projetoReal, /token de sessão/);
  const ids = DESAFIOS_HACKER.map((d) => d.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const d of DESAFIOS_HACKER) assert.ok(d.id === 'reinicio' || IDS_MINI_DESAFIOS.includes(d.id), d.id);
});

test('IDS_MINI_DESAFIOS: os 6 do spec, sem o reinício', () => {
  assert.deepEqual(IDS_MINI_DESAFIOS, ['xp', 'trilha', 'cadeado', 'chave', 'base64', 'escondido']);
});

test('temMiniDesafioFeito: só ids conhecidos contam, lixo não quebra', () => {
  assert.equal(temMiniDesafioFeito(['xp']), true);
  assert.equal(temMiniDesafioFeito(['desconhecido', 'escondido']), true);
  assert.equal(temMiniDesafioFeito([]), false);
  assert.equal(temMiniDesafioFeito(['reinicio', 'outro']), false);
  assert.equal(temMiniDesafioFeito(undefined), false);
  assert.equal(temMiniDesafioFeito('xp'), false);
});
