// Desenha a trilha, a tela do desafio e o resultado no DOM.
// Todo texto vindo do aluno ou da API entra por textContent (nunca innerHTML).
import { TEORIA } from './desafios.js';
import { nivelLiberado, validarApelido, APELIDO_MAXIMO } from './progresso.js';
import { SKINS, desenharSkin } from './skins.js';
import { gerarFetch, gerarCurl } from './codigo.js';
import { validarPedido } from './verificar.js';

export const LIMITE_CORPO = 2000;
export const AVISO_LABORATORIO = 'Esse código não dá pra conseguir de verdade aqui, só ver ele acontecer.';
const METODOS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
const NOMES_NIVEL = { 1: 'Nível 1 · O básico', 2: 'Nível 2 · Na prática' };
const ORDEM_AJUDA = { sem: 0, dicas: 1, passo: 2 };
// HTTP/2 não manda a frase do status, então o statusText pode vir vazio.
const FRASES = {
  200: 'OK', 201: 'Created', 301: 'Moved Permanently', 302: 'Found', 400: 'Bad Request',
  401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed',
  418: "I'm a Teapot", 500: 'Internal Server Error', 503: 'Service Unavailable',
};

// ---------- Funções puras (testadas em tests/tela.test.js) ----------

/** Devolve a ajuda mais forte entre as duas (passo > dicas > sem). */
export function maiorAjuda(a, b) {
  return (ORDEM_AJUDA[b] ?? 0) > (ORDEM_AJUDA[a] ?? 0) ? b : a;
}

/** Id do nó "atual": o primeiro desafio não concluído entre os níveis liberados. */
export function idAtual(desafios, progresso, teoria = TEORIA) {
  const proximo = desafios.find(
    (d) => !(progresso.concluidos[d.id] > 0) && nivelLiberado(progresso, d.nivel, desafios),
  );
  if (proximo) return proximo.id;
  const nivelLab = Math.max(...desafios.map((d) => d.nivel)) + 1;
  const faltaTeoria = teoria.some((t) => !progresso.teoriaVista.includes(t.id));
  return nivelLiberado(progresso, nivelLab, desafios) && faltaTeoria ? 'laboratorio' : null;
}

/** Corta o texto no limite e avisa que cortou. */
export function cortar(texto, limite = LIMITE_CORPO) {
  const s = String(texto ?? '');
  return s.length > limite ? `${s.slice(0, limite)}\n… (cortado em 2 000 caracteres)` : s;
}

/** statusText da resposta ou, se vier vazio, a frase padrão do código. */
export function textoDoStatus(status, statusText) {
  return String(statusText ?? '').trim() || FRASES[status] || '';
}

/** Rótulo acessível do botão 💡: a próxima dica, sem nunca passar do total. */
export function rotuloDica(vistas, total) {
  return vistas >= total ? 'Todas as dicas vistas' : `Mostrar dica ${vistas + 1} de ${total}`;
}

/** Aviso de XP de um cartão de teoria: "+5 XP" na primeira vez, um lembrete depois. */
export function avisoXpTeoria(xpGanho) {
  if (typeof xpGanho !== 'number') return null;
  return xpGanho > 0 ? `+${xpGanho} XP` : 'Você já tinha visto este código, então não ganha XP de novo.';
}

/** Frase principal do resultado de uma tentativa no desafio. */
export function mensagemResultado(desafio, { resultado, esperado, recebido }, resposta) {
  const redirecao = Boolean(desafio.verificar.redirecionado);
  const viuRedirecao = redirecao && Boolean(resposta?.redirecionado);
  if (resultado === 'acerto') return `Acertou! Você fez o servidor responder o ${desafio.codigo}!`;
  if (resultado === 'atalho') {
    return `Deu ${viuRedirecao ? desafio.codigo : recebido}, mas não pelo caminho que o desafio pede 😼 Confira a rota e o método nas dicas.`;
  }
  return redirecao && recebido === esperado
    ? `O servidor respondeu ${recebido} sem redirecionar, o desafio pede um redirecionamento (${desafio.codigo}).`
    : `O servidor respondeu ${recebido}, o desafio pede ${redirecao ? desafio.codigo : esperado}.`;
}

/** Frase do resultado de um cartão de teoria. */
export function mensagemTeoria(esperado, recebido) {
  return recebido === esperado
    ? `Aconteceu! O servidor respondeu ${esperado}.`
    : `O servidor respondeu ${recebido} desta vez, não o ${esperado} esperado.`;
}

// ---------- Ajudantes de DOM ----------

/** Cria um elemento. Filhos em texto viram nós de texto (seguro contra HTML). */
function el(tag, attrs = {}, ...filhos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value' || (k in e && typeof v !== 'string')) e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...filhos.flat().filter((f) => f != null && f !== false));
  return e;
}

function estrelas(n, total = 3) {
  const span = el('span', { class: 'estrelas', 'aria-hidden': 'true' });
  for (let i = 0; i < total; i++) span.append(el('span', { class: i < n ? null : 'estrelas__vazia' }, '★'));
  return span;
}

let contador = 0;
const novoId = (base) => `${base}-${++contador}`;

// ---------- Trilha ----------

/** Preenche o `el` (um <nav>) com as seções de nível e os nós da trilha. */
export function renderTrilha(el_, desafios, progresso, aoEscolher) {
  el_.classList.add('trilha');
  el_.setAttribute('aria-label', 'Trilha de desafios');
  const atual = idAtual(desafios, progresso);
  const niveis = [...new Set(desafios.map((d) => d.nivel))].sort((a, b) => a - b);

  const no = ({ id, texto, rotulo, nome, liberado, feitas }) => {
    const estado = feitas > 0 ? 'feito' : id === atual ? 'atual' : liberado ? 'liberado' : 'bloqueado';
    const descricao = {
      feito: `concluído com ${feitas} de 3 estrelas`, atual: id === 'laboratorio' ? 'liberado' : 'próximo desafio',
      liberado: 'liberado', bloqueado: 'bloqueado',
    }[estado];
    return el('li', {},
      el('button', {
        type: 'button', class: `no no--${estado}`, 'data-id': id, disabled: !liberado,
        'aria-label': `${nome}, ${descricao}`, onclick: () => aoEscolher(id),
      }, texto),
      el('span', { class: 'no__rotulo', 'aria-hidden': 'true' }, rotulo),
      feitas > 0 ? estrelas(feitas) : null,
    );
  };

  const secoes = niveis.map((nivel) => {
    const idTitulo = novoId('nivel');
    const liberado = nivelLiberado(progresso, nivel, desafios);
    return el('section', { class: 'trilha__secao', 'aria-labelledby': idTitulo },
      el('h2', { class: 'trilha__nivel', id: idTitulo }, NOMES_NIVEL[nivel] ?? `Nível ${nivel}`),
      el('ol', { class: 'trilha__nos' }, desafios.filter((d) => d.nivel === nivel).map((d) => no({
        id: d.id, texto: String(d.codigo), rotulo: d.titulo, nome: `Desafio ${d.codigo}`,
        liberado, feitas: progresso.concluidos[d.id] ?? 0,
      }))),
    );
  });

  const nivelLab = (niveis.at(-1) ?? 0) + 1;
  const idLab = novoId('nivel');
  secoes.push(el('section', { class: 'trilha__secao', 'aria-labelledby': idLab },
    el('h2', { class: 'trilha__nivel', id: idLab }, 'Laboratório · Teoria'),
    el('ol', { class: 'trilha__nos' }, no({
      id: 'laboratorio', texto: 'LAB', rotulo: TEORIA.map((t) => t.codigo).join(' · '),
      nome: 'Laboratório', liberado: nivelLiberado(progresso, nivelLab, desafios), feitas: 0,
    })),
  ));
  el_.replaceChildren(...secoes);
}

// ---------- Desafio ----------

/**
 * Desenha a tela do desafio e devolve os controles usados pelo main.js.
 * Com `concluido = { estrelas, pedido }` (fase já concluída), abre mostrando o
 * resultado salvo, sem requisição, e com o botão ↻ para refazer. `pedido` são
 * os valores crus do formulário e pode faltar (progresso antigo).
 * O ↻ avisa com o evento "refazer".
 */
export function renderDesafio(el_, desafio, aoEnviar, aoVoltar, { concluido } = {}) {
  const ids = { titulo: novoId('titulo'), metodo: novoId('metodo'), url: novoId('url'),
    cabecalhos: novoId('cabecalhos'), corpo: novoId('corpo') };
  let ajudaUsada = 'sem';
  let dicasVistas = 0;
  let enviando = false;

  // Ajuda: o 💡 mostra uma dica por clique e o "Passo a passo" abre os passos.
  // Sem usar nenhum dos dois, o acerto vale 3 estrelas.
  const totalDicas = desafio.dicas.length;
  const avisoAjuda = el('p', { class: 'ajuda__aviso' });
  // aria-live: cada dica nova é lida pelo leitor de tela.
  const listaDicas = el('ul', { class: 'ajuda__lista', 'aria-live': 'polite' });
  const listaPassos = el('ol', { class: 'dica ajuda__passos', hidden: true },
    desafio.passoAPasso.map((p) => el('li', {}, p)));
  const caixaAjuda = el('div', { class: 'ajuda__conteudo' }, listaDicas, listaPassos);
  const contadorDica = el('span', { class: 'botao-dica__contador', 'aria-hidden': 'true' });
  const botaoDica = el('button', { type: 'button', class: 'botao botao--pequeno botao-dica', onclick: () => mostrarDica() },
    el('span', { class: 'botao-dica__icone', 'aria-hidden': 'true' }, '💡'), contadorDica);
  const botaoPasso = el('button', { type: 'button', class: 'botao botao--pequeno', 'aria-expanded': 'false',
    onclick: () => alternarPasso() }, 'Passo a passo');

  function atualizarAviso() {
    const valor = { sem: '3 estrelas', dicas: '2 estrelas', passo: '1 estrela' }[ajudaUsada];
    avisoAjuda.textContent = `Acertando agora, você ganha ${valor}.`;
  }
  function atualizarBotaoDica() {
    const rotulo = rotuloDica(dicasVistas, totalDicas);
    botaoDica.setAttribute('aria-label', rotulo);
    botaoDica.title = rotulo;
    contadorDica.textContent = `${dicasVistas}/${totalDicas}`;
    // aria-disabled em vez de disabled: o foco não se perde na última dica.
    if (dicasVistas >= totalDicas) botaoDica.setAttribute('aria-disabled', 'true');
  }
  function mostrarDica() {
    if (dicasVistas >= totalDicas) return;
    listaDicas.append(el('li', { class: 'dica' }, el('strong', {}, `Dica ${dicasVistas + 1}: `), desafio.dicas[dicasVistas]));
    dicasVistas++;
    ajudaUsada = maiorAjuda(ajudaUsada, 'dicas');
    atualizarBotaoDica();
    atualizarAviso();
    el_.dispatchEvent(new CustomEvent('ajuda', { bubbles: true }));
  }
  function alternarPasso() {
    const abrir = listaPassos.hidden;
    listaPassos.hidden = !abrir;
    botaoPasso.setAttribute('aria-expanded', String(abrir));
    if (!abrir) return;
    ajudaUsada = maiorAjuda(ajudaUsada, 'passo');
    atualizarAviso();
    el_.dispatchEvent(new CustomEvent('ajuda', { bubbles: true }));
  }
  atualizarBotaoDica();
  atualizarAviso();

  // Formulário.
  const ini = desafio.inicial;
  const pedidoSalvo = concluido?.pedido;
  const campos = {
    metodo: el('select', { id: ids.metodo, class: 'campo', name: 'metodo' },
      METODOS.map((m) => el('option', { value: m, selected: m === ini.metodo }, m))),
    url: el('input', { id: ids.url, class: 'campo', name: 'url', type: 'text', inputmode: 'url',
      autocomplete: 'off', spellcheck: 'false', autocapitalize: 'off', value: ini.url }),
    cabecalhos: el('textarea', { id: ids.cabecalhos, class: 'campo', name: 'cabecalhos', spellcheck: 'false',
      placeholder: 'Content-Type: application/json', value: ini.cabecalhos ?? '' }),
    corpo: el('textarea', { id: ids.corpo, class: 'campo', name: 'corpo', spellcheck: 'false',
      placeholder: '{ "title": "Miau!" }', value: ini.corpo ?? '' }),
  };
  const extrasForm = el('fieldset', { class: 'form__extra' },
    el('legend', {}, 'Cabeçalhos e corpo'),
    el('label', { class: 'rotulo', for: ids.cabecalhos }, 'Cabeçalhos (um por linha, Nome: valor)'), campos.cabecalhos,
    el('label', { class: 'rotulo', for: ids.corpo }, 'Corpo'), campos.corpo,
  );
  /** Põe no formulário o pedido salvo ou, sem ele, o inicial do desafio. */
  function preencher(pedido) {
    campos.metodo.value = METODOS.includes(pedido?.metodo) ? pedido.metodo : ini.metodo;
    campos.url.value = pedido ? pedido.url : ini.url;
    campos.cabecalhos.value = pedido ? pedido.cabecalhosTexto : ini.cabecalhos ?? '';
    campos.corpo.value = pedido ? pedido.corpo : ini.corpo ?? '';
  }
  preencher(pedidoSalvo);

  const botaoEnviar = el('button', { type: 'submit', class: 'botao botao--rosa botao--largo' }, 'Enviar requisição');
  const erros = new Map();

  function limparErros() {
    for (const [campo, msg] of erros) {
      campos[campo].removeAttribute('aria-invalid');
      campos[campo].removeAttribute('aria-describedby');
      msg.remove();
    }
    erros.clear();
  }

  /** Trava o envio: o botão é desativado na hora e só volta no finally. */
  async function comTrava(acao) {
    if (enviando) return;
    enviando = true;
    botaoEnviar.disabled = true;
    try { await acao(); } finally {
      enviando = false;
      botaoEnviar.disabled = false;
    }
  }

  const form = el('form', { class: 'form', novalidate: true, 'aria-label': 'Montar a requisição',
    onsubmit: (ev) => {
      ev.preventDefault();
      comTrava(() => {
        limparErros();
        return aoEnviar({ metodo: campos.metodo.value, url: campos.url.value,
          cabecalhosTexto: campos.cabecalhos.value, corpo: campos.corpo.value }, ajudaUsada);
      });
    } },
    el('label', { class: 'rotulo', for: ids.metodo }, 'Método'), campos.metodo,
    el('label', { class: 'rotulo', for: ids.url }, 'URL'), campos.url,
    extrasForm, botaoEnviar,
  );

  const regiao = el('div', { class: 'desafio__regiao', 'aria-live': 'polite' });
  const detalhes = el('div', { class: 'desafio__resposta' });

  // ↻ Refazer: só aparece em fase concluída (ou logo depois do primeiro acerto).
  const botaoRefazer = el('button', { type: 'button', class: 'botao botao--pequeno botao-refazer',
    'aria-label': 'Refazer a fase', title: 'Refazer a fase', hidden: !concluido, onclick: () => refazer() },
  el('span', { 'aria-hidden': 'true' }, '↻'));

  function refazer() {
    if (enviando) return; // não mistura com uma resposta que ainda vai chegar
    limparErros();
    preencher(null);
    regiao.replaceChildren();
    detalhes.replaceChildren();
    ajudaUsada = 'sem';
    dicasVistas = 0;
    listaDicas.replaceChildren();
    botaoDica.removeAttribute('aria-disabled');
    listaPassos.hidden = true;
    botaoPasso.setAttribute('aria-expanded', 'false');
    atualizarBotaoDica();
    atualizarAviso();
    el_.dispatchEvent(new CustomEvent('refazer', { bubbles: true }));
    campos.url.focus();
  }

  const titulo = el('h2', { class: 'desafio__titulo', id: ids.titulo, tabindex: '-1' }, desafio.titulo);
  const raiz = el('article', { class: 'desafio', 'aria-labelledby': ids.titulo },
    el('button', { type: 'button', class: 'botao desafio__voltar', onclick: () => aoVoltar() }, '← Voltar à trilha'),
    el('header', { class: 'desafio__cabeca' },
      el('span', { class: 'selo' }, String(desafio.codigo)),
      titulo,
      el('p', { class: 'desafio__texto desafio__objetivo' }, desafio.objetivo),
      el('p', { class: 'desafio__texto' }, desafio.cenario),
      // O CSS põe esta coluna no canto superior direito, ao lado do selo.
      // Outras ações entram acima da ajuda, como o ↻ de refazer a fase.
      el('div', { class: 'desafio__acoes' },
        botaoRefazer,
        el('div', { class: 'desafio__ajuda-botoes', role: 'group', 'aria-label': 'Ajuda' }, botaoDica, botaoPasso))),
    el('section', { class: 'ajuda', 'aria-label': 'Dicas e passos' }, avisoAjuda, caixaAjuda),
    el('section', { 'aria-label': 'Requisição' }, form),
    el('section', { class: 'desafio__resultado', 'aria-label': 'Resposta do servidor' }, regiao, detalhes),
  );
  el_.replaceChildren(raiz);

  function blocoCodigo(nome, codigo) {
    const copiar = el('button', { type: 'button', class: 'botao botao--pequeno', 'aria-label': `Copiar código ${nome}` }, 'Copiar');
    copiar.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(codigo);
        copiar.textContent = 'Copiado!';
      } catch {
        copiar.textContent = 'Não deu para copiar';
      }
      setTimeout(() => { copiar.textContent = 'Copiar'; }, 1600);
    });
    return el('div', { class: 'codigo-gerado' },
      el('div', { class: 'codigo-gerado__topo' }, el('span', {}, nome), copiar),
      el('pre', {}, el('code', {}, codigo)));
  }

  /** Resultado salvo de uma fase concluída: estrelas, status esperado, gato e o código do pedido. */
  function mostrarSalvo({ estrelas: n, pedido }) {
    const frase = textoDoStatus(desafio.codigo);
    regiao.replaceChildren(el('div', { class: 'resultado resultado--acerto' },
      el('p', { class: 'resultado__titulo' }, `Fase concluída com ${n} de 3 estrelas.`),
      estrelas(n),
      el('p', { class: 'resultado__codigo' }, `${desafio.codigo} ${frase}`.trim()),
    ));
    const img = el('img', { src: `https://http.cat/${desafio.codigo}`, width: 750, height: 600, loading: 'lazy',
      alt: desafio.altGato ? `${desafio.altGato}, ilustrando o código ${desafio.codigo} ${frase}`.trim()
        : `Gato ilustrando o código ${desafio.codigo} ${frase}`.trim() });
    img.addEventListener('error', () => img.replaceWith(el('p', { class: 'desafio__texto' }, 'Não deu para carregar o gato agora.')));
    const validado = pedido ? validarPedido(pedido, desafio) : null;
    detalhes.replaceChildren(
      el('figure', { class: 'gato' }, img),
      ...(validado?.ok ? [
        el('h3', {}, 'O pedido que resolveu a fase'),
        blocoCodigo('fetch', gerarFetch(validado.pedido)),
        blocoCodigo('curl', gerarCurl(validado.pedido)),
      ] : []),
    );
  }
  if (concluido) mostrarSalvo(concluido);
  titulo.focus();

  return {
    regiao,
    /** O desafio ainda está na tela? (respostas atrasadas são ignoradas) */
    ativo: () => raiz.isConnected,

    /** Depois do acerto a fase está concluída: mostra o ↻. */
    marcarConcluida() {
      botaoRefazer.hidden = false;
    },

    mostrarCarregando() {
      botaoEnviar.disabled = true;
      detalhes.replaceChildren();
      regiao.replaceChildren(el('div', { class: 'carregando carregando--linha' },
        el('span', { class: 'carregando__gato', 'aria-hidden': 'true' }, '🐱'),
        el('span', {}, 'Enviando', el('span', { class: 'carregando__pontos', 'aria-hidden': 'true' }))));
    },

    mostrarResultado(verificacao, resposta, pedido) {
      const { resultado } = verificacao;
      const viuRedirecao = Boolean(desafio.verificar.redirecionado) && resposta.redirecionado;
      const frase = textoDoStatus(resposta.status, resposta.statusText);
      const mensagem = mensagemResultado(desafio, verificacao, resposta);
      regiao.replaceChildren(el('div', { class: `resultado resultado--${resultado}` },
        el('p', { class: 'resultado__titulo' }, mensagem),
        el('p', { class: 'resultado__codigo' }, `${resposta.status} ${frase}`.trim()),
        viuRedirecao ? el('p', {}, `302 → ${resposta.status} (o fetch seguiu o redirecionamento)`) : null,
      ));

      // No desafio do 302, o gato mostra o código que aconteceu no caminho.
      const codigoGato = viuRedirecao ? desafio.codigo : resposta.status;
      const fraseGato = viuRedirecao ? textoDoStatus(desafio.codigo) : frase;
      const img = el('img', { src: `https://http.cat/${codigoGato}`, width: 750, height: 600, loading: 'lazy',
        alt: `Gato ilustrando o código ${codigoGato} ${fraseGato}`.trim() });
      img.addEventListener('error', () => img.replaceWith(el('p', { class: 'desafio__texto' }, 'Não deu para carregar o gato agora.')));
      const linhas = Object.entries(resposta.cabecalhos ?? {}).map(([k, v]) => `${k}: ${v}`).join('\n');
      detalhes.replaceChildren(
        el('figure', { class: 'gato' }, img),
        el('section', { class: 'resposta__secao' }, el('h3', {}, 'Cabeçalhos da resposta'),
          el('pre', { class: 'codigo-gerado' }, linhas || '(nenhum cabeçalho visível)')),
        el('section', { class: 'resposta__secao' }, el('h3', {}, 'Corpo da resposta'),
          el('pre', { class: 'codigo-gerado' }, cortar(resposta.corpo) || '(corpo vazio)')),
        el('h3', {}, 'O mesmo pedido em código'),
        blocoCodigo('fetch', gerarFetch(pedido)),
        blocoCodigo('curl', gerarCurl(pedido)),
      );
    },

    mostrarErroCampo(campo, erro) {
      const alvo = campos[campo] ?? campos.url;
      const idErro = `${alvo.id}-erro`;
      const msg = el('p', { class: 'campo__erro', id: idErro }, erro);
      alvo.setAttribute('aria-invalid', 'true');
      alvo.setAttribute('aria-describedby', idErro);
      alvo.after(msg);
      erros.set(campo in campos ? campo : 'url', msg);
      regiao.replaceChildren();
      detalhes.replaceChildren();
      alvo.focus();
    },

    /** Erro da API (ErroApi) ou, com `erro` nulo, um erro inesperado do site. */
    mostrarErroApi(erro) {
      const dica = erro?.tipo === 'tempo' ? 'Espere um pouco e tente de novo.'
        : erro?.tipo === 'rede' ? 'Quando a conexão voltar, é só tentar de novo.'
          : erro ? 'Revise o método e os cabeçalhos e tente de novo.' : 'Tente de novo daqui a pouco.';
      regiao.replaceChildren(el('div', { class: 'resultado resultado--erro' },
        el('p', { class: 'resultado__titulo' }, erro ? 'A requisição não chegou ao servidor.' : 'Algo deu errado por aqui.'),
        el('p', {}, erro?.message || 'Não foi culpa sua: o site tropeçou ao mostrar a resposta.'),
        el('p', {}, dica),
        el('button', { type: 'button', class: 'botao botao--rosa', onclick: () => {
          // Reenvia o formulário como está agora (campos e ajuda atuais).
          // O botão some com o carregamento: o foco vai antes para o campo da URL.
          campos.url.focus();
          form.requestSubmit();
        } }, 'Tentar de novo'),
      ));
    },
  };
}

// ---------- Laboratório ----------

/**
 * Desenha o laboratório de teoria: um cartão por código, cada um com o seu
 * "Ver acontecer", carregamento, resultado e erro independentes (por id).
 * `aoVer(id)` deve devolver uma Promise; o botão fica travado até ela acabar.
 */
export function renderLaboratorio(el_, teoria, progresso, aoVer, aoVoltar) {
  const idTitulo = novoId('titulo');
  const cartoes = new Map();

  function cartao(t) {
    const idCartao = novoId('teoria');
    const botao = el('button', { type: 'button', class: 'botao botao--ciano cartao-teoria__botao',
      'aria-label': `Ver acontecer o ${t.codigo}`, onclick: () => ver(t.id) }, 'Ver acontecer');
    const regiao = el('div', { class: 'cartao-teoria__regiao', 'aria-live': 'polite' });
    const gato = el('div', { class: 'cartao-teoria__gato' });
    const jaVisto = progresso.teoriaVista.includes(t.id);
    const artigo = el('article', { class: 'cartao-teoria', 'aria-labelledby': `${idCartao}-titulo` },
      el('span', { class: 'selo' }, String(t.codigo)),
      el('h3', { class: 'cartao-teoria__titulo', id: `${idCartao}-titulo` }, t.titulo),
      el('p', {}, t.cenario),
      el('p', { class: 'cartao-teoria__aviso' }, AVISO_LABORATORIO),
      jaVisto ? el('p', { class: 'cartao-teoria__visto' }, 'Você já viu este código.') : null,
      botao, regiao, gato,
    );
    cartoes.set(t.id, { t, botao, regiao, gato, ocupado: false });
    return el('li', {}, artigo);
  }

  /** Trava o cartão enquanto a requisição dele está no ar (sem pedido duplo). */
  async function trava(id, acao) {
    const c = cartoes.get(id);
    if (!c || c.ocupado) return;
    c.ocupado = true;
    // aria-disabled em vez de disabled: o foco continua no botão.
    c.botao.setAttribute('aria-disabled', 'true');
    try { await acao(); } catch (e) { console.error(e); } finally {
      c.ocupado = false;
      c.botao.removeAttribute('aria-disabled');
    }
  }
  const ver = (id) => trava(id, () => aoVer(id));

  const titulo = el('h2', { class: 'desafio__titulo', id: idTitulo, tabindex: '-1' }, 'Laboratório de teoria');
  const raiz = el('article', { class: 'desafio laboratorio', 'aria-labelledby': idTitulo },
    el('button', { type: 'button', class: 'botao desafio__voltar', onclick: () => aoVoltar() }, '← Voltar à trilha'),
    el('header', {}, titulo,
      el('p', { class: 'desafio__texto' }, 'Alguns códigos só acontecem quando o servidor quer. Aperte "Ver acontecer" e veja cada um chegar de verdade. Cada código novo vale 5 XP.')),
    el('ul', { class: 'laboratorio__cartoes' }, teoria.map(cartao)),
  );
  el_.replaceChildren(raiz);
  titulo.focus();

  /** Cartão do id, ou null se o laboratório já saiu da tela. */
  const pegar = (id) => (raiz.isConnected ? cartoes.get(id) ?? null : null);

  return {
    /** O laboratório ainda está na tela? (respostas atrasadas são ignoradas) */
    ativo: () => raiz.isConnected,

    mostrarCarregando(id) {
      const c = pegar(id);
      if (!c) return;
      c.gato.replaceChildren();
      c.regiao.replaceChildren(el('div', { class: 'carregando carregando--linha' },
        el('span', { class: 'carregando__gato', 'aria-hidden': 'true' }, '🐱'),
        el('span', {}, 'Enviando', el('span', { class: 'carregando__pontos', 'aria-hidden': 'true' }))));
    },

    mostrarResposta(id, resposta, xpGanho) {
      const c = pegar(id);
      if (!c) return;
      const { codigo, altGato } = c.t;
      const frase = textoDoStatus(resposta.status, resposta.statusText);
      const certo = resposta.status === codigo;
      const aviso = avisoXpTeoria(xpGanho);
      c.regiao.replaceChildren(el('div', { class: `resultado resultado--${certo ? 'acerto' : 'diferente'}` },
        el('p', { class: 'resultado__titulo' }, mensagemTeoria(codigo, resposta.status)),
        el('p', { class: 'resultado__codigo' }, `${resposta.status} ${frase}`.trim()),
        aviso == null ? null
          : xpGanho > 0 ? el('span', { class: 'selo conquista__xp' }, aviso)
            : el('p', { class: 'cartao-teoria__visto' }, aviso),
      ));
      const img = el('img', { src: `https://http.cat/${resposta.status}`, width: 750, height: 600, loading: 'lazy',
        alt: certo && altGato ? `${altGato}, ilustrando o código ${codigo} ${frase}`.trim()
          : `Gato ilustrando o código ${resposta.status} ${frase}`.trim() });
      img.addEventListener('error', () => img.replaceWith(el('p', {}, 'Não deu para carregar o gato agora.')));
      c.gato.replaceChildren(el('figure', { class: 'gato' }, img));
    },

    mostrarErroApi(id, erro, tentarDeNovo) {
      const c = pegar(id);
      if (!c) return;
      const dica = erro?.tipo === 'tempo' ? 'Espere um pouco e tente de novo.'
        : erro?.tipo === 'rede' ? 'Quando a conexão voltar, é só tentar de novo.'
          : 'Tente de novo daqui a pouco.';
      c.gato.replaceChildren();
      c.regiao.replaceChildren(el('div', { class: 'resultado resultado--erro' },
        el('p', { class: 'resultado__titulo' }, erro ? 'A requisição não chegou ao servidor.' : 'Algo deu errado por aqui.'),
        el('p', {}, erro?.message || 'Não foi culpa sua: o site tropeçou ao mostrar a resposta.'),
        el('p', {}, dica),
        el('button', { type: 'button', class: 'botao botao--rosa', onclick: () => {
          // O botão some com o carregamento: o foco volta para o "Ver acontecer" do cartão.
          c.botao.focus();
          trava(id, tentarDeNovo);
        } }, 'Tentar de novo'),
      ));
    },
  };
}

// ---------- Página inicial ----------

export const FRASE_INICIO = 'Aprenda os códigos de status HTTP fazendo requisições de verdade: cada fase é um código, cada acerto vale estrelas e um gato.';

/** Skin desenhada dentro de um <span> que o leitor de tela ignora (o nome vem do texto ao lado). */
function skinDecorativa(skin, tamanho, classe) {
  const caixa = el('span', { class: classe, 'aria-hidden': 'true' });
  caixa.append(desenharSkin(skin, { tamanho }));
  return caixa;
}

/**
 * Página inicial: título, frase, apelido, escolha de skin e "Jogar".
 * Chama `aoJogar(apelido, skinId)` só com o perfil válido (apelido já aparado).
 * O "Jogar" fica com aria-disabled (continua focável) e, se clicado com o
 * apelido inválido, mostra o erro no campo.
 */
export function renderInicio(el_, progresso, aoJogar, { aoEscolherSkin } = {}) {
  const ids = { titulo: novoId('inicio'), apelido: novoId('apelido'), ajuda: novoId('apelido-ajuda'),
    erro: novoId('apelido-erro'), skins: novoId('skins') };
  let skinId = SKINS.some((s) => s.id === progresso.skin) ? progresso.skin : SKINS[0].id;
  let tocado = false;
  const skinAtual = () => SKINS.find((s) => s.id === skinId);

  const palco = el('div', { class: 'inicio__palco' });
  const legenda = el('p', { class: 'inicio__legenda', 'aria-hidden': 'true' });
  function desenharPalco() {
    const skin = skinAtual();
    const gato = desenharSkin(skin, { tamanho: 192 });
    gato.classList.add('inicio__gato');
    palco.replaceChildren(gato, el('span', { class: 'inicio__chao', 'aria-hidden': 'true' }));
    legenda.textContent = `${skin.nome} · ${skin.descricao}`;
  }

  const campo = el('input', {
    id: ids.apelido, class: 'campo inicio__campo', type: 'text', maxlength: String(APELIDO_MAXIMO),
    autocomplete: 'nickname', spellcheck: 'false', placeholder: 'Ex.: Miau', value: progresso.apelido ?? '',
    'aria-describedby': `${ids.ajuda} ${ids.erro}`,
  });
  const erro = el('p', { id: ids.erro, class: 'campo__erro', hidden: true });
  const jogar = el('button', { type: 'submit', class: 'botao botao--rosa botao--largo inicio__jogar' }, 'Jogar ▶');

  function atualizar() {
    const v = validarApelido(campo.value);
    jogar.setAttribute('aria-disabled', String(!v.ok));
    const mostrar = tocado && !v.ok;
    campo.setAttribute('aria-invalid', String(mostrar));
    erro.hidden = !mostrar;
    erro.textContent = mostrar ? v.erro : '';
    return v;
  }

  const opcoes = SKINS.map((skin) => el('button', {
    type: 'button', role: 'radio', class: 'skin-opcao', 'data-skin': skin.id,
    'aria-label': `${skin.nome}: ${skin.descricao}`,
    onclick: () => escolher(skin.id, false),
  }, skinDecorativa(skin, 64, 'skin-opcao__gato'), el('span', { class: 'skin-opcao__nome', 'aria-hidden': 'true' }, skin.nome)));

  function marcar() {
    for (const o of opcoes) {
      const sim = o.dataset.skin === skinId;
      o.setAttribute('aria-checked', String(sim));
      o.tabIndex = sim ? 0 : -1;
    }
  }

  function escolher(id, focar) {
    const mudou = id !== skinId;
    skinId = id;
    marcar();
    if (focar) opcoes.find((o) => o.dataset.skin === id)?.focus();
    if (mudou) desenharPalco();
    aoEscolherSkin?.(id);
  }

  const grupo = el('div', {
    role: 'radiogroup', class: 'skins', 'aria-labelledby': ids.skins,
    onkeydown: (ev) => {
      const i = SKINS.findIndex((s) => s.id === skinId);
      const passo = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key];
      let novo = null;
      if (passo) novo = (i + passo + SKINS.length) % SKINS.length;
      else if (ev.key === 'Home') novo = 0;
      else if (ev.key === 'End') novo = SKINS.length - 1;
      if (novo === null) return;
      ev.preventDefault();
      escolher(SKINS[novo].id, true);
    },
  }, opcoes);

  campo.addEventListener('input', atualizar);
  campo.addEventListener('blur', () => {
    if (campo.value !== '') tocado = true;
    atualizar();
  });

  const form = el('form', {
    class: 'inicio__form', novalidate: true,
    onsubmit: (ev) => {
      ev.preventDefault();
      tocado = true;
      const v = atualizar();
      if (!v.ok) {
        campo.focus();
        return;
      }
      aoJogar(v.apelido, skinId);
    },
  },
  el('label', { class: 'rotulo', for: ids.apelido }, 'Seu apelido'),
  campo,
  el('p', { id: ids.ajuda, class: 'inicio__ajuda' }, `De 1 a ${APELIDO_MAXIMO} caracteres. Aparece no topo da página.`),
  erro,
  el('h3', { id: ids.skins, class: 'inicio__subtitulo' }, 'Escolha o seu gato'),
  grupo,
  jogar);

  const secao = el('section', { class: 'inicio', 'aria-labelledby': ids.titulo },
    el('div', { class: 'inicio__hero' },
      el('h2', { class: 'inicio__titulo', id: ids.titulo, tabindex: '-1' },
        'Request ', el('span', { class: 'logo__destaque' }, 'Cat')),
      el('p', { class: 'inicio__frase' }, FRASE_INICIO),
      palco,
      legenda),
    form);

  desenharPalco();
  marcar();
  atualizar();
  el_.replaceChildren(secao);
  return { titulo: secao.querySelector('h2'), campo };
}

/** Topo: a skin pequena e o apelido (sempre como texto). Some sem perfil. */
export function renderPerfil(el_, progresso) {
  const skin = SKINS.find((s) => s.id === progresso.skin);
  if (!progresso.apelido || !skin) {
    el_.hidden = true;
    el_.replaceChildren();
    return;
  }
  el_.title = `${progresso.apelido} (${skin.nome})`;
  el_.replaceChildren(skinDecorativa(skin, 32, 'perfil__gato'), el('span', { class: 'perfil__nome' }, progresso.apelido));
  el_.hidden = false;
}

// ---------- Conquista ----------

export const AVISO_REPETICAO = 'Fase já concluída: sem XP desta vez.';

/**
 * Mostra as estrelas desta tentativa, o XP ganho e, se for o caso, o aviso de
 * nível desbloqueado. Num replay (`repeticao`) não há XP: avisa isso e, se as
 * estrelas salvas (`melhor`) forem outras, lembra quantas ficaram.
 */
export function mostrarConquista(el_, { estrelas: n, melhor = n, xpGanho, desbloqueou, repeticao = false }) {
  el_.append(el('div', { class: 'conquista' },
    el('p', { class: 'so-leitor' }, `${n} de 3 estrelas.`),
    estrelas(n),
    repeticao ? el('p', { class: 'conquista__recorde' }, AVISO_REPETICAO)
      : el('span', { class: 'selo conquista__xp' }, `+${xpGanho} XP`),
    melhor !== n ? el('p', { class: 'conquista__recorde' }, `As estrelas desta fase continuam ${melhor} de 3.`) : null,
    desbloqueou ? el('p', { class: 'conquista__nivel' }, 'Nível desbloqueado!') : null,
  ));
}
