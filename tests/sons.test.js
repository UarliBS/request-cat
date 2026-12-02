import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarSons, LACOS } from '../js/sons.js';

function falso() {
  const reg = { contextos: 0, oscs: [], ganhos: [], resumos: 0, destino: { nome: 'destino' } };
  // O ganho mestre é o único ligado ao destino; os outros são os das notas.
  reg.mestre = () => reg.ganhos.find((g) => g.alvo === reg.destino);
  reg.notas = () => reg.ganhos.filter((g) => g.alvo !== reg.destino);
  const criarContexto = () => {
    reg.contextos++;
    return {
      state: 'suspended',
      currentTime: 0,
      destination: reg.destino,
      resume() { reg.resumos++; return Promise.reject(new Error('x')); },
      createOscillator() {
        const o = { type: '', frequency: { value: 0, fim: null, setValueAtTime(v) { o.frequency.value = v; },
          linearRampToValueAtTime(v) { o.frequency.fim = v; } },
          connect() {}, start(t) { o.inicio = t; }, stop(t) { o.paradas.push(t); }, paradas: [] };
        reg.oscs.push(o);
        return o;
      },
      createGain() {
        const g = { valores: [], rampas: [], cancelou: 0, gain: {
          value: 0.3,
          cancelScheduledValues() { g.cancelou++; },
          setValueAtTime(v) { g.valores.push(v); },
          linearRampToValueAtTime(v, t) { g.valores.push(v); g.rampas.push([v, t]); },
          exponentialRampToValueAtTime(v) { g.valores.push(v); },
        }, connect(alvo) { g.alvo = alvo; } };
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
  const todos = reg.notas().flatMap((g) => g.valores);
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
  const todos = reg.notas().flatMap((g) => g.valores);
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

// Relógio falso: guarda os setTimeout para rodar à mão.
function relogioFalso() {
  const pendentes = new Map();
  let id = 0;
  return {
    pendentes,
    setTimeout(fn) { pendentes.set(++id, fn); return id; },
    clearTimeout(i) { pendentes.delete(i); },
    rodar() {
      const fns = [...pendentes.values()];
      pendentes.clear();
      fns.forEach((fn) => fn());
    },
  };
}

function laco(ligado = true) {
  const f = falso();
  let ctx;
  const criarContexto = () => { ctx = f.criarContexto(); return ctx; };
  const relogio = relogioFalso();
  const s = criarSons(ligado, { criarContexto, relogio });
  return { ...f, s, relogio, ctx: () => ctx };
}

test('tocarLaco agenda osciladores e segue agendando em blocos', () => {
  const { reg, s, relogio, ctx } = laco();
  s.tocarLaco('espiao');
  const primeiro = reg.oscs.length;
  assert.ok(primeiro > 0);
  assert.ok(relogio.pendentes.size > 0, 'próximo bloco agendado');
  ctx().currentTime = 1;
  relogio.rodar();
  assert.ok(reg.oscs.length > primeiro);
});

test('parar para todos os osciladores e nada é agendado depois', () => {
  const { reg, s, relogio, ctx } = laco();
  const t = s.tocarLaco('espiao');
  ctx().currentTime = 0.5;
  t.parar();
  assert.ok(reg.oscs.every((o) => o.paradas.at(-1) === 0.53), 'cada oscilador para 30 ms depois, sem estalo');
  assert.ok(reg.notas().every((g) => g.cancelou === 1 && g.rampas.at(-1)[0] === 0.0001 && g.rampas.at(-1)[1] === 0.525),
    'o ganho desce a ~0 em 25 ms antes de parar');
  const antes = reg.oscs.length;
  ctx().currentTime = 2;
  relogio.rodar();
  assert.equal(relogio.pendentes.size, 0);
  assert.equal(reg.oscs.length, antes);
});

test('parar duas vezes não lança', () => {
  const { s } = laco();
  const t = s.tocarLaco('espiao');
  assert.doesNotThrow(() => { t.parar(); t.parar(); });
});

test('laço com o som desligado não agenda nada e devolve funções inertes', () => {
  const { reg, s, relogio } = laco(false);
  const t = s.tocarLaco('espiao');
  assert.equal(reg.contextos, 0);
  assert.equal(relogio.pendentes.size, 0);
  assert.doesNotThrow(() => { t.acelerar(); t.parar(); });
});

test('laço sem Web Audio ou com nome desconhecido não lança', () => {
  const s = criarSons(true, { criarContexto: () => undefined, relogio: relogioFalso() });
  assert.doesNotThrow(() => { const t = s.tocarLaco('espiao'); t.acelerar(); t.parar(); });
  const { reg, s: s2 } = laco();
  assert.doesNotThrow(() => s2.tocarLaco('nada').parar());
  assert.equal(reg.oscs.length, 0);
});

test('desligar o som no meio para o laço; ligar de novo não o reinicia', () => {
  const { reg, s, relogio, ctx } = laco();
  s.tocarLaco('espiao');
  s.alternar();
  assert.equal(relogio.pendentes.size, 0);
  assert.ok(reg.oscs.every((o) => o.paradas.length >= 2));
  const antes = reg.oscs.length;
  s.alternar();
  ctx().currentTime = 3;
  relogio.rodar();
  assert.equal(reg.oscs.length, antes);
});

test('acelerar encurta as notas dos próximos blocos', () => {
  const duracoes = (acelera) => {
    const { reg, s, relogio, ctx } = laco();
    const t = s.tocarLaco('espiao');
    if (acelera) t.acelerar();
    const ini = reg.oscs.length;
    ctx().currentTime = 1;
    relogio.rodar();
    return reg.oscs.slice(ini).length;
  };
  // no mesmo intervalo de tempo, o andamento mais rápido cabe mais notas
  assert.ok(duracoes(true) > duracoes(false));
});

test('trilha: ganho de todas as notas no máximo 0,15 e a trilha abaixo de 0,08', () => {
  const { reg, s, relogio, ctx } = laco();
  const t = s.tocarLaco('espiao');
  t.acelerar();
  for (let i = 1; i <= 10; i++) { ctx().currentTime = i; relogio.rodar(); }
  const todos = reg.notas().flatMap((g) => g.valores);
  assert.ok(todos.length > 0);
  assert.ok(Math.max(...todos) <= 0.08);
  t.parar();
});

test('tocar("espiao") como efeito avulso não faz nada (é só laço)', () => {
  const { reg, criarContexto } = falso();
  criarSons(true, { criarContexto }).tocar('espiao');
  assert.equal(reg.oscs.length, 0);
});

// ---------- Trilhas novas (Task 32) ----------

for (const nome of ['perseguicao', 'infiltracao']) {
  test(`tocarLaco('${nome}') agenda osciladores, segue em blocos e para`, () => {
    const { reg, s, relogio, ctx } = laco();
    const t = s.tocarLaco(nome);
    const primeiro = reg.oscs.length;
    assert.ok(primeiro > 0, 'agendou notas');
    for (let i = 1; i <= 4; i++) { ctx().currentTime = i; relogio.rodar(); }
    assert.ok(reg.oscs.length > primeiro, 'próximos blocos');
    t.parar();
    assert.equal(relogio.pendentes.size, 0);
  });

  test(`${nome}: ganho de cada nota no máximo 0,15 e a trilha abaixo de 0,08`, () => {
    const { reg, s, relogio, ctx } = laco();
    const t = s.tocarLaco(nome);
    t.acelerar();
    for (let i = 1; i <= 10; i++) { ctx().currentTime = i; relogio.rodar(); }
    const todos = reg.notas().flatMap((g) => g.valores);
    assert.ok(todos.length > 0);
    assert.ok(Math.max(...todos) <= 0.08);
    t.parar();
  });

  test(`tocar('${nome}') como efeito avulso não faz nada`, () => {
    const { reg, criarContexto } = falso();
    criarSons(true, { criarContexto }).tocar(nome);
    assert.equal(reg.oscs.length, 0);
  });
}

test('perseguicao é mais rápida que espiao, e infiltracao mais lenta', () => {
  assert.ok(LACOS.perseguicao.passo < LACOS.espiao.passo);
  assert.ok(LACOS.infiltracao.passo > LACOS.espiao.passo);
  // Infiltração: notas esparsas (menos notas por passo que a espião).
  const densidade = (l) => l.vozes.reduce((n, v) => n + v.notas.length, 0) / l.passos;
  assert.ok(densidade(LACOS.infiltracao) < densidade(LACOS.espiao));
});

test('as três trilhas são diferentes entre si', () => {
  const assinatura = (l) => JSON.stringify(l.vozes.map((v) => v.notas));
  const a = ['espiao', 'perseguicao', 'infiltracao'].map((n) => assinatura(LACOS[n]));
  assert.equal(new Set(a).size, 3);
});

test('perseguicao: a cabeça da melodia não tem o desenho de tema conhecido (3-3-2-2 com uníssono, +3m, +4J)', () => {
  const mel = LACOS.perseguicao.vozes.find((v) => v.onda === 'triangle').notas;
  for (const inicio of [0, 16]) {
    const cabeca = mel.filter(([p]) => p >= inicio && p < inicio + 12).slice(0, 4);
    const ritmo = cabeca.slice(1).map(([p], i) => p - cabeca[i][0]);
    const intervalos = cabeca.slice(1).map(([, m], i) => m - cabeca[i][1]);
    assert.notDeepEqual(ritmo, [3, 3, 2], `ritmo no passo ${inicio}`);
    assert.notDeepEqual(intervalos, [0, 3, 2], `contorno no passo ${inicio}`);
    assert.notEqual(intervalos[0], 0, `começa sem nota repetida no passo ${inicio}`);
  }
});

// ---------- Volume mestre (Task 36) ----------

test('volume: começa em 1 e definirVolume limita a 0–1', () => {
  const s = criarSons(true, { criarContexto: falso().criarContexto });
  assert.equal(s.volume(), 1);
  s.definirVolume(0.4);
  assert.equal(s.volume(), 0.4);
  s.definirVolume(2);
  assert.equal(s.volume(), 1);
  s.definirVolume(-1);
  assert.equal(s.volume(), 0);
  s.definirVolume('x');
  assert.equal(s.volume(), 0, 'lixo não muda o volume');
});

test('o volume inicial vem da opção volume (limitado)', () => {
  assert.equal(criarSons(true, { volume: 0.3, criarContexto: falso().criarContexto }).volume(), 0.3);
  assert.equal(criarSons(true, { volume: 5, criarContexto: falso().criarContexto }).volume(), 1);
  assert.equal(criarSons(true, { volume: 'x', criarContexto: falso().criarContexto }).volume(), 1);
});

test('toda nota passa pelo ganho mestre, que é o único ligado ao destino', () => {
  const { reg, criarContexto } = falso();
  const s = criarSons(true, { criarContexto, volume: 0.6 });
  s.tocar('acerto');
  s.tocar('sirene');
  const mestre = reg.mestre();
  assert.ok(mestre, 'falta o ganho mestre ligado ao destino');
  assert.equal(reg.ganhos.filter((g) => g.alvo === reg.destino).length, 1, 'um ganho mestre só');
  assert.equal(mestre.gain.value, 0.6, 'nasce no volume atual');
  assert.ok(reg.notas().length > 0);
  assert.ok(reg.notas().every((g) => g.alvo === mestre), 'nenhuma nota vai direto ao destino');
});

test('definirVolume no meio de um laço faz uma rampa curta no ganho mestre, sem reiniciar o laço', () => {
  const { reg, s, relogio, ctx } = laco();
  const t = s.tocarLaco('espiao');
  const oscsAntes = reg.oscs.length;
  const pendentes = relogio.pendentes.size;
  ctx().currentTime = 2;
  s.definirVolume(0.25);
  const mestre = reg.mestre();
  assert.deepEqual(mestre.rampas.at(-1), [0.25, 2.03], 'rampa de ~30 ms até o volume novo');
  assert.ok(mestre.cancelou >= 1, 'cancela a rampa anterior');
  assert.equal(reg.oscs.length, oscsAntes, 'não agenda notas de novo');
  assert.equal(relogio.pendentes.size, pendentes, 'o laço segue com o mesmo bloco');
  assert.ok(reg.oscs.every((o) => o.paradas.length === 1), 'nenhuma nota cortada');
  t.parar();
});

test('definirVolume antes do primeiro som não cria o contexto de áudio', () => {
  const { reg, criarContexto } = falso();
  const s = criarSons(true, { criarContexto });
  s.definirVolume(0.5);
  assert.equal(reg.contextos, 0);
  s.tocar('clique');
  assert.equal(reg.mestre().gain.value, 0.5);
});

test('com o volume máximo, nenhuma nota passa de 0,15 (o teto de antes)', () => {
  const { reg, criarContexto } = falso();
  const s = criarSons(true, { criarContexto, volume: 1 });
  for (const n of ['clique', 'acerto', 'sirene']) s.tocar(n);
  assert.ok(Math.max(...reg.notas().flatMap((g) => g.valores)) <= 0.15);
  assert.ok(reg.mestre().gain.value <= 1);
});
