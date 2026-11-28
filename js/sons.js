// Efeitos sonoros 8-bit gerados com a Web Audio API (sem arquivos de áudio).
// Cada som é uma lista de notas [frequência em Hz, duração em s, frequência final
// opcional, para varrer o tom]; começa desligado
// e o contexto de áudio só nasce no primeiro som tocado (gesto do usuário).
const VOLUME_MAXIMO = 0.15;

const SONS = {
  clique: { onda: 'square', volume: 0.06, notas: [[880, 0.04]] },
  carregando: { onda: 'triangle', volume: 0.08, notas: [[440, 0.06], [554, 0.06]] },
  acerto: { onda: 'square', volume: 0.12, notas: [[523, 0.09], [659, 0.09], [784, 0.09], [1047, 0.18]] },
  erro: { onda: 'sawtooth', volume: 0.12, notas: [[196, 0.12], [147, 0.12]] },
  dica: { onda: 'triangle', volume: 0.1, notas: [[660, 0.07], [880, 0.1]] },
  desbloqueio: { onda: 'square', volume: 0.12, notas: [[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.1], [1319, 0.25]] },
  // Sirene da polícia gatinho: sobe e desce rápido entre dois agudos, ~2 s.
  // `sustentar` segura o volume até o fim de cada trecho, sem o decaimento das notas.
  sirene: { onda: 'triangle', volume: 0.12, sustentar: true, notas: [
    [900, 0.25, 1400], [1400, 0.25, 900], [900, 0.25, 1400], [1400, 0.25, 900],
    [900, 0.25, 1400], [1400, 0.25, 900], [900, 0.25, 1400], [1400, 0.25, 900],
  ] },
};

function contextoPadrao() {
  const Construtor = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  return Construtor ? new Construtor() : undefined;
}

function agendar(ctx, { onda, volume, notas, sustentar = false }) {
  let inicio = ctx.currentTime;
  for (const [freq, dur, freqFinal] of notas) {
    const osc = ctx.createOscillator();
    const ganho = ctx.createGain();
    const pico = Math.min(volume, VOLUME_MAXIMO);
    osc.type = onda;
    osc.frequency.setValueAtTime(freq, inicio);
    if (freqFinal) osc.frequency.linearRampToValueAtTime(freqFinal, inicio + dur);
    ganho.gain.setValueAtTime(0.0001, inicio);
    ganho.gain.linearRampToValueAtTime(pico, inicio + 0.01);
    if (sustentar) ganho.gain.setValueAtTime(pico, inicio + dur - 0.04);
    ganho.gain.exponentialRampToValueAtTime(0.0001, inicio + dur);
    osc.connect(ganho);
    ganho.connect(ctx.destination);
    osc.start(inicio);
    osc.stop(inicio + dur + 0.02);
    inicio += dur;
  }
}

export function criarSons(ligadoInicial, { criarContexto = contextoPadrao } = {}) {
  let ligado = Boolean(ligadoInicial);
  let ctx;
  let indisponivel = false;

  function tocar(nome) {
    const som = SONS[nome];
    if (!ligado || !som || indisponivel) return;
    try {
      if (!ctx) {
        ctx = criarContexto();
        if (!ctx) { indisponivel = true; return; }
      }
      if (ctx.state === 'suspended') ctx.resume()?.catch?.(() => {});
      agendar(ctx, som);
    } catch {
      indisponivel = !ctx;
    }
  }

  return {
    tocar,
    ligado: () => ligado,
    alternar() {
      ligado = !ligado;
      return ligado;
    },
  };
}
