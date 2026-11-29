// Árvore simples do HTML do jogador e as ajudas para as regras das fases de código.
// Tudo aqui é puro: funciona com nós do DOM (vindos do DOMParser, no navegador)
// ou com objetos da mesma forma (nos testes do Node). Nada aqui toca o DOM do app.

/** Árvore vazia: o que um nó ausente vira. As regras sempre recebem uma árvore. */
const vazia = () => ({ tag: '', atributos: {}, filhos: [], texto: '' });

// attributes do DOM (NamedNodeMap ou lista de { name, value }) ou um objeto simples.
function lerAtributos(attrs) {
  const saida = Object.create(null);
  if (attrs == null) return {};
  if (typeof attrs[Symbol.iterator] === 'function' || typeof attrs.length === 'number') {
    for (const a of Array.from(attrs)) {
      if (a && typeof a.name === 'string') saida[a.name.toLowerCase()] = String(a.value ?? '');
    }
  } else if (typeof attrs === 'object') {
    for (const [k, v] of Object.entries(attrs)) saida[k.toLowerCase()] = String(v ?? '');
  }
  return { ...saida };
}

// Só os filhos que são elementos: `children` do DOM ou `childNodes` com nodeType 1.
function filhosElementos(no) {
  if (no.children != null) return Array.from(no.children);
  if (no.childNodes != null) return Array.from(no.childNodes).filter((c) => c && c.nodeType === 1);
  return [];
}

function converterUm(no) {
  if (no == null || typeof no !== 'object') return vazia();
  return {
    tag: String(no.tagName ?? no.nodeName ?? '').toLowerCase().replace(/^#.*/, ''),
    atributos: lerAtributos(no.attributes),
    filhos: [],
    texto: String(no.textContent ?? '').trim(),
  };
}

/**
 * Converte um nó (do DOM ou com a mesma forma) em { tag, atributos, filhos, texto }:
 * tag em minúsculas, atributos num objeto, filhos só elementos e texto = textContent
 * sem espaços nas pontas. Um Document vira a árvore do <html>.
 * Iterativa (sem recursão), para HTML muito aninhado não estourar a pilha.
 */
export function arvoreDe(no) {
  const raizNo = no?.documentElement ?? no;
  const raiz = converterUm(raizNo);
  if (raizNo == null || typeof raizNo !== 'object') return raiz;
  const pilha = [[raizNo, raiz]];
  while (pilha.length) {
    const [origem, destino] = pilha.pop();
    for (const filho of filhosElementos(origem)) {
      const convertido = converterUm(filho);
      destino.filhos.push(convertido);
      pilha.push([filho, convertido]);
    }
  }
  return raiz;
}

// Percorre a árvore em ordem de documento (pré-ordem), sem recursão.
function* percorrer(arvore) {
  if (arvore == null || typeof arvore !== 'object') return;
  const pilha = [arvore];
  while (pilha.length) {
    const n = pilha.pop();
    yield n;
    const filhos = Array.isArray(n.filhos) ? n.filhos : [];
    for (let i = filhos.length - 1; i >= 0; i--) pilha.push(filhos[i]);
  }
}

/** Todos os nós com essa tag (inclusive a raiz), na ordem do documento. */
export function todos(arvore, tag) {
  const alvo = String(tag).toLowerCase();
  return [...percorrer(arvore)].filter((n) => n.tag === alvo);
}

/** O primeiro nó com essa tag, ou null. */
export function primeiro(arvore, tag) {
  const alvo = String(tag).toLowerCase();
  for (const n of percorrer(arvore)) if (n.tag === alvo) return n;
  return null;
}

/** O nó tem esse atributo (mesmo vazio, como `required` ou `alt=""`)? Nó ausente: false. */
export function temAtributo(no, nome) {
  const attrs = no?.atributos;
  return attrs != null && typeof attrs === 'object' && Object.hasOwn(attrs, String(nome).toLowerCase());
}

/** Existe algum `tagFilho` dentro (em qualquer profundidade) de algum `tagPai`? */
export function dentroDe(arvore, tagFilho, tagPai) {
  return todos(arvore, tagPai).some((pai) => (pai.filhos ?? []).some((f) => primeiro(f, tagFilho) !== null));
}

/** O nó com esse id, ou null. */
export function porId(arvore, id) {
  for (const n of percorrer(arvore)) if (n.atributos?.id === id) return n;
  return null;
}

/**
 * Aplica as regras da fase. Acerto é todas passarem; `faltando` traz a
 * `descricao` de cada uma que falhou. Uma regra que lança conta como falha,
 * e uma árvore ausente vira a árvore vazia: a conferência sempre responde.
 */
export function conferirCodigo(fase, arvore) {
  const alvo = arvore != null && typeof arvore === 'object' ? arvore : vazia();
  const faltando = [];
  for (const regra of fase?.regras ?? []) {
    let ok = false;
    try {
      ok = Boolean(regra.conferir(alvo));
    } catch {
      ok = false;
    }
    if (!ok) faltando.push(regra.descricao);
  }
  return { acerto: faltando.length === 0, faltando };
}
