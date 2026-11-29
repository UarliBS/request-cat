import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TRILHAS, TIPOS, trilhaPorId, acharFase } from '../js/trilhas/index.js';
import { DESAFIOS, TEORIA } from '../js/desafios.js';

// Estes testes conferem o formato de toda trilha, sem fixar quantas existem:
// quem criar uma trilha nova só precisa seguir o mesmo formato.

const textoCheio = (v) => typeof v === 'string' && v.trim().length > 0;

test('há trilhas, e a primeira é a Rota dos Pedidos com as fases de DESAFIOS', () => {
  assert.ok(TRILHAS.length > 0);
  assert.equal(TRILHAS[0].id, 'pedidos');
  assert.equal(TRILHAS[0].nome, 'Rota dos Pedidos');
  assert.equal(TRILHAS[0].fases, DESAFIOS);
});

test('ids de trilha são únicos', () => {
  const ids = TRILHAS.map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length, `ids repetidos: ${ids}`);
});

test('ids de fase são únicos entre todas as trilhas (e não colidem com a teoria nem com o laboratório)', () => {
  const ids = [...TRILHAS.flatMap((t) => t.fases.map((f) => f.id)), ...TEORIA.map((t) => t.id)];
  assert.equal(new Set(ids).size, ids.length, `ids repetidos: ${ids}`);
  assert.ok(!ids.includes('laboratorio'), '"laboratorio" é reservado para o nó do laboratório');
});

test('todo tipo de fase é conhecido', () => {
  assert.deepEqual(TIPOS, ['pedido', 'escolha', 'codigo']);
  for (const t of TRILHAS) for (const f of t.fases) assert.ok(TIPOS.includes(f.tipo), `${f.id}: tipo ${f.tipo}`);
});

test('as fases da Rota são do tipo pedido', () => {
  for (const f of trilhaPorId('pedidos').fases) assert.equal(f.tipo, 'pedido', f.id);
});

for (const t of TRILHAS) {
  test(`trilha ${t.id}: nome, boas-vindas e fases`, () => {
    assert.ok(textoCheio(t.nome), 'nome');
    assert.ok(textoCheio(t.boasVindas?.titulo), 'boasVindas.titulo');
    assert.ok(Array.isArray(t.boasVindas.paragrafos) && t.boasVindas.paragrafos.length > 0, 'boasVindas.paragrafos');
    assert.ok(t.boasVindas.paragrafos.every(textoCheio), 'parágrafo sem texto');
    assert.ok(t.fases.length > 0, 'fases');
  });

  test(`trilha ${t.id}: níveis começam em 1, sem pular, e todos têm nome`, () => {
    const niveis = [...new Set(t.fases.map((f) => f.nivel))].sort((a, b) => a - b);
    for (const n of niveis) assert.ok(Number.isInteger(n) && n >= 1, `nível ${n}`);
    niveis.forEach((n, i) => assert.equal(n, i + 1, `níveis ${niveis}`));
    for (const n of niveis) assert.ok(textoCheio(t.niveis[n]), `nome do nível ${n}`);
  });

  test(`trilha ${t.id}: toda fase tem selo (código na Rota, selo nas outras)`, () => {
    for (const f of t.fases) {
      const selo = f.tipo === 'pedido' ? f.codigo : f.selo;
      assert.ok(selo != null && String(selo).trim() !== '', `${f.id}: selo`);
    }
  });
}

test('trilhaPorId: devolve a trilha pedida ou, sem ela, a primeira', () => {
  assert.equal(trilhaPorId('pedidos'), TRILHAS[0]);
  assert.equal(trilhaPorId('xyz'), TRILHAS[0]);
  assert.equal(trilhaPorId(undefined), TRILHAS[0]);
  assert.equal(trilhaPorId(7), TRILHAS[0]);
  assert.equal(trilhaPorId('__proto__'), TRILHAS[0]);
});

test("acharFase('404'): a trilha e a fase", () => {
  const r = acharFase('404');
  assert.equal(r.trilha.id, 'pedidos');
  assert.equal(r.fase, DESAFIOS.find((d) => d.id === '404'));
});

test('acharFase: id desconhecido (ou o laboratório) devolve null', () => {
  assert.equal(acharFase('xyz'), null);
  assert.equal(acharFase('laboratorio'), null);
  assert.equal(acharFase(undefined), null);
});

test('a Oficina de Tags é a segunda aba', () => {
  assert.deepEqual(TRILHAS.map((t) => t.id).slice(0, 2), ['pedidos', 'tags']);
  assert.equal(trilhaPorId('tags').nome, 'Oficina de Tags');
  assert.equal(acharFase('tag-nav').trilha.id, 'tags');
});

// Formato dos tipos novos, em toda trilha (Task 23, revisão): sem isso uma
// fase mal escrita só quebraria na tela.
for (const t of TRILHAS) {
  for (const f of t.fases.filter((x) => x.tipo === 'codigo')) {
    test(`${t.id}/${f.id} (codigo): regras com descrição e conferir`, () => {
      assert.ok(Array.isArray(f.regras) && f.regras.length >= 1, 'pelo menos uma regra');
      for (const r of f.regras) {
        assert.ok(textoCheio(r.descricao), 'descricao em texto');
        assert.equal(typeof r.conferir, 'function', `conferir de "${r.descricao}"`);
      }
      assert.ok(f.inicial === undefined || typeof f.inicial === 'string', 'inicial em texto');
    });
  }
  for (const f of t.fases.filter((x) => x.tipo === 'escolha')) {
    test(`${t.id}/${f.id} (escolha): 3 ou 4 opções, e a resposta é uma delas`, () => {
      assert.ok(Array.isArray(f.opcoes) && f.opcoes.length >= 3 && f.opcoes.length <= 4, '3 ou 4 opções');
      const valores = f.opcoes.map((o) => o.valor);
      assert.equal(new Set(valores).size, valores.length, 'valores repetidos');
      for (const o of f.opcoes) {
        for (const campo of ['valor', 'texto', 'explicacao']) assert.ok(textoCheio(o[campo]), `${o.valor}: ${campo}`);
      }
      assert.ok(valores.includes(f.resposta), `resposta ${f.resposta} fora das opções`);
    });
  }
}

test('rótulos das abas e dependência entre trilhas (Task 26)', () => {
  assert.equal(trilhaPorId('pedidos').rotuloAba, 'Trilha 1');
  assert.equal(trilhaPorId('tags').rotuloAba, 'Trilha 2');
  assert.equal(trilhaPorId('tags').exige, 'pedidos');
  for (const t of TRILHAS) {
    assert.ok(textoCheio(t.rotuloAba), `${t.id}: rotuloAba`);
    if (t.exige) assert.ok(TRILHAS.some((x) => x.id === t.exige && x !== t), `${t.id}: exige uma trilha que existe`);
  }
});
