// Progresso do aluno salvo no localStorage: estrelas, XP e níveis liberados.
import { DESAFIOS } from './desafios.js';

export const CHAVE = 'request-cat:progresso';

const ESTRELAS = { sem: 3, dicas: 2, passo: 1 };

function padrao() {
  return { concluidos: {}, teoriaVista: [], xp: 0, som: false };
}

export function carregarProgresso(storage) {
  try {
    const s = storage ?? globalThis.localStorage;
    const bruto = s.getItem(CHAVE);
    if (bruto == null) return padrao();
    const lido = JSON.parse(bruto);
    if (lido === null || typeof lido !== 'object' || Array.isArray(lido)) return padrao();
    const base = padrao();
    return {
      concluidos:
        lido.concluidos && typeof lido.concluidos === 'object' && !Array.isArray(lido.concluidos)
          ? lido.concluidos
          : base.concluidos,
      teoriaVista: Array.isArray(lido.teoriaVista) ? lido.teoriaVista : base.teoriaVista,
      xp: typeof lido.xp === 'number' ? lido.xp : base.xp,
      som: typeof lido.som === 'boolean' ? lido.som : base.som,
    };
  } catch {
    return padrao();
  }
}

export function salvarProgresso(p, storage) {
  try {
    const s = storage ?? globalThis.localStorage;
    s.setItem(CHAVE, JSON.stringify(p));
  } catch {
    // storage indisponível ou cheio: o app segue sem salvar
  }
}

export function registrarAcerto(p, id, ajuda) {
  const estrelas = ESTRELAS[ajuda] ?? 1;
  const anterior = p.concluidos[id] ?? 0;
  const melhor = Math.max(anterior, estrelas);
  const xpGanho = (melhor - anterior) * 10;
  return {
    progresso: { ...p, concluidos: { ...p.concluidos, [id]: melhor }, xp: p.xp + xpGanho },
    estrelas, // as desta tentativa (é o que a conquista mostra)
    melhor, // o recorde que fica salvo
    xpGanho,
  };
}

export function registrarTeoria(p, id) {
  if (p.teoriaVista.includes(id)) return { progresso: p, xpGanho: 0 };
  return {
    progresso: { ...p, teoriaVista: [...p.teoriaVista, id], xp: p.xp + 5 },
    xpGanho: 5,
  };
}

export function nivelLiberado(p, nivel, desafios = DESAFIOS) {
  if (nivel <= 1) return true;
  return desafios.filter((d) => d.nivel === nivel - 1).every((d) => p.concluidos[d.id] > 0);
}
