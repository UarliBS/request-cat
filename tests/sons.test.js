import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarSons } from '../js/sons.js';

function falso() {
  const reg = { contextos: 0, oscs: [], ganhos: [], resumos: 0 };
  const criarContexto = () => {
    reg.contextos++;
    return {
      state: 'suspended',
      currentTime: 0,
      destination: {},
      resume() { reg.resumos++; return Promise.reject(new Error('x')); },
      createOscillator() {
        const o = { type: '', frequency: { value: 0, fim: null, setValueAtTime(v) { o.frequency.value = v; },
          linearRampToValueAtTime(v) { o.frequency.fim = v; } },
          connect() {}, start() {}, stop() {} };
        reg.oscs.push(o);
        return o;
      },
      createGain() {
        const g = { valores: [], gain: {
          setValueAtTime(v) { g.valores.push(v); },
          linearRampToValueAtTime(v) { g.valores.push(v); },
          exponentialRampToValueAtTime(v) { g.valores.push(v); },
        }, connect() {} };
        reg.ganhos.push(g);
        return g;
      },
    };
  };
  return { reg, criarContexto };
}

test('desligado: tocar não cria contexto', () => {
  const { reg, criarContexto } = falso();
  const s = criarSons(false, { criarContexto });
  s.tocar('acerto');
  assert.equal(reg.contextos, 0);
});

test('ligado: cria um contexto no primeiro tocar e reaproveita', () => {
  const { reg, criarContexto } = falso();
  const s = criarSons(true, { criarContexto });
  s.tocar('clique');
  s.tocar('erro');
  assert.equal(reg.contextos, 1);
  assert.ok(reg.resumos >= 1);
});

test('alternar devolve o novo estado e ligado() acompanha', () => {
  const { reg, criarContexto } = falso();
  const s = criarSons(false, { criarContexto });
  assert.equal(s.ligado(), false);
  assert.equal(s.alternar(), true);
  assert.equal(s.ligado(), true);
  assert.equal(s.alternar(), false);
  s.tocar('clique');
  assert.equal(reg.contextos, 0);
});

test('sem Web Audio, tocar não lança', () => {
  const s = criarSons(true, { criarContexto: () => { throw new Error('sem audio'); } });
  assert.doesNotThrow(() => s.tocar('acerto'));
  const t = criarSons(true, { criarContexto: () => undefined });
  assert.doesNotThrow(() => t.tocar('acerto'));
});

test('nome desconhecido não faz nada', () => {
  const { reg, criarContexto } = falso();
  const s = criarSons(true, { criarContexto });
  assert.doesNotThrow(() => s.tocar('nada'));
  assert.equal(reg.oscs.length, 0);
});

test('o ganho nunca passa de 0,15', () => {
  const { reg, criarContexto } = falso();
  const s = criarSons(true, { criarContexto });
  for (const n of ['clique', 'carregando', 'acerto', 'erro', 'dica', 'desbloqueio']) s.tocar(n);
  const todos = reg.ganhos.flatMap((g) => g.valores);
  assert.ok(todos.length > 0);
  assert.ok(Math.max(...todos) <= 0.15);
});

test('acerto: 4 notas ascendentes', () => {
  const { reg, criarContexto } = falso();
  criarSons(true, { criarContexto }).tocar('acerto');
  const f = reg.oscs.map((o) => o.frequency.value);
  assert.equal(f.length, 4);
  for (let i = 1; i < f.length; i++) assert.ok(f[i] > f[i - 1]);
});

test('erro usa sawtooth, 2 notas descendentes', () => {
  const { reg, criarContexto } = falso();
  criarSons(true, { criarContexto }).tocar('erro');
  assert.equal(reg.oscs.length, 2);
  assert.ok(reg.oscs.every((o) => o.type === 'sawtooth'));
  assert.ok(reg.oscs[1].frequency.value < reg.oscs[0].frequency.value);
});

test('desbloqueio tem 5 notas', () => {
  const { reg, criarContexto } = falso();
  criarSons(true, { criarContexto }).tocar('desbloqueio');
  assert.equal(reg.oscs.length, 5);
});

test('sirene: varredura alternada grave/aguda de cerca de 2 s', () => {
  const { reg, criarContexto } = falso();
  criarSons(true, { criarContexto }).tocar('sirene');
  assert.ok(reg.oscs.length >= 4);
  // cada trecho varre: começa num tom e termina no outro, alternando sobe/desce
  const sobe = reg.oscs.map((o) => {
    assert.ok(typeof o.frequency.fim === 'number', 'cada nota da sirene varre a frequência');
    return o.frequency.fim > o.frequency.value;
  });
  for (let i = 1; i < sobe.length; i++) assert.notEqual(sobe[i], sobe[i - 1]);
});

test('sirene: dura cerca de 2 s e o ganho fica no limite de 0,15', () => {
  const { reg, criarContexto } = falso();
  const inicios = [];
  const ctx = criarContexto;
  const s = criarSons(true, {
    criarContexto: () => {
      const c = ctx();
      const criar = c.createOscillator.bind(c);
      c.createOscillator = () => {
        const o = criar();
        o.start = (t) => inicios.push(t);
        o.stop = (t) => inicios.push(t);
        return o;
      };
      return c;
    },
  });
  s.tocar('sirene');
  const total = Math.max(...inicios) - Math.min(...inicios);
  assert.ok(total >= 1.5 && total <= 2.5, `duração ${total}s`);
  const todos = reg.ganhos.flatMap((g) => g.valores);
  assert.ok(todos.length > 0);
  assert.ok(Math.max(...todos) <= 0.15);
});

test('sirene não toca com o som desligado', () => {
  const { reg, criarContexto } = falso();
  const s = criarSons(false, { criarContexto });
  s.tocar('sirene');
  assert.equal(reg.contextos, 0);
  assert.equal(reg.oscs.length, 0);
});
