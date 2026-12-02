// Progresso do aluno salvo no localStorage: estrelas, XP, o
// que resolveu cada fase (a resposta não é guardada), o apelido, a skin e a
// trilha aberta. As estrelas e o XP de todas as trilhas ficam juntos.
import { DESAFIOS } from './desafios.js';
import { SKINS } from './skins.js';
import { TRILHAS, acharFase, trilhaPorId } from './trilhas/index.js';

export const CHAVE = 'request-cat:progresso';

const ESTRELAS = { sem: 3, dicas: 2, passo: 1 };
// Progresso sem trilha (o da 1.0.0) abre na Rota dos Pedidos.
const TRILHA_PADRAO = 'pedidos';

function padrao() {
  return {
    concluidos: {}, teoriaVista: [], xp: 0, som: false, resolvidos: {}, apelido: null, skin: null, trilha: TRILHA_PADRAO,
    hackeados: [], volume: 1,
  };
}

// Volume do som (0 a 1). Progresso antigo (sem volume) ou com lixo carrega em 1;
// `som` continua sendo o liga/desliga.
const volumeValido = (v) => (typeof v === 'number' && v >= 0 && v <= 1 ? v : 1);

// Ids dos desafios hacker vencidos. Aqui só se confere o formato (progresso.js
// não importa hacker.js, para não haver import circular); a tela ignora ids
// desconhecidos.
const MAX_HACKEADOS = 20;

function filtrarHackeados(v) {
  if (!Array.isArray(v)) return [];
  const ok = v.filter((id) => typeof id === 'string' && id.trim() !== '');
  return [...new Set(ok)].slice(0, MAX_HACKEADOS);
}

/** Marca o desafio hacker `id` como vencido (sem duplicar). Devolve um novo progresso. */
export function marcarHackeado(p, id) {
  const atuais = Array.isArray(p.hackeados) ? p.hackeados : [];
  return { ...p, hackeados: atuais.includes(id) ? [...atuais] : [...atuais, id] };
}

export const APELIDO_MAXIMO = 16;

/** Confere o apelido: aparado, de 1 a 16 caracteres. */
export function validarApelido(texto) {
  const apelido = typeof texto === 'string' ? texto.trim() : '';
  if (!apelido) return { ok: false, erro: 'Digite um apelido.' };
  if (apelido.length > APELIDO_MAXIMO) {
    return { ok: false, erro: `O apelido pode ter no máximo ${APELIDO_MAXIMO} caracteres.` };
  }
  return { ok: true, apelido };
}

const skinExiste = (id) => SKINS.some((s) => s.id === id);

const CAMPOS_PEDIDO = ['metodo', 'url', 'cabecalhosTexto', 'corpo'];

const ehObjeto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// resolvidos[id] guarda o que resolveu a fase, num formato por tipo:
//   pedido   { metodo, url, cabecalhosTexto, corpo }, tudo string
//   codigo   { codigo: string }, o texto digitado
//   escolha  { opcao: string }, a opção escolhida
//   flag     { flag: true }, nada além de "achou"
const FORMATOS = {
  pedido: (r) => CAMPOS_PEDIDO.every((c) => typeof r[c] === 'string'),
  codigo: (r) => typeof r.codigo === 'string',
  escolha: (r) => typeof r.opcao === 'string',
  flag: (r) => r.flag === true,
};

/** A entrada serve para a fase? Fase conhecida: o formato do tipo dela. Desconhecida: qualquer formato. */
function resolvidoValido(id, r) {
  if (!ehObjeto(r)) return false;
  const tipo = acharFase(id)?.fase.tipo;
  return tipo ? Boolean(FORMATOS[tipo]?.(r)) : Object.values(FORMATOS).some((ok) => ok(r));
}

// Entrada por entrada: o que vier quebrado (ou de outro tipo) some, o resto fica.
function filtrarResolvidos(v) {
  if (!ehObjeto(v)) return {};
  return Object.fromEntries(Object.entries(v).filter(([id, r]) => resolvidoValido(id, r)));
}

// concluidos: { [id]: estrelas }. Ids de fases que não existem mais ficam (não
// atrapalham), mas estrelas que não são número somem.
function filtrarConcluidos(v) {
  if (!ehObjeto(v)) return {};
  return Object.fromEntries(Object.entries(v).filter(([, n]) => typeof n === 'number' && Number.isFinite(n)));
}

// Como guardar o resolvido de cada tipo. null: não serve, e nada é guardado.
const NORMALIZAR = {
  // Os campos crus do formulário; sem nenhum deles, não é um pedido.
  pedido: (r) => (CAMPOS_PEDIDO.some((c) => c in r)
    ? Object.fromEntries(CAMPOS_PEDIDO.map((c) => [c, String(r[c] ?? '')])) : null),
  codigo: (r) => (typeof r.codigo === 'string' ? { codigo: r.codigo } : null),
  escolha: (r) => (typeof r.opcao === 'string' ? { opcao: r.opcao } : null),
  flag: (r) => (r.flag === true ? { flag: true } : null),
};

/**
 * O resolvido no formato do tipo da fase. Fase conhecida: o tipo dela manda
 * (um { codigo } numa fase de pedido não vira código). Fase desconhecida: o
 * tipo é adivinhado pelas chaves.
 */
function normalizarResolvido(id, r) {
  if (!ehObjeto(r)) return null;
  let tipo = acharFase(id)?.fase.tipo;
  if (!tipo) tipo = 'codigo' in r ? 'codigo' : 'opcao' in r ? 'escolha' : 'flag' in r ? 'flag' : 'pedido';
  return NORMALIZAR[tipo]?.(r) ?? null;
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
      concluidos: filtrarConcluidos(lido.concluidos),
      teoriaVista: Array.isArray(lido.teoriaVista) ? lido.teoriaVista : base.teoriaVista,
      xp: typeof lido.xp === 'number' ? lido.xp : base.xp,
      som: typeof lido.som === 'boolean' ? lido.som : base.som,
      resolvidos: filtrarResolvidos(lido.resolvidos),
      apelido: validarApelido(lido.apelido).ok ? lido.apelido.trim() : base.apelido,
      skin: skinExiste(lido.skin) ? lido.skin : base.skin,
      // Qualquer texto vale aqui: o motor resolve ids desconhecidos com trilhaPorId.
      trilha: typeof lido.trilha === 'string' && lido.trilha !== '' ? lido.trilha : base.trilha,
      hackeados: filtrarHackeados(lido.hackeados),
      volume: volumeValido(lido.volume),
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

/**
 * Progresso zerado (fases, XP, teoria e pedidos), mantendo apelido, skin, som, volume,
 * a trilha aberta e os desafios hacker vencidos.
 */
export function reiniciarProgresso(p) {
  return {
    ...padrao(), apelido: p.apelido ?? null, skin: p.skin ?? null, som: Boolean(p.som),
    trilha: typeof p.trilha === 'string' && p.trilha !== '' ? p.trilha : TRILHA_PADRAO,
    hackeados: filtrarHackeados(p.hackeados), volume: volumeValido(p.volume),
  };
}

/** Guarda a trilha aberta (a aba). Um id que não existe vira a primeira trilha. */
export function definirTrilha(p, id) {
  return { ...p, trilha: trilhaPorId(id).id };
}

/** Guarda apelido (aparado) e skin. Devolve { ok:true, progresso } ou { ok:false, erro }. */
export function definirPerfil(p, apelido, skin) {
  const v = validarApelido(apelido);
  if (!v.ok) return v;
  if (!skinExiste(skin)) return { ok: false, erro: 'Escolha uma skin.' };
  return { ok: true, progresso: { ...p, apelido: v.apelido, skin } };
}

// resolvido: o que acertou, no formato do tipo ({ codigo }, { opcao }, { flag: true })
// ou, para pedido, os valores crus do formulário { metodo, url, cabecalhosTexto, corpo }.
// Só a primeira conclusão dá estrelas e XP; um replay (repeticao) não muda nada
// além do resolvido salvo, que passa a ser o último que acertou.
export function registrarAcerto(p, id, ajuda, resolvido) {
  const estrelas = ESTRELAS[ajuda] ?? 1;
  const anterior = p.concluidos[id] ?? 0;
  const repeticao = anterior > 0;
  const melhor = repeticao ? anterior : estrelas;
  const xpGanho = repeticao ? 0 : estrelas * 10;
  const resolvidos = { ...(p.resolvidos ?? {}) };
  const normal = normalizarResolvido(id, resolvido);
  if (normal) resolvidos[id] = normal;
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

// ---------- Progressão em fila ----------
// Dentro da trilha, cada fase libera quando a anterior (na ordem de `fases`)
// está concluída. Fase concluída continua aberta mesmo fora de ordem, para o
// progresso salvo de quem jogou antes da fila não perder nada. Os níveis ficam
// só como agrupamento; o laboratório segue com nivelLiberado, fora da fila.

const feita = (p, id) => p.concluidos?.[id] > 0;

/** A fase pode ser aberta? Já concluída, a primeira de `fases` ou logo depois de uma concluída. */
export function faseLiberada(p, fases, id) {
  const i = fases.findIndex((f) => f.id === id);
  if (i < 0) return false;
  return i === 0 || feita(p, id) || feita(p, fases[i - 1].id);
}

/** Todas as fases da trilha concluídas (o laboratório não conta). */
export function trilhaCompleta(p, trilha) {
  return trilha.fases.every((f) => feita(p, f.id));
}

/** A trilha que `id` exige: a de `exige` ou, sem ela, a anterior da lista (a primeira não exige nenhuma). */
export function trilhaExigida(trilhas, id) {
  const i = trilhas.findIndex((t) => t.id === id);
  const t = trilhas[i];
  return t?.exige ? trilhas.find((x) => x.id === t.exige) : trilhas[i - 1];
}

/**
 * A trilha pode ser aberta? A primeira de `trilhas` sempre. As outras exigem a
 * trilha de `trilhaExigida` completa.
 */
export function trilhaLiberada(p, trilhas, id) {
  const i = trilhas.findIndex((t) => t.id === id);
  if (i < 0) return false;
  if (i === 0) return true;
  const exigida = trilhaExigida(trilhas, id);
  return Boolean(exigida) && trilhaCompleta(p, exigida);
}

/** A trilha que abre ao carregar: a salva, se estiver liberada, ou a primeira liberada. */
export function trilhaAberta(p, trilhas = TRILHAS) {
  const salva = trilhas.find((t) => t.id === p.trilha);
  if (salva && trilhaLiberada(p, trilhas, salva.id)) return salva.id;
  return trilhas.find((t) => trilhaLiberada(p, trilhas, t.id))?.id ?? trilhas[0]?.id;
}

/** O escolher pode abrir esta fase? A trilha dela liberada e a fase liberada na fila. */
export function podeAbrirFase(p, id, trilhas = TRILHAS) {
  const trilha = trilhas.find((t) => t.fases.some((f) => f.id === id));
  return Boolean(trilha) && trilhaLiberada(p, trilhas, trilha.id) && faseLiberada(p, trilha.fases, id);
}
