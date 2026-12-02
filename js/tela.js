// Desenha a trilha, a tela do desafio e o resultado no DOM.
// Todo texto vindo do aluno ou da API entra por textContent (nunca innerHTML).
// A parte comum da tela de fase (casca), as abas e a conquista ficam em js/casca.js.
import { TEORIA } from './desafios.js';
import {
  nivelLiberado, faseLiberada, trilhaLiberada, trilhaExigida, validarApelido, APELIDO_MAXIMO,
} from './progresso.js';
import { PEDIDOS } from './trilhas/pedidos.js';
import { el, estrelas, novoId, somarDescricao, tirarDescricao } from './dom.js';
import { ligarEditor } from './editor.js';
import { renderCasca, seloDaFase } from './casca.js';
import { SKINS, desenharSkin, desenharGatoHacker } from './skins.js';
import { gerarFetch, gerarCurl } from './codigo.js';
import { validarPedido } from './verificar.js';

export const LIMITE_CORPO = 2000;
export const AVISO_LABORATORIO = 'Esse código não dá pra conseguir de verdade aqui, só ver ele acontecer.';
const METODOS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
// O laboratório libera junto com este nível (Nível 2 completo) e fica logo antes dele no mapa.
// Ele só existe na Rota dos Pedidos.
const NIVEL_LABORATORIO = 3;
const TRILHA_DO_LABORATORIO = PEDIDOS.id;
export const NOME_ROTA = PEDIDOS.nome;
// HTTP/2 não manda a frase do status, então o statusText pode vir vazio.
const FRASES = {
  200: 'OK', 201: 'Created', 301: 'Moved Permanently', 302: 'Found', 400: 'Bad Request',
  401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed',
  206: 'Partial Content', 304: 'Not Modified', 406: 'Not Acceptable', 412: 'Precondition Failed',
  416: 'Range Not Satisfiable',
  418: "I'm a Teapot", 500: 'Internal Server Error', 503: 'Service Unavailable',
};

// Re-exportadas daqui para quem já importava de tela.js.
export {
  maiorAjuda, rotuloDica, avisoAjuda, seloDaFase, indiceDaAba, renderAbas, renderCasca, mostrarConquista,
  AVISO_REPETICAO, ID_PAINEL_TRILHA, idDaAba,
} from './casca.js';

// ---------- Funções puras (testadas em tests/tela.test.js) ----------

/** Nome do nível na trilha (`trilha.niveis`) ou, sem nome, "Nível N". */
export function nomeDoNivel(trilha, nivel) {
  return trilha.niveis?.[nivel] ?? `Nível ${nivel}`;
}

/**
 * Primeira fase depois de `idAtualDaFase` que está liberada na fila e não
 * concluída (volta ao começo da lista se preciso). `null` se não houver.
 * Nunca devolve fase bloqueada. Sem laboratório.
 */
export function proximaFase(fases, progresso, idAtualDaFase) {
  const abre = (f) => faseLiberada(progresso, fases, f.id) && !(progresso.concluidos[f.id] > 0);
  const i = fases.findIndex((f) => f.id === idAtualDaFase);
  const ordem = [...fases.slice(i + 1), ...fases.slice(0, i + 1)];
  return ordem.find((f) => f.id !== idAtualDaFase && abre(f))?.id ?? null;
}

/** O laboratório libera ao concluir o Nível 2, mesmo com o Nível 3 por fazer (fica fora da fila). */
export function laboratorioLiberado(progresso, desafios) {
  return nivelLiberado(progresso, NIVEL_LABORATORIO, desafios);
}

/** Ids dos nós na ordem do mapa: os níveis antes do laboratório, o laboratório e o resto. */
export function ordemDaTrilha(desafios) {
  const antes = desafios.filter((d) => d.nivel < NIVEL_LABORATORIO).map((d) => d.id);
  const depois = desafios.filter((d) => d.nivel >= NIVEL_LABORATORIO).map((d) => d.id);
  return [...antes, 'laboratorio', ...depois];
}

/**
 * Id do nó "atual", na ordem do mapa: o primeiro desafio não concluído e
 * liberado na fila, ou o laboratório liberado com teoria por ver.
 */
export function idAtual(desafios, progresso, teoria = TEORIA) {
  const faltaTeoria = teoria.some((t) => !progresso.teoriaVista.includes(t.id));
  return ordemDaTrilha(desafios).find((id) => {
    if (id === 'laboratorio') return faltaTeoria && laboratorioLiberado(progresso, desafios);
    return !(progresso.concluidos[id] > 0) && faseLiberada(progresso, desafios, id);
  }) ?? null;
}

/** Aviso do painel de uma trilha bloqueada: "Termine a Trilha 1 para liberar a Oficina de Tags." */
export function avisoTrilhaBloqueada(trilhas, id) {
  const trilha = trilhas.find((t) => t.id === id);
  const exigida = trilhaExigida(trilhas, id);
  return `Termine a ${exigida?.rotuloAba ?? exigida?.nome ?? 'trilha anterior'} para liberar a ${trilha?.nome ?? 'trilha'}.`;
}

// Quantos níveis da trilha já têm alguma fase liberada na fila.
const niveisAbertos = (p, trilha) => new Set(
  trilha.fases.filter((f) => faseLiberada(p, trilha.fases, f.id)).map((f) => f.nivel),
).size;

/**
 * O que um acerto desbloqueou, comparando o progresso de `antes` e de `depois`:
 * uma trilha nova ("Trilha 2 desbloqueada: Oficina de Tags!"), a primeira fase
 * de um nível novo ("Nível desbloqueado!") ou nada (null). A trilha ganha.
 */
export function avisoDesbloqueio(antes, depois, trilha, trilhas) {
  const nova = trilhas.find((t) => t.id !== trilha.id
    && !trilhaLiberada(antes, trilhas, t.id) && trilhaLiberada(depois, trilhas, t.id));
  if (nova) return `${nova.rotuloAba ?? nova.nome} desbloqueada: ${nova.nome}!`;
  return niveisAbertos(depois, trilha) > niveisAbertos(antes, trilha) ? 'Nível desbloqueado!' : null;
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

/** Aviso de XP de um cartão de teoria: "+5 XP" na primeira vez, um lembrete depois. */
export function avisoXpTeoria(xpGanho) {
  if (typeof xpGanho !== 'number') return null;
  return xpGanho > 0 ? `+${xpGanho} XP` : 'Você já tinha visto este código, então não ganha XP de novo.';
}

/** Frase principal do resultado de uma tentativa no desafio. */
export function mensagemResultado(desafio, { resultado, esperado, recebido }, resposta) {
  const redirecao = Boolean(desafio.verificar.redirecionado);
  const viuRedirecao = redirecao && Boolean(resposta?.redirecionado);
  if (resultado === 'acerto') return `Acertou! Você fez o servidor responder o código de status ${desafio.codigo}!`;
  if (resultado === 'atalho') {
    return `Deu ${viuRedirecao ? desafio.codigo : recebido}, mas não pelo caminho que o desafio pede 😼 Releia as dicas ou abra o passo a passo.`;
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

// ---------- Trilha ----------

/** A trilha tem o laboratório de teoria? (só a Rota dos Pedidos) */
export function temLaboratorio(trilha) {
  return trilha.id === TRILHA_DO_LABORATORIO;
}

/**
 * Trilha bloqueada: no lugar do mapa, o nome da trilha e o aviso do que falta
 * ("Termine a Trilha 1 para liberar a Oficina de Tags.").
 */
export function renderTrilhaBloqueada(el_, trilha, trilhas) {
  el_.classList.add('trilha');
  el_.setAttribute('aria-label', trilha.nome);
  el_.replaceChildren(
    el('h2', { class: 'trilha__nome' }, trilha.nome),
    el('p', { class: 'trilha__aviso' }, el('span', { 'aria-hidden': 'true' }, '🔒 '), avisoTrilhaBloqueada(trilhas, trilha.id)),
  );
}

/**
 * Gato decorativo de um nível: a skin gira pela lista e o lado alterna.
 * O `indice` conta os níveis da trilha (o laboratório da Rota não é nível e não ganha gato).
 */
export function gatoDoNivel(indice) {
  return { skin: SKINS[indice % SKINS.length], lado: indice % 2 === 0 ? 'esquerda' : 'direita' };
}

/**
 * Preenche o `el` (um <nav>) com as seções de nível e os nós da trilha.
 * Cada fase libera na fila (faseLiberada); os níveis são só agrupamento.
 * Os nós mostram o selo da fase; o laboratório só entra na Rota dos Pedidos.
 */
export function renderTrilha(el_, trilha, progresso, aoEscolher) {
  const fases = trilha.fases;
  const comLab = temLaboratorio(trilha);
  el_.classList.add('trilha');
  el_.setAttribute('aria-label', trilha.nome);
  const atual = idAtual(fases, progresso, comLab ? TEORIA : []);
  const niveis = [...new Set(fases.map((d) => d.nivel))].sort((a, b) => a - b);

  // Nó bloqueado: o 🔒 entra no lugar do código/selo (o nome acessível vem do aria-label).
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
      }, estado === 'bloqueado' ? el('span', { class: 'no__cadeado', 'aria-hidden': 'true' }, '🔒') : texto),
      el('span', { class: 'no__rotulo', 'aria-hidden': 'true' }, rotulo),
      feitas > 0 ? estrelas(feitas) : null,
    );
  };

  const secoes = niveis.map((nivel, indice) => {
    const idTitulo = novoId('nivel');
    const { skin, lado } = gatoDoNivel(indice);
    return el('section', { class: 'trilha__secao', 'aria-labelledby': idTitulo },
      el('h3', { class: 'trilha__nivel', id: idTitulo }, nomeDoNivel(trilha, nivel)),
      el('span', { class: `trilha__gato trilha__gato--${lado}`, 'aria-hidden': 'true' }, desenharSkin(skin, { tamanho: 56 })),
      el('ol', { class: 'trilha__nos' }, fases.filter((d) => d.nivel === nivel).map((d) => no({
        id: d.id, texto: seloDaFase(d), rotulo: d.titulo,
        nome: d.tipo === 'pedido' ? `Desafio ${d.codigo}` : `${seloDaFase(d)}: ${d.titulo}`,
        liberado: faseLiberada(progresso, fases, d.id), feitas: progresso.concluidos[d.id] ?? 0,
      }))),
    );
  });

  if (comLab) {
    const idLab = novoId('nivel');
    const secaoLab = el('section', { class: 'trilha__secao', 'aria-labelledby': idLab },
      el('h3', { class: 'trilha__nivel', id: idLab }, 'Laboratório · Teoria'),
      el('ol', { class: 'trilha__nos' }, no({
        id: 'laboratorio', texto: 'LAB', rotulo: TEORIA.map((t) => t.codigo).join(' · '),
        nome: 'Laboratório', liberado: laboratorioLiberado(progresso, fases), feitas: 0,
      })),
    );
    // Mesma ordem de ordemDaTrilha: o laboratório entra antes da seção do Nível 3.
    const posLab = niveis.filter((n) => n < NIVEL_LABORATORIO).length;
    secoes.splice(posLab, 0, secaoLab);
  }
  el_.replaceChildren(el('h2', { class: 'trilha__nome' }, trilha.nome), ...secoes);
}

// ---------- Desafio (tipo pedido) ----------

/**
 * Desenha a fase do tipo `pedido` (a casca comum mais o formulário da
 * requisição) e devolve os controles usados pelo main.js.
 * Com `concluido = { estrelas, pedido }` (fase já concluída), abre mostrando o
 * resultado salvo, sem requisição, e com o botão ↻ para refazer. `pedido` são
 * os valores crus do formulário e pode faltar (progresso antigo).
 * O ↻ avisa com o evento "refazer".
 */
export function renderDesafio(el_, desafio, aoEnviar, aoVoltar, { concluido, aoSaibaMais } = {}) {
  const ids = { metodo: novoId('metodo'), url: novoId('url'), cabecalhos: novoId('cabecalhos'), corpo: novoId('corpo') };
  let enviando = false;

  const casca = renderCasca(el_, desafio, {
    concluido, aoVoltar, aoSaibaMais,
    aoRefazer() {
      if (enviando) return false; // não mistura com uma resposta que ainda vai chegar
      limparErros();
      preencher(null);
      detalhes.replaceChildren();
      campos.url.focus();
      return true;
    },
  });
  const { regiao } = casca;

  // Formulário.
  const ini = desafio.inicial;
  const pedidoSalvo = concluido?.pedido;
  const campos = {
    metodo: el('select', { id: ids.metodo, class: 'campo', name: 'metodo' },
      el('option', { value: '', disabled: true, selected: ini.metodo === '' }, 'Escolha o método'),
      ...METODOS.map((m) => el('option', { value: m, selected: m === ini.metodo }, m))),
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
  // Ajudas de edição (js/editor.js): o aviso de teclado do corpo entra logo depois dele.
  ligarEditor(campos.cabecalhos, { modo: 'cabecalhos' });
  ligarEditor(campos.corpo, { modo: 'json' });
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
      tirarDescricao(campos[campo], msg.id); // o aviso de teclado continua ligado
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
          cabecalhosTexto: campos.cabecalhos.value, corpo: campos.corpo.value }, casca.ajudaUsada());
      });
    } },
    el('label', { class: 'rotulo', for: ids.metodo }, 'Método'), campos.metodo,
    el('label', { class: 'rotulo', for: ids.url }, 'URL'), campos.url,
    extrasForm, botaoEnviar,
  );

  const detalhes = el('div', { class: 'desafio__resposta' });
  casca.corpo.setAttribute('aria-label', 'Requisição');
  casca.corpo.append(form);
  casca.resultado.setAttribute('aria-label', 'Resposta do servidor');
  casca.resultado.append(detalhes);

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

  return {
    regiao,
    /** O desafio ainda está na tela? (respostas atrasadas são ignoradas) */
    ativo: casca.ativo,

    /** Depois do acerto a fase está concluída: mostra o ↻. */
    marcarConcluida: casca.marcarConcluida,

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
      somarDescricao(alvo, idErro, { primeiro: true }); // o erro é lido antes do aviso de teclado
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

export const FRASE_INICIO = 'Aprenda HTTP e HTML na prática: peça códigos de status de verdade e escreva tags, e cada acerto vale estrelas e um gato.';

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
  // Fora do formulário de apelido: a página de estudos é opcional e funciona sem JS.
  const estudos = el('p', { class: 'inicio__estudos' },
    el('a', { href: 'estudos.html', class: 'botao botao--ciano' },
      el('span', { 'aria-hidden': 'true' }, '📚'), ' Estudar antes de jogar'));
  el_.replaceChildren(secao, estudos);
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

// ---------- Reiniciar progresso e desafio hacker ----------

export const TEXTOS_REINICIO = {
  pergunta: 'Deseja reiniciar todo o progresso?',
  hacker: 'Você pode usar suas habilidades pra hackear…',
  dica: 'Dica: este site guarda tudo no localStorage.',
  soReiniciar: 'Fica pra próxima!',
  hackeado: 'Hackeado! 😼',
  preso: 'Preso!',
  naoConseguiu: 'Você não conseguiu hackear a tempo.',
  timer: 'Hackeie antes que a polícia chegue!',
  vazio: 'Ainda não há progresso para reiniciar.',
  atencao: 'Atenção: todo o seu progresso será perdido, incluindo os mini desafios feitos.',
};

/**
 * Texto do aria-live do timer, só nos marcos: 30 no começo, 10 ao cruzar
 * (o intervalo pode atrasar e pular o 10) e 0 no fim. `anterior` é o número
 * mostrado antes (null no começo). Fora dos marcos devolve null.
 */
export function anuncioDoTimer(restante, anterior) {
  if (restante === 0) return 'Tempo esgotado.';
  if (anterior == null) return `Faltam ${restante} segundos.`;
  if (restante <= 10 && anterior > 10) return 'Faltam 10 segundos.';
  return null;
}

/**
 * Troca o conteúdo do <dialog>: arte (opcional), título (o h2 que dá nome ao
 * diálogo), parágrafos e botões. O botão de índice `foco` recebe o foco.
 */
export function preencherDialogo(d, { classe = '', arte = null, titulo, depois = [], botoes, foco = 0 }) {
  const id = novoId('dialogo');
  const h2 = el('h2', { id, class: 'dialogo__titulo' }, titulo);
  const lista = botoes.map(({ texto, cor, aoClicar }) => el('button', {
    type: 'button', class: `botao${cor ? ` botao--${cor}` : ''}`, onclick: aoClicar,
  }, texto));
  d.className = `dialogo ${classe}`.trim();
  d.setAttribute('aria-labelledby', id);
  d.replaceChildren(...[arte, h2, ...depois].filter(Boolean), el('div', { class: 'dialogo__botoes' }, lista));
  lista[foco].setAttribute('autofocus', ''); // vale no showModal()
  lista[foco].focus(); // vale com o diálogo já aberto
  return { titulo: h2, botoes: lista };
}

/** Conteúdo do "Saiba mais" de uma fase: título com o selo (o código, na Rota), parágrafos e o link para a página de estudos. */
export function conteudoSaibaMais(desafio) {
  return {
    titulo: `${seloDaFase(desafio)} · ${desafio.titulo}`,
    paragrafos: desafio.saibaMais,
    link: { href: `estudos.html#${desafio.estudo}`, texto: 'Ler mais na página de estudos' },
  };
}

export const TEXTOS_SOBRE = {
  titulo: 'Sobre o projeto',
  ideia: [
    'O Request Cat nasceu de um trabalho prático de Frontend. Além de cumprir os requisitos, meu diferencial foi deixar o aprendizado de HTTP gamificado e educativo, para servir de exemplo em sala de aula.',
  ],
  comoFunciona: [
    'Eu usei HTML, CSS e JavaScript puros, sem framework e sem build.',
    'Os pedidos vão de verdade para httpbin.org e JSONPlaceholder, e os gatos vêm do http.cat.',
    'Na Rota dos Pedidos cada fase pede um código HTTP; na Oficina de Tags, uma tag ou um trecho de HTML.',
    'O progresso, o apelido e a skin ficam no localStorage do navegador.',
  ],
};

const LINKS_CREDITOS = [
  { texto: 'http.cat', href: 'https://http.cat' },
  { texto: 'httpbin', href: 'https://httpbin.org' },
  { texto: 'JSONPlaceholder', href: 'https://jsonplaceholder.typicode.com' },
];

/** Conteúdo do "Sobre o projeto": três partes (A ideia, Como funciona, Créditos) em `depois`. */
export function conteudoSobre() {
  const link = ({ texto, href }) => el('a', { class: 'dialogo__link', href, target: '_blank', rel: 'noopener noreferrer' }, texto);
  const [gatos, bin, json] = LINKS_CREDITOS.map(link);
  const paragrafos = (lista) => lista.map((p) => el('p', { class: 'dialogo__texto' }, p));
  return {
    titulo: TEXTOS_SOBRE.titulo,
    paragrafos: [],
    depois: [
      el('h3', { class: 'dialogo__subtitulo' }, 'A ideia'),
      ...paragrafos(TEXTOS_SOBRE.ideia),
      el('h3', { class: 'dialogo__subtitulo' }, 'Como funciona'),
      ...paragrafos(TEXTOS_SOBRE.comoFunciona),
      el('h3', { class: 'dialogo__subtitulo' }, 'Créditos'),
      el('p', { class: 'dialogo__texto' }, 'Gatos de ', gatos, '. Requisições para ', bin, ' e ', json, '.'),
    ],
  };
}

/** Diálogo informativo (só leitura): parágrafos, link opcional e um botão "Fechar". */
export function dialogoInfo(d, { titulo, paragrafos, link, depois = [], aoFechar }) {
  return preencherDialogo(d, {
    classe: 'dialogo--info',
    titulo,
    depois: [
      ...paragrafos.map((p) => el('p', { class: 'dialogo__texto' }, p)),
      link && el('p', { class: 'dialogo__texto' },
        el('a', { class: 'dialogo__link', href: link.href, target: '_blank', rel: 'noopener noreferrer' }, link.texto)),
      ...depois,
    ].filter(Boolean),
    botoes: [{ texto: 'Fechar', aoClicar: aoFechar }],
  });
}

/** Gato hacker: a skin do jogador, de headset, digitando, com um terminal ao lado. */
export function cenaHacker(skin, linhas, classe = '') {
  const gato = desenharSkin(skin, { tamanho: 128, digitando: true });
  gato.classList.add('hacker__gato');
  return el('div', { class: `hacker ${classe}`.trim(), 'aria-hidden': 'true' },
    gato,
    el('div', { class: 'terminal' },
      linhas.map(([texto, extra], i) => el('p', { class: `terminal__linha${extra ? ` ${extra}` : ''}`, style: `--i: ${i}` }, texto)),
      el('p', { class: 'terminal__linha terminal__cursor', style: `--i: ${linhas.length}` }, '>')));
}

export function dialogoConfirmarReinicio(d, { aoSim, aoNao }) {
  return preencherDialogo(d, {
    classe: 'dialogo--confirmar',
    arte: el('p', { class: 'dialogo__icone', 'aria-hidden': 'true' }, '🗑️'),
    titulo: TEXTOS_REINICIO.pergunta,
    botoes: [{ texto: 'Sim', cor: 'rosa', aoClicar: aoSim }, { texto: 'Não', aoClicar: aoNao }],
    foco: 1, // o seguro: não apagar nada
  });
}

export function dialogoHacker(d, skin, { aoAceitar, aoSoReiniciar }) {
  return preencherDialogo(d, {
    classe: 'dialogo--hacker',
    arte: cenaHacker(skin, [['$ sudo miau'], ['senha: ********'], ['acesso negado 😾', 'terminal__erro']]),
    titulo: TEXTOS_REINICIO.hacker,
    depois: [el('p', { class: 'dialogo__dica' }, TEXTOS_REINICIO.dica)],
    botoes: [
      { texto: 'Aceitar desafio', cor: 'ciano', aoClicar: aoAceitar },
      { texto: 'Não, só reiniciar', cor: 'rosa', aoClicar: aoSoReiniciar },
    ],
  });
}

// Espera um instante para a região aria-live já estar na árvore de acessibilidade.
function anunciar(regiao, texto) {
  setTimeout(() => { if (regiao.isConnected) regiao.textContent = texto; }, 80);
}

// Terminal do reinício (o padrão das telas do cronômetro e da vitória).
const LINHAS_TIMER = [['> procurando o progresso…'], ['> alvo: localStorage'], ['> apagar? [s/n]']];
const LINHAS_HACKEADO = [['> localStorage: vazio'], ['ACESSO LIBERADO ✔', 'terminal__ok']];

/** Rótulo do botão de som: diz o que o clique faz. */
export const rotuloSom = (ligado) => (ligado ? 'Desativar som' : 'Ativar som');

/**
 * Timer do desafio: número grande, barra que esvazia e aria-live só nos marcos.
 * Com `aviso` (texto), ele aparece em destaque logo abaixo da dica e entra
 * no primeiro anúncio, junto com o título. Os mini desafios trocam as linhas
 * do terminal (`linhas`), a dica (`dica`, a missão) e põem o campo de resposta
 * e o segredo plantado em `extra`. Com `aoAlternarSom`, mostra o botão de som
 * (`aria-pressed`, começa em `somLigado`); `atualizarSom(ligado)` o sincroniza.
 * Com `aoMinimizar`, mostra o botão "Minimizar" (a tela vira a contagem
 * flutuante, sem encerrar o desafio).
 */
export function dialogoTimer(d, skin, total, {
  aoDesistir, aviso = null, linhas = LINHAS_TIMER, dica = TEXTOS_REINICIO.dica, extra = [],
  aoAlternarSom = null, somLigado = false, aoMinimizar = null,
}) {
  const numero = el('span', { class: 'timer__numero' }, String(total));
  const barra = el('span', { class: 'timer__cheio' });
  const anuncio = el('p', { class: 'so-leitor', 'aria-live': 'assertive', 'aria-atomic': 'true' });
  const timer = el('div', { class: 'timer', 'aria-hidden': 'true' },
    el('span', { class: 'timer__valor' }, numero, el('span', { class: 'timer__unidade' }, 's')),
    el('span', { class: 'timer__barra' }, barra));
  const { botoes: [desistir] } = preencherDialogo(d, {
    classe: 'dialogo--timer',
    arte: cenaHacker(skin, linhas, 'hacker--rapido'),
    titulo: TEXTOS_REINICIO.timer,
    // O aviso de atenção vem logo abaixo da dica; o leitor de tela o ouve
    // junto com o título, no primeiro anúncio.
    depois: [
      timer, el('p', { class: 'dialogo__dica' }, dica),
      aviso && el('p', { class: 'dialogo__atencao' }, aviso),
      ...extra, anuncio,
    ].filter(Boolean),
    botoes: [{ texto: 'Desistir', aoClicar: aoDesistir }],
  });
  // Controles de janela no canto superior direito, só com ícone (como numa
  // janela de navegador): "–" minimiza (a tela sai, o cronômetro e a música
  // continuam) e 🔊/🔇 é o mesmo controle do som do topo. O nome de cada um
  // fica no aria-label; o ícone é aria-hidden.
  const minimizar = aoMinimizar && el('button', {
    type: 'button', class: 'janela__botao janela__botao--minimizar', 'aria-label': 'Minimizar', title: 'Minimizar',
    onclick: aoMinimizar,
  }, el('span', { 'aria-hidden': 'true' }, '–'));
  const som = aoAlternarSom && el('button', { type: 'button', class: 'janela__botao janela__botao--som', onclick: aoAlternarSom });
  if (minimizar || som) {
    const janela = el('div', { class: 'dialogo__janela', role: 'group', 'aria-label': 'Controles do desafio' },
      [minimizar, som].filter(Boolean));
    d.prepend(janela);
    d.classList.add('dialogo--com-janela');
  }
  if (minimizar) {
    // O foco começa (e volta, ao reabrir com showModal) no "Minimizar", não
    // no "Desistir": um Enter repetido na contagem não desiste sem querer.
    desistir.removeAttribute('autofocus');
    minimizar.setAttribute('autofocus', '');
    minimizar.focus();
  }
  function atualizarSom(ligado) {
    if (!som) return;
    som.setAttribute('aria-pressed', String(ligado));
    som.setAttribute('aria-label', rotuloSom(ligado));
    som.title = rotuloSom(ligado);
    som.replaceChildren(el('span', { 'aria-hidden': 'true' }, ligado ? '🔊' : '🔇'));
  }
  atualizarSom(somLigado);
  let anterior = null;
  return {
    atualizarSom,
    atualizar(restante) {
      numero.textContent = String(restante);
      barra.style.width = `${(restante / total) * 100}%`;
      timer.classList.toggle('timer--urgente', restante <= 10);
      const primeiro = anterior == null;
      let texto = anuncioDoTimer(restante, anterior);
      anterior = restante;
      if (texto && primeiro && aviso) texto = `${TEXTOS_REINICIO.timer} ${aviso} ${texto}`;
      // O 0 é anunciado pelo diálogo seguinte ("Preso!"), que troca este conteúdo.
      if (texto && restante > 0) anunciar(anuncio, texto);
    },
  };
}

/** Nome acessível da contagem flutuante: diz o que o clique faz e quanto falta. */
export const rotuloContagem = (restante) => (restante === 1
  ? 'Abrir o desafio, falta 1 segundo'
  : `Abrir o desafio, faltam ${restante} segundos`);

/**
 * A contagem flutuante do desafio minimizado: um botão fixo no canto inferior
 * esquerdo com o gato hacker (aria-hidden) e "23 s", que reabre a tela
 * (`aoAbrir`). O nome acessível acompanha o tempo, mas só é reescrito com o
 * botão SEM foco (e ao ganhar ou perder o foco): trocá-lo a cada segundo com
 * o foco nele faria o leitor de tela repetir o nome sem parar. A região viva,
 * fora do botão, anuncia o marco dos 10 s (o 0 é anunciado pelo "Preso!", que
 * reabre sozinho). Dos 10 s para baixo, destaque de urgência. `remover()` a tira.
 */
export function contagemFlutuante(restante, { aoAbrir }) {
  const numero = el('span', { class: 'contagem__numero' });
  const nomear = () => botao.setAttribute('aria-label', rotuloContagem(restante));
  const botao = el('button', {
    type: 'button', class: 'contagem__botao', onclick: aoAbrir, onfocus: nomear, onblur: nomear,
  }, desenharGatoHacker({ tamanho: 28 }), el('span', { 'aria-hidden': 'true' }, numero, ' s'));
  const anuncio = el('p', { class: 'so-leitor', 'aria-live': 'assertive', 'aria-atomic': 'true' });
  const caixa = el('div', { class: 'contagem' }, botao, anuncio);
  let anterior = restante;
  function atualizar(agora) {
    restante = agora;
    numero.textContent = String(restante);
    if (botao.ownerDocument.activeElement !== botao) nomear();
    caixa.classList.toggle('contagem--urgente', restante <= 10);
    const texto = anuncioDoTimer(restante, anterior);
    anterior = restante;
    if (texto && restante > 0) anunciar(anuncio, texto);
  }
  atualizar(restante);
  return { elemento: caixa, botao, atualizar, remover: () => caixa.remove() };
}

/**
 * Cartão da lição de um desafio hacker: "O que você explorou", "Num projeto
 * real" e, se houver `estudo` (o id de uma seção de estudos.html), o link
 * "Para estudar", que abre em aba nova.
 */
export function cartaoLicao(licao) {
  const parte = (titulo, ...conteudo) => [
    el('h3', { class: 'licao__titulo' }, titulo),
    el('p', { class: 'licao__texto' }, ...conteudo),
  ];
  const estudo = licao.estudo && parte('Para estudar',
    el('a', {
      class: 'dialogo__link', href: `estudos.html#${licao.estudo}`, target: '_blank', rel: 'noopener noreferrer',
    }, 'Ler na página de estudos'));
  return el('section', { class: 'licao', 'aria-label': 'Lição do desafio' },
    ...parte('O que você explorou', licao.explorou),
    ...parte('Num projeto real', licao.projetoReal),
    ...(estudo || []));
}

/** Mensagem curta com um botão "Fechar" (por exemplo "Fica pra próxima!"). */
export function dialogoMensagem(d, { titulo, classe = '', arte = null, aoFechar }) {
  return preencherDialogo(d, { classe, arte, titulo, botoes: [{ texto: 'Fechar', cor: 'ciano', aoClicar: aoFechar }] });
}

/**
 * Vitória: "Hackeado! 😼", o cartão da lição (se houver) e os botões "Voltar à
 * lista" (só com `aoVoltarLista`) e "Fechar".
 */
export function dialogoHackeado(d, skin, { licao = null, aoFechar, aoVoltarLista = null, linhas = LINHAS_HACKEADO }) {
  const arte = cenaHacker(skin, linhas, 'hacker--venceu');
  const botoes = [
    aoVoltarLista && { texto: 'Voltar à lista', aoClicar: aoVoltarLista },
    { texto: 'Fechar', cor: 'ciano', aoClicar: aoFechar },
  ].filter(Boolean);
  const r = preencherDialogo(d, {
    classe: 'dialogo--hackeado',
    arte,
    titulo: TEXTOS_REINICIO.hackeado,
    depois: licao ? [cartaoLicao(licao)] : [],
    botoes,
    foco: botoes.length - 1,
  });
  d.scrollTop = 0; // o foco no último botão rola o diálogo até o fim em telas pequenas
  return r;
}

/** Derrota: a polícia, "Preso!" e a frase; com `aoVoltarLista`, também "Voltar à lista". */
export function dialogoPreso(d, { aoFechar, aoVoltarLista = null }) {
  const cena = el('div', { class: 'policia-cena', 'aria-hidden': 'true' },
    el('div', { class: 'policia' }, desenharPolicia()),
    el('span', { class: 'policia-cena__chao' }));
  const botoes = [
    aoVoltarLista && { texto: 'Voltar à lista', aoClicar: aoVoltarLista },
    { texto: 'Fechar', cor: 'ciano', aoClicar: aoFechar },
  ].filter(Boolean);
  const r = preencherDialogo(d, {
    classe: 'dialogo--preso', arte: cena, titulo: TEXTOS_REINICIO.preso, botoes, foco: botoes.length - 1,
  });
  const frase = el('p', { class: 'dialogo__texto' }, TEXTOS_REINICIO.naoConseguiu);
  // O marco 0 do timer: o conteúdo do timer já saiu, então o aviso fica aqui,
  // com o título e a frase da derrota.
  const anuncio = el('p', { class: 'so-leitor', 'aria-live': 'assertive', 'aria-atomic': 'true' });
  r.titulo.after(frase, anuncio);
  anunciar(anuncio, `${anuncioDoTimer(0)} ${TEXTOS_REINICIO.preso} ${TEXTOS_REINICIO.naoConseguiu}`);
  return r;
}

// Carro da polícia gatinho, virado para a esquerda (entra pela direita).
// Pixel art própria numa grade 48×30, pintada em camadas de retângulos; as
// luzes do giroflex ficam em grupos próprios para o CSS alternar.
const POLICIA = { largura: 48, altura: 30 };

function pixelsDaPolicia() {
  const K = '#0d0221';
  const mapa = new Map();
  const ret = (x0, y0, x1, y1, cor, classe) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) mapa.set(`${x},${y}`, { x, y, cor, classe });
  };
  // giroflex: vermelho e azul, com reflexo
  ret(16, 0, 31, 3, K);
  ret(17, 1, 23, 2, '#ff2a6d', 'luz-vermelha');
  ret(17, 1, 18, 1, '#ffb3c8', 'luz-vermelha');
  ret(24, 1, 30, 2, '#2f7bff', 'luz-azul');
  ret(24, 1, 25, 1, '#bdfaff', 'luz-azul');
  ret(15, 3, 32, 3, '#6b6fb3');
  // cabine e vidros
  ret(11, 4, 37, 16, K);
  ret(12, 5, 15, 15, '#7fe7f0'); // para-brisa
  ret(12, 5, 13, 7, '#d6fbff');
  ret(33, 5, 36, 15, '#7fe7f0'); // vidro de trás
  ret(35, 5, 36, 6, '#d6fbff');
  ret(17, 5, 31, 15, '#3fb8cc'); // janela do gato
  // o gato policial na janela: orelhas, quepe, rosto e patinhas
  const pelo = '#c9cde6';
  const pata = '#eef0ff';
  ret(18, 5, 18, 5, pelo);
  ret(18, 6, 19, 6, pelo);
  ret(18, 7, 20, 9, pelo);
  ret(19, 7, 19, 8, '#ffb3c8');
  ret(30, 5, 30, 5, pelo);
  ret(29, 6, 30, 6, pelo);
  ret(28, 7, 30, 9, pelo);
  ret(29, 7, 29, 8, '#ffb3c8');
  ret(21, 5, 27, 8, '#2340c8'); // quepe
  ret(21, 5, 27, 5, '#3a5cf0');
  ret(21, 8, 27, 8, '#101a5c'); // faixa do quepe
  ret(23, 6, 25, 7, '#ffd319'); // distintivo
  ret(24, 6, 24, 6, '#fff3b0');
  ret(19, 9, 29, 9, '#101a5c'); // aba
  ret(18, 10, 30, 15, pelo);
  ret(21, 11, 22, 12, K); // olhos com brilho
  ret(26, 11, 27, 12, K);
  ret(21, 11, 21, 11, '#ffffff');
  ret(26, 11, 26, 11, '#ffffff');
  ret(19, 13, 20, 13, '#ff8fb1'); // bochechas
  ret(28, 13, 29, 13, '#ff8fb1');
  ret(24, 13, 24, 13, '#ff6b9a'); // nariz
  ret(23, 14, 23, 14, K); // boca em "w"
  ret(24, 14, 24, 14, '#9aa0d8');
  ret(25, 14, 25, 14, K);
  ret(17, 12, 18, 12, '#6b7399'); // bigodes
  ret(30, 12, 31, 12, '#6b7399');
  // carroceria: branca em cima, faixa ciano, escura embaixo
  ret(2, 16, 45, 25, K);
  ret(3, 17, 44, 20, '#f4f1ff');
  ret(3, 17, 10, 17, '#cfc8ee'); // capô
  ret(3, 21, 44, 21, '#05d9e8');
  ret(3, 22, 44, 24, '#2b2d55');
  ret(24, 17, 24, 24, '#9aa0d8'); // linha da porta
  ret(27, 19, 28, 19, '#6b6fb3'); // maçaneta
  ret(15, 17, 15, 19, '#ffd319'); // estrela na porta
  ret(14, 18, 16, 18, '#ffd319');
  ret(3, 18, 4, 19, '#ffd319'); // farol
  ret(43, 18, 44, 19, '#ff2a6d'); // lanterna
  ret(0, 22, 2, 24, '#9aa0d8'); // para-choques
  ret(45, 22, 47, 24, '#9aa0d8');
  for (const x0 of [19, 27]) { // patinhas apoiadas na janela
    ret(x0, 15, x0 + 2, 16, pata);
    ret(x0 + 1, 16, x0 + 1, 16, '#9aa0d8');
  }
  for (const cx of [11, 35]) { // rodas
    ret(cx - 3, 23, cx + 3, 29, K);
    ret(cx - 2, 24, cx + 2, 28, '#3a3d63');
    ret(cx - 1, 25, cx + 1, 27, '#9aa0d8');
    ret(cx, 26, cx, 26, '#ffffff');
  }
  // cantos arredondados
  for (const c of ['11,4', '37,4', '2,16', '45,16', '16,0', '31,0']) mapa.delete(c);
  for (const cx of [11, 35]) for (const [dx, y] of [[-3, 23], [3, 23], [-3, 29], [3, 29]]) mapa.delete(`${cx + dx},${y}`);
  return [...mapa.values()].sort((a, b) => a.y - b.y || a.x - b.x);
}

function desenharPolicia() {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${POLICIA.largura} ${POLICIA.altura}`);
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('class', 'policia__carro');
  svg.setAttribute('focusable', 'false');
  const grupos = new Map();
  const destino = (classe) => {
    if (!classe) return svg;
    if (!grupos.has(classe)) {
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', `policia__${classe}`);
      grupos.set(classe, g);
    }
    return grupos.get(classe);
  };
  // junta pixels vizinhos da mesma linha, cor e classe num só <rect>
  const px = pixelsDaPolicia();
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
    destino(p.classe).append(r);
    i = j;
  }
  svg.append(...grupos.values());
  return svg;
}
