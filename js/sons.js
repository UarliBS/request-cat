// Efeitos sonoros 8-bit gerados com a Web Audio API (sem arquivos de áudio).
// Cada som é uma lista de notas [frequência em Hz, duração em s, frequência final
// opcional, para varrer o tom]; começa desligado
// e o contexto de áudio só nasce no primeiro som tocado (gesto do usuário).
// Todo som passa por um ganho mestre (o volume, de 0 a 1): o teto de 0,15 por
// nota é o 100%, então nada fica mais alto do que antes do controle de volume.
const VOLUME_MAXIMO = 0.15;
const RAMPA_VOLUME = 0.03; // s: mudar o volume com uma rampa curta não estala

/** Volume válido: número de 0 a 1; qualquer outra coisa devolve `reserva`. */
function limitarVolume(v, reserva) {
  if (typeof v !== 'number' || Number.isNaN(v)) return reserva;
  return Math.min(1, Math.max(0, v));
}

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

// Uma nota: oscilador + envelope curto, ligada ao ganho mestre (`saida`).
// Devolve o oscilador e o ganho (para poder pará-lo).
function nota(ctx, saida, { onda, volume, sustentar = false }, inicio, freq, dur, freqFinal) {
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
  ganho.connect(saida);
  osc.start(inicio);
  osc.stop(inicio + dur + 0.02);
  return { osc, ganho };
}

function agendar(ctx, saida, som) {
  let inicio = ctx.currentTime;
  for (const [freq, dur, freqFinal] of som.notas) {
    nota(ctx, saida, som, inicio, freq, dur, freqFinal);
    inicio += dur;
  }
}

// ---------- Trilhas em laço ----------

const midi = (m) => 440 * 2 ** ((m - 69) / 12);
// Um compasso de baixo em colcheias: [fundamental, quinta, nota de passagem]
// no desenho  F . F Q . F P Q  (o "." é pausa).
const compassoBaixo = (base, f, q, p) => [[base, f], [base + 2, f], [base + 3, q], [base + 5, f], [base + 6, p], [base + 7, q]]
  .map(([passo, m]) => [passo, m, 0.8]);

// Trilha de espião original (ré menor, ~132 bpm, 4 compassos de 8 colcheias):
// - baixo ostinato em staccato: Ré m | Ré m | Si♭ | Lá (dominante, volta ao Ré);
// - motivo cromático subindo meio tom por vez no fim do 2º compasso
//   (Lá–Si♭–Si–Dó–Dó♯–Ré) e no fim do 4º (Fá–Fá♯–Sol–Sol♯–Lá);
// - "stinger": um agudo que despenca (Lá5→Lá4) na última colcheia do laço.
// Cada nota: [passo (colcheia 0–31), nota MIDI, duração em passos, nota MIDI final opcional].
const LACOS = {
  espiao: {
    passo: 60 / 132 / 2,
    passos: 32,
    vozes: [
      { onda: 'square', volume: 0.06, notas: [
        ...compassoBaixo(0, 50, 57, 60), // Ré3 Lá3 Dó4
        ...compassoBaixo(8, 50, 57, 60),
        ...compassoBaixo(16, 46, 53, 56), // Si♭2 Fá3 Lá♭3
        ...compassoBaixo(24, 45, 52, 55), // Lá2 Mi3 Sol3
      ] },
      { onda: 'triangle', volume: 0.08, notas: [
        [12, 69, 0.9], [13, 70, 0.9], [14, 71, 0.9], [15, 72, 0.9], [16, 73, 1.8], [18, 74, 1.8],
        [26, 65, 0.9], [27, 66, 0.9], [28, 67, 0.9], [29, 68, 0.9], [30, 69, 0.9],
      ] },
      { onda: 'sawtooth', volume: 0.07, notas: [[31, 93, 1, 81]] },
    ],
  },
  // Perseguição, original (mi menor, ~152 bpm, mais rápida que a espião):
  // - baixo pulsante: uma colcheia curta em TODO passo, com salto de oitava
  //   no tempo 2 e no fim de cada compasso: Mi m | Mi m | Dó | Ré (i–i–VI–VII);
  // - melodia em "golpes" sincopados que DESCEM a partir do agudo (ritmo
  //   2-1-3-2 colcheias, sem nota repetida no começo), e a 2ª metade de cada
  //   par de compassos responde descendo e para no Si4 (a quinta do Mi m no
  //   compasso 2, a sexta sobre o Ré no 4), que deixa a frase em aberto;
  // - "radar": um agudo que SOBE (Dó6→Dó7) no último passo, o contrário do
  //   stinger da espião, que despenca.
  perseguicao: {
    passo: 60 / 152 / 2,
    passos: 32,
    vozes: [
      { onda: 'square', volume: 0.06, notas: [40, 40, 36, 38].flatMap((r, c) => (
        [r, r, r + 12, r, r, r, r + 12, r + 10].map((m, i) => [c * 8 + i, m, 0.55])
      )) },
      { onda: 'triangle', volume: 0.07, notas: [
        [0, 76, 1.5], [2, 74, 0.8], [3, 71, 2], [6, 72, 1], // Mi5 Ré5 Si4 · Dó5
        [8, 74, 1], [10, 71, 1], [11, 69, 1], [12, 67, 2], [14, 71, 1], // Ré5 Si4 Lá4 Sol4 Si4
        [16, 79, 1.5], [18, 76, 0.8], [19, 72, 2], [22, 74, 1], // Sol5 Mi5 Dó5 · Ré5
        [24, 78, 1], [26, 74, 1], [27, 69, 1], [28, 74, 1.5], [30, 71, 1], // Fá♯5 Ré5 Lá4 Ré5 Si4
      ] },
      { onda: 'sawtooth', volume: 0.05, notas: [[31, 84, 1, 96]] },
    ],
  },
  // Infiltração, original (fá menor, ~96 bpm, mais lenta e misteriosa):
  // - poucas notas graves e longas, com silêncio entre elas: Fá | Fá (com o
  //   Mi natural, a sensível) | Ré♭ | Dó, como passos no escuro;
  // - "gotas" agudas raras e curtas, uma delas no Si natural (o trítono contra
  //   o Fá do baixo), que dá o clima de suspense;
  // - fecha o laço com Dó5→Ré♭5, meio tom que fica no ar.
  infiltracao: {
    passo: 60 / 96 / 2,
    passos: 32,
    vozes: [
      { onda: 'triangle', volume: 0.08, notas: [
        [0, 41, 3], [5, 44, 1], // Fá2 · Lá♭2
        [8, 41, 3], [13, 40, 1.5], // Fá2 · Mi2
        [16, 37, 3], [21, 41, 1], // Ré♭2 · Fá2
        [24, 36, 3], [29, 40, 1], // Dó2 · Mi2
      ] },
      { onda: 'square', volume: 0.04, notas: [
        [3, 72, 0.5], [11, 68, 0.5], [19, 71, 0.5], [27, 72, 0.5], [28, 73, 1.5],
      ] },
    ],
  },
};
// Para os testes compararem andamento e densidade das trilhas.
export { LACOS };
const ACELERACAO = 1.5;
const ANTECEDENCIA = 1; // segundos agendados à frente em cada bloco
const INTERVALO_BLOCO = 500; // ms entre blocos (sobra folga antes de acabar o agendado)
const INERTE = Object.freeze({ parar() {}, acelerar() {} });

// Notas de cada passo do laço, já em Hz.
function eventosPorPasso({ passos, vozes }) {
  const porPasso = Array.from({ length: passos }, () => []);
  for (const voz of vozes) {
    for (const [passo, m, dur, mFinal] of voz.notas) {
      porPasso[passo].push({ voz, freq: midi(m), dur, freqFinal: mFinal && midi(mFinal) });
    }
  }
  return porPasso;
}

const RELOGIO_PADRAO = {
  setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms),
  clearTimeout: (id) => globalThis.clearTimeout(id),
};

/**
 * Sons do jogo. `volume` (0 a 1, padrão 1) é o volume mestre inicial;
 * `definirVolume(v)` o muda na hora, inclusive nas trilhas que estão tocando.
 */
export function criarSons(ligadoInicial, {
  criarContexto = contextoPadrao, relogio = RELOGIO_PADRAO, volume: volumeInicial = 1,
} = {}) {
  let ligado = Boolean(ligadoInicial);
  let volume = limitarVolume(volumeInicial, 1);
  let ctx;
  let mestre; // o GainNode geral: todas as notas passam por ele até o destino
  let indisponivel = false;
  const lacos = new Set(); // laços tocando agora

  // Cria o contexto no primeiro uso; devolve false se não há áudio.
  function prontoParaTocar() {
    if (!ligado || indisponivel) return false;
    if (!ctx) {
      ctx = criarContexto();
      if (!ctx) { indisponivel = true; return false; }
      mestre = ctx.createGain();
      mestre.gain.value = volume;
      mestre.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume()?.catch?.(() => {});
    return true;
  }

  function tocar(nome) {
    const som = SONS[nome];
    if (!ligado || !som || indisponivel) return;
    try {
      if (prontoParaTocar()) agendar(ctx, mestre, som);
    } catch {
      indisponivel = !ctx;
    }
  }

  /**
   * Toca um laço até `parar()`. Agenda ~1 s à frente por bloco (setTimeout),
   * guardando os osciladores para cortá-los na hora. `acelerar()` deixa os
   * próximos blocos 1,5× mais rápidos. Sem som, devolve funções que não fazem nada.
   */
  function tocarLaco(nome) {
    const laco = LACOS[nome];
    if (!ligado || !laco || indisponivel) return INERTE;
    try {
      if (!prontoParaTocar()) return INERTE;
    } catch {
      indisponivel = !ctx;
      return INERTE;
    }
    const eventos = eventosPorPasso(laco);
    const oscs = new Map(); // oscilador -> seu ganho
    let passo = laco.passo;
    let i = 0;
    let cursor = ctx.currentTime + 0.05;
    let timer;
    let ativo = true;

    function bloco() {
      timer = undefined;
      if (!ativo) return;
      try {
        const agora = ctx.currentTime;
        if (cursor < agora) cursor = agora + 0.02; // aba em segundo plano atrasou o bloco
        while (cursor < agora + ANTECEDENCIA) {
          for (const { voz, freq, dur, freqFinal } of eventos[i]) {
            const { osc, ganho } = nota(ctx, mestre, voz, cursor, freq, dur * passo, freqFinal);
            oscs.set(osc, ganho);
            osc.onended = () => oscs.delete(osc);
          }
          cursor += passo;
          i = (i + 1) % laco.passos;
        }
      } catch {
        controle.parar();
        return;
      }
      timer = relogio.setTimeout(bloco, INTERVALO_BLOCO);
    }

    const controle = {
      parar() {
        if (!ativo) return;
        ativo = false;
        lacos.delete(controle);
        if (timer !== undefined) relogio.clearTimeout(timer);
        timer = undefined;
        const agora = ctx.currentTime;
        // Desce o volume em ~25 ms antes de parar: cortar seco estala.
        for (const [osc, ganho] of oscs) {
          try {
            ganho.gain.cancelScheduledValues(agora);
            ganho.gain.setValueAtTime(ganho.gain.value, agora);
            ganho.gain.linearRampToValueAtTime(0.0001, agora + 0.025);
            osc.stop(agora + 0.03);
          } catch { /* já parado */ }
        }
        oscs.clear();
      },
      acelerar() {
        passo = laco.passo / ACELERACAO;
      },
    };
    lacos.add(controle);
    bloco();
    return controle;
  }

  return {
    tocar,
    tocarLaco,
    ligado: () => ligado,
    volume: () => volume,
    /** Limita a 0–1 e aplica no ganho mestre com uma rampa de ~30 ms (lixo é ignorado). */
    definirVolume(v) {
      volume = limitarVolume(v, volume);
      if (!mestre) return volume; // sem contexto ainda: o ganho nasce com este volume
      try {
        const agora = ctx.currentTime;
        mestre.gain.cancelScheduledValues(agora);
        mestre.gain.setValueAtTime(mestre.gain.value, agora);
        mestre.gain.linearRampToValueAtTime(volume, agora + RAMPA_VOLUME);
      } catch { /* contexto fechado: o próximo som usa o volume novo */ }
      return volume;
    },
    alternar() {
      ligado = !ligado;
      // Desligar corta as trilhas; religar não as retoma.
      if (!ligado) [...lacos].forEach((l) => l.parar());
      return ligado;
    },
  };
}
