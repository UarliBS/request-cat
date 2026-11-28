// Progresso do aluno salvo no localStorage: estrelas, XP, níveis liberados e o
// pedido que resolveu cada fase (a resposta não é guardada).
import { DESAFIOS } from './desafios.js';

export const CHAVE = 'request-cat:progresso';

const ESTRELAS = { sem: 3, dicas: 2, passo: 1 };

function padrao() {
  return { concluidos: {}, teoriaVista: [], xp: 0, som: false, resolvidos: {} };
}

const CAMPOS_PEDIDO = ['metodo', 'url', 'cabecalhosTexto', 'corpo'];

const ehObjeto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// resolvidos: { [id]: { metodo, url, cabecalhosTexto, corpo } }, tudo string.
function resolvidosValidos(v) {
  if (!ehObjeto(v)) return false;
  return Object.values(v).every(
    (pedido) => ehObjeto(pedido) && CAMPOS_PEDIDO.every((c) => typeof pedido[c] === 'string'),
  );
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
      resolvidos: resolvidosValidos(lido.resolvidos) ? lido.resolvidos : base.resolvidos,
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

// pedido: os valores crus do formulário { metodo, url, cabecalhosTexto, corpo }.
// Só a primeira conclusão dá estrelas e XP; um replay (repeticao) não muda nada
// além do pedido salvo, que passa a ser o último que acertou.
export function registrarAcerto(p, id, ajuda, pedido) {
  const estrelas = ESTRELAS[ajuda] ?? 1;
  const anterior = p.concluidos[id] ?? 0;
  const repeticao = anterior > 0;
  const melhor = repeticao ? anterior : estrelas;
  const xpGanho = repeticao ? 0 : estrelas * 10;
  const resolvidos = { ...(p.resolvidos ?? {}) };
  if (pedido) {
    resolvidos[id] = Object.fromEntries(CAMPOS_PEDIDO.map((c) => [c, String(pedido[c] ?? '')]));
  }
  return {
    progresso: { ...p, concluidos: { ...p.concluidos, [id]: melhor }, xp: p.xp + xpGanho, resolvidos },
    estrelas, // as desta tentativa (é o que a conquista mostra)
    melhor, // as que ficam salvas
    xpGanho,
    repeticao,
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
