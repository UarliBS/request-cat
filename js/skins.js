// Skins do gato do jogador: pixel art própria, desenhada de uma grade 24×24.
// A parte pura (SKINS, pixelsDaSkin) roda no Node; desenharSkin usa o DOM.

export const GRADE = 24;

// Meia cabeça e corpo (colunas 0–11); a outra metade é o espelho.
// Legenda: o contorno, f pelo, b barriga/focinho, i orelha por dentro,
// e olho, w brilho do olho, n nariz, c bochecha, m boca.
const METADE = [
  '............', // 0
  '............', // 1
  '............', // 2
  '...oo.......', // 3
  '..oiio......', // 4
  '..oiifo.....', // 5
  '..oiiffooooo', // 6
  '..offfffffff', // 7
  '.offfffffff', // 8
  '.offfffffff', // 9
  '.offfeefffff', // 10
  '.offfeefffff', // 11
  '.offfeeffbbn', // 12
  '.offccffbbbm', // 13
  '.offffffbbmb', // 14
  '..offfffffff', // 15
  '...ooooooooo', // 16
  '.....offfffb', // 17
  '....offfffbb', // 18
  '....offfffbb', // 19
  '....offfobbo', // 20
  '....offfobbo', // 21
  '.....ooooooo', // 22
  '............', // 23
].map((l) => l.padEnd(12, 'f'));

// Brilho do olho, sempre no canto de cima à esquerda de cada olho.
const BRILHOS = [[5, 10], [17, 10]];

// Rabo enrolado do lado direito (x, y, tipo); s = ponta.
const RABO = [
  [20, 22, 'o'], [21, 22, 'o'],
  [20, 21, 'f'], [21, 21, 'f'], [22, 21, 'o'],
  [20, 20, 'o'], [21, 20, 'f'], [22, 20, 'o'],
  [20, 19, 'o'], [21, 19, 'f'], [22, 19, 'o'],
  [20, 18, 'o'], [21, 18, 'f'], [22, 18, 'o'],
  [20, 17, 'o'], [21, 17, 's'], [22, 17, 'o'],
  [21, 16, 'o'],
];

function base() {
  const g = Array.from({ length: GRADE }, () => Array(GRADE).fill('.'));
  METADE.forEach((linha, y) => {
    [...linha].forEach((t, x) => {
      g[y][x] = t;
      g[y][GRADE - 1 - x] = t;
    });
  });
  for (const [x, y, t] of RABO) g[y][x] = t;
  for (const [x, y] of BRILHOS) g[y][x] = 'w';
  return g;
}

// Padrões de pelagem: devolvem a cor de cada pixel de pelo.
const PADROES = {
  liso: () => 'f',
  rajado: (x, y) => {
    // "M" na testa, riscos nas bochechas, listras no corpo e no rabo
    if (y === 7 && (x === 9 || x === 11 || x === 12 || x === 14)) return 's';
    if (y === 8 && (x === 10 || x === 11 || x === 12 || x === 13)) return 's';
    if ((y === 9 || y === 12) && (x <= 3 || x >= 20)) return 's';
    if ((y === 18 || y === 20) && (x <= 6 || (x >= 17 && x <= 19))) return 's';
    if (x >= 21 && (y === 19 || y === 21)) return 's';
    return 'f';
  },
  tricolor: (x, y) => {
    if (x <= 9 && y <= 9 && !(y >= 8 && x >= 8)) return 's'; // mancha laranja no olho esquerdo e orelha
    if (x >= 14 && x <= 19 && y >= 17) return 'p'; // mancha escura no corpo
    if (x >= 20 && y <= 21 && y >= 17) return 'p'; // rabo
    if (x >= 18 && y >= 13 && y <= 15) return 'p';
    return 'f';
  },
  siames: (x, y) => {
    if (y <= 7) return 's'; // orelhas e topo
    if (y >= 13 && y <= 14 && x >= 6 && x <= 17) return 'm'; // bochechas do focinho
    if (x >= 20) return 's'; // rabo
    if (y >= 20) return 's'; // patas
    return 'f';
  },
};

/**
 * Cada skin: cores do pelo (pelo, sombra = listras/manchas/pontas, claro =
 * barriga e focinho, mancha = 3ª cor do tricolor), olho, nariz, orelha,
 * contorno e brilho neon (usado no drop-shadow do CSS).
 */
export const SKINS = [
  {
    id: 'pipoca', nome: 'Pipoca', descricao: 'Gato laranja rajado, sem acessório',
    padrao: 'rajado', acessorio: null,
    cores: { pelo: '#ff9f43', sombra: '#d9622b', claro: '#ffe3c2', olho: '#39ff14', nariz: '#ff6b9a', orelha: '#ffb3c8', contorno: '#3a1406', brilho: '#ff9f43' },
  },
  {
    id: 'nanquim', nome: 'Nanquim', descricao: 'Gato preto de óculos redondos ciano',
    padrao: 'liso', acessorio: 'oculos',
    cores: { pelo: '#3b3363', sombra: '#2a2447', claro: '#5a4f8c', olho: '#ffd319', nariz: '#ff6b9a', orelha: '#ff8fb1', contorno: '#110a26', brilho: '#9d7bff', acessorio: '#05d9e8' },
  },
  {
    id: 'neve', nome: 'Neve', descricao: 'Gato branco de cartola roxa com fita rosa',
    padrao: 'liso', acessorio: 'chapeu',
    cores: { pelo: '#f4f1ff', sombra: '#cfc8ee', claro: '#ffffff', olho: '#05d9e8', nariz: '#ff6b9a', orelha: '#ffb3c8', contorno: '#4a3f7a', brilho: '#e0e0ff', acessorio: '#5b2bbf', fita: '#ff2a6d' },
  },
  {
    id: 'byte', nome: 'Byte', descricao: 'Gato cinza de headset ciano com microfone',
    padrao: 'rajado', acessorio: 'headset',
    cores: { pelo: '#9aa3c7', sombra: '#6b7399', claro: '#d8dcf0', olho: '#39ff14', nariz: '#ff6b9a', orelha: '#ffb3c8', contorno: '#1c1f3a', brilho: '#05d9e8', acessorio: '#05d9e8' },
  },
  {
    id: 'mel', nome: 'Mel', descricao: 'Gato siamês creme com laço rosa',
    padrao: 'siames', acessorio: 'laco',
    cores: { pelo: '#ffe9b8', sombra: '#7a4b2e', claro: '#fff6dc', focinho: '#b07a52', olho: '#05d9e8', nariz: '#ff6b9a', orelha: '#c9876a', contorno: '#3d2314', brilho: '#ffd319', acessorio: '#ff2a6d' },
  },
  {
    id: 'tieta', nome: 'Tieta', descricao: 'Gata tricolor de boné verde',
    padrao: 'tricolor', acessorio: 'bone',
    cores: { pelo: '#fff3e6', sombra: '#ff8c3a', claro: '#ffffff', mancha: '#3d2b2b', olho: '#39ff14', nariz: '#ff6b9a', orelha: '#ffb3c8', contorno: '#3a1c12', brilho: '#39ff14', acessorio: '#39ff14', aba: '#1f8f0b' },
  },
];

// ---------- Acessórios (desenhados por cima, em coordenadas da grade) ----------

const ESCURO = '#0d0221';

/** Retângulo cheio de pixels; `classe` (opcional) põe os pixels num grupo animado. */
function retangulo(lista, x0, y0, x1, y1, cor, classe) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) lista.push([x, y, cor, classe]);
}

function chapeu(c) {
  const l = [];
  retangulo(l, 7, 0, 16, 5, ESCURO);
  retangulo(l, 8, 1, 15, 5, c.acessorio);
  retangulo(l, 8, 0, 15, 0, ESCURO);
  retangulo(l, 8, 4, 15, 4, c.fita);
  l.push([9, 1, '#8f6bff'], [9, 2, '#8f6bff'], [9, 3, '#8f6bff']); // reflexo
  retangulo(l, 4, 6, 19, 7, ESCURO);
  retangulo(l, 5, 6, 18, 6, c.acessorio);
  return l;
}

function oculos(c) {
  const l = [];
  const a = c.acessorio;
  for (const x0 of [3, 15]) {
    retangulo(l, x0, 9, x0 + 5, 9, a);
    retangulo(l, x0, 13, x0 + 5, 13, a);
    retangulo(l, x0, 10, x0, 12, a);
    retangulo(l, x0 + 5, 10, x0 + 5, 12, a);
    l.push([x0 + 4, 12, '#bdfaff']); // reflexo na lente
  }
  retangulo(l, 9, 10, 14, 10, a); // ponte
  l.push([1, 10, a], [2, 10, a], [21, 10, a], [22, 10, a]); // hastes
  return l;
}

function headset(c) {
  const l = [];
  const a = c.acessorio;
  // arco por cima da cabeça, de orelha a orelha
  retangulo(l, 7, 4, 16, 4, a);
  retangulo(l, 7, 5, 16, 5, ESCURO);
  l.push([1, 7, a], [1, 8, a], [22, 7, a], [22, 8, a]);
  l.push([2, 6, a], [21, 6, a]);
  // conchas nas laterais
  for (const x0 of [0, 21]) {
    retangulo(l, x0, 9, x0 + 2, 13, ESCURO);
    retangulo(l, x0, 10, x0 + 2, 12, a);
    l.push([x0 + 1, 11, '#ffffff']);
  }
  // microfone até a boca, com a ponta acesa
  l.push([1, 14, ESCURO], [2, 15, ESCURO], [3, 15, ESCURO], [4, 15, ESCURO], [5, 15, ESCURO]);
  l.push([6, 15, '#ff2a6d'], [7, 15, '#ff2a6d']);
  return l;
}

function laco(c) {
  const l = [];
  const a = c.acessorio;
  const borda = '#8a0e3a';
  const claro = '#ff8fb1';
  // asa esquerda, nó, asa direita (no alto da cabeça, perto da orelha direita)
  l.push([13, 4, borda], [14, 4, a], [13, 5, a], [14, 5, claro], [15, 5, a], [13, 6, a], [14, 6, a], [15, 6, a], [13, 7, borda], [14, 7, a]);
  l.push([16, 5, borda], [16, 6, borda]);
  l.push([18, 4, a], [19, 4, borda], [17, 5, a], [18, 5, claro], [19, 5, a], [17, 6, a], [18, 6, a], [19, 6, a], [18, 7, a], [19, 7, borda]);
  return l;
}

function bone(c) {
  const l = [];
  retangulo(l, 7, 2, 16, 7, ESCURO);
  retangulo(l, 8, 3, 15, 6, c.acessorio);
  retangulo(l, 9, 2, 14, 2, ESCURO);
  l.push([11, 2, '#ffffff'], [12, 2, '#ffffff']); // botão
  l.push([9, 3, '#b6ff9e'], [10, 3, '#b6ff9e']); // reflexo
  retangulo(l, 11, 4, 12, 5, '#ffd319'); // emblema
  retangulo(l, 4, 7, 19, 7, c.aba); // aba
  retangulo(l, 5, 8, 18, 8, ESCURO); // sombra da aba
  return l;
}

const ACESSORIOS = { chapeu, oculos, headset, laco, bone };

// ---------- Pose "digitando": notebook à frente, patas no teclado ----------

function notebook() {
  const l = [];
  const tampa = '#2b2d55';
  const borda = '#6b6fb3';
  retangulo(l, 5, 15, 18, 21, borda);
  retangulo(l, 6, 16, 17, 21, tampa);
  // adesivo de gato brilhando no meio da tampa
  l.push([10, 17, '#05d9e8'], [13, 17, '#05d9e8']);
  retangulo(l, 10, 18, 13, 19, '#05d9e8');
  l.push([11, 18, '#0d0221'], [12, 19, '#ff2a6d']);
  // base com teclado
  retangulo(l, 2, 22, 21, 23, borda);
  retangulo(l, 3, 22, 20, 22, '#9aa0d8');
  return l;
}

function patas(c) {
  const l = [];
  for (const [x0, classe] of [[2, 'pata-esq'], [18, 'pata-dir']]) {
    retangulo(l, x0, 19, x0 + 3, 21, c.contorno, classe);
    for (let x = x0 + 1; x <= x0 + 2; x++) for (let y = 19; y <= 20; y++) l.push([x, y, c.claro, classe]);
  }
  return l;
}

// ---------- Montagem ----------

function corDoTipo(skin, t, x, y) {
  const c = skin.cores;
  if (t === 'f') {
    const p = (PADROES[skin.padrao] ?? PADROES.liso)(x, y);
    if (p === 'm') return c.focinho ?? c.pelo;
    return p === 's' ? c.sombra : p === 'p' ? (c.mancha ?? c.sombra) : c.pelo;
  }
  // Focinho (barriga clara da cabeça) pode ter cor própria, como a máscara do siamês.
  if (t === 'b' && y <= 15 && c.focinho) return c.focinho;
  return {
    o: c.contorno, s: c.sombra, b: c.claro, i: c.orelha, e: c.olho, w: '#ffffff',
    n: c.nariz, c: '#ff8fb1', m: c.contorno, p: c.claro,
  }[t] ?? null;
}

/** Lista de pixels { x, y, cor, classe? } da skin. Pura: não usa o DOM. */
export function pixelsDaSkin(skin, { digitando = false } = {}) {
  const g = base();
  const mapa = new Map();
  const por = (x, y, cor, classe) => {
    if (x < 0 || y < 0 || x >= GRADE || y >= GRADE || !cor) return;
    mapa.set(`${x},${y}`, classe ? { x, y, cor, classe } : { x, y, cor });
  };
  // Digitando, o corpo abaixo da linha 21 fica escondido atrás do notebook.
  const ultimaLinha = digitando ? 20 : GRADE - 1;
  for (let y = 0; y <= ultimaLinha; y++) {
    for (let x = 0; x < GRADE; x++) {
      const t = g[y][x];
      if (t !== '.') por(x, y, corDoTipo(skin, t, x, y));
    }
  }
  const extras = [];
  if (digitando) {
    // Gato hacker: sempre de headset (o da skin, ou um ciano), mantém os óculos.
    const corHeadset = skin.acessorio === 'headset' ? skin.cores.acessorio : '#05d9e8';
    extras.push(...headset({ ...skin.cores, acessorio: corHeadset }));
    if (skin.acessorio === 'oculos') extras.push(...oculos(skin.cores));
    extras.push(...notebook(), ...patas(skin.cores));
  } else if (skin.acessorio) {
    extras.push(...ACESSORIOS[skin.acessorio](skin.cores));
  }
  for (const [x, y, cor, classe] of extras) por(x, y, cor, classe);
  return [...mapa.values()].sort((a, b) => a.y - b.y || a.x - b.x);
}

// ---------- Gato hacker (o ícone dos Mini desafios) ----------

/**
 * O gato hacker: arte própria, fora das skins do jogador. Gato escuro de olhos
 * verdes, sempre de headset ciano (o mesmo desenho do acessório das skins).
 */
export const GATO_HACKER = {
  id: 'gato-hacker', nome: 'Gato hacker', descricao: 'Gato escuro de headset ciano',
  padrao: 'liso', acessorio: 'headset',
  cores: { pelo: '#2e2a4f', sombra: '#1f1b3a', claro: '#4b4580', olho: '#39ff14', nariz: '#ff2a6d', orelha: '#ff6b9a', contorno: '#05d9e8', brilho: '#05d9e8', acessorio: '#05d9e8' },
};

/** Pixels do gato hacker. Puro: não usa o DOM. */
export function pixelsDoGatoHacker() {
  return pixelsDaSkin(GATO_HACKER);
}

/**
 * Um <svg> com um <rect> por trecho de pixels iguais na mesma linha.
 * Só roda no navegador (usa document).
 */
function svgDePixels(px, { tamanho, classe }) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${GRADE} ${GRADE}`);
  svg.setAttribute('width', String(tamanho));
  svg.setAttribute('height', String(tamanho));
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('class', classe);
  const grupos = new Map();
  const grupo = (c) => {
    if (!c) return svg;
    if (!grupos.has(c)) {
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', `skin__${c}`);
      grupos.set(c, g);
    }
    return grupos.get(c);
  };
  // junta pixels vizinhos na mesma linha com a mesma cor e classe
  for (let i = 0; i < px.length; ) {
    const p = px[i];
    let j = i + 1;
    while (j < px.length && px[j].y === p.y && px[j].x === px[j - 1].x + 1
      && px[j].cor === p.cor && px[j].classe === p.classe) j++;
    const r = document.createElementNS(NS, 'rect');
    r.setAttribute('x', String(p.x));
    r.setAttribute('y', String(p.y));
    r.setAttribute('width', String(j - i));
    r.setAttribute('height', '1');
    r.setAttribute('fill', p.cor);
    grupo(p.classe).append(r);
    i = j;
  }
  svg.append(...grupos.values());
  return svg;
}

/**
 * O gato hacker como <svg> decorativo (`aria-hidden`): quem o usa já tem o
 * nome em texto ao lado ("Mini desafios", "Gato hacker").
 */
export function desenharGatoHacker({ tamanho = 24 } = {}) {
  const svg = svgDePixels(pixelsDoGatoHacker(), { tamanho, classe: 'gato-hacker' });
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  return svg;
}

/**
 * Desenha a skin como <svg> com um <rect> por trecho de pixels iguais.
 * Só roda no navegador (usa document).
 */
export function desenharSkin(skin, { tamanho = 96, digitando = false } = {}) {
  const svg = svgDePixels(pixelsDaSkin(skin, { digitando }), {
    tamanho, classe: `skin skin--${skin.id}${digitando ? ' skin--digitando' : ''}`,
  });
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `${skin.nome}: ${skin.descricao}`);
  svg.style.setProperty('--brilho-skin', skin.cores.brilho);
  return svg;
}
