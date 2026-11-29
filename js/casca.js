// Partes da tela comuns a todas as trilhas: as abas das trilhas, a casca da
// tela de fase (barra, cabeça, ajuda e resultado) e a conquista do acerto.
// Cada tipo de fase (pedido, escolha, codigo, flag) monta só a sua área dentro
// do `corpo` da casca; estrelas, ajuda, replay e "Próxima fase" são os mesmos.
import { el, estrelas, novoId } from './dom.js';

const ORDEM_AJUDA = { sem: 0, dicas: 1, passo: 2 };

// ---------- Funções puras (testadas em tests/tela.test.js) ----------

/** Devolve a ajuda mais forte entre as duas (passo > dicas > sem). */
export function maiorAjuda(a, b) {
  return (ORDEM_AJUDA[b] ?? 0) > (ORDEM_AJUDA[a] ?? 0) ? b : a;
}

/** Rótulo acessível do botão 💡: a próxima dica, sem nunca passar do total. */
export function rotuloDica(vistas, total) {
  return vistas >= total ? 'Todas as dicas vistas' : `Mostrar dica ${vistas + 1} de ${total}`;
}

/**
 * Aviso de ajuda da fase. Em fase não concluída, diz quantas estrelas o
 * acerto vale com a ajuda usada. Em fase concluída, avisa que refazer não
 * muda nada (regra de replay).
 */
export function avisoAjuda(ajudaUsada, concluida) {
  if (concluida) return 'Fase já concluída: refazer não muda estrelas nem XP.';
  const valor = { sem: '3 estrelas', dicas: '2 estrelas', passo: '1 estrela' }[ajudaUsada];
  return `Acertando agora, você ganha ${valor}.`;
}

/** Selo da fase: o código HTTP na Rota dos Pedidos, o rótulo curto (`selo`) nas outras trilhas. */
export function seloDaFase(fase) {
  return String(fase.tipo === 'pedido' ? fase.codigo : fase.selo ?? '');
}

/**
 * Índice da aba depois de uma tecla: setas esquerda/direita andam (e dão a
 * volta), Home e End vão às pontas. Outra tecla devolve null (não mexe).
 */
export function indiceDaAba(indice, tecla, total) {
  if (tecla === 'ArrowRight') return (indice + 1) % total;
  if (tecla === 'ArrowLeft') return (indice - 1 + total) % total;
  if (tecla === 'Home') return 0;
  if (tecla === 'End') return total - 1;
  return null;
}

// ---------- Abas das trilhas ----------

/** Id do painel da trilha (o mapa), que todas as abas controlam. */
export const ID_PAINEL_TRILHA = 'painel-trilha';
export const idDaAba = (idTrilha) => `aba-${idTrilha}`;

/**
 * Desenha as abas das trilhas dentro de `el_`: role="tablist", uma aba por
 * trilha, com aria-selected, aria-controls e tabindex móvel (só a aba ativa
 * entra no Tab). Setas esquerda/direita, Home e End trocam de aba na hora
 * (ativação automática). `aoTrocar(id)` só é chamado quando a aba muda.
 *
 * A aba mostra `rotuloAba` ("Trilha 1"). `liberada(id)` diz se a trilha está
 * aberta: a bloqueada mostra 🔒 (aria-hidden), tem o nome acessível
 * "Trilha 2, bloqueada" e continua na lista e focável (sem disabled); o painel
 * dela mostra o aviso do que falta.
 */
export function renderAbas(el_, trilhas, idAtivo, aoTrocar, { liberada = () => true } = {}) {
  let ativo = trilhas.some((t) => t.id === idAtivo) ? idAtivo : trilhas[0]?.id;

  const abas = trilhas.map((t) => {
    const rotulo = t.rotuloAba ?? t.nome;
    const aberta = liberada(t.id);
    return el('button', {
      type: 'button', role: 'tab', class: aberta ? 'aba' : 'aba aba--bloqueada', id: idDaAba(t.id), 'data-trilha': t.id,
      'aria-controls': ID_PAINEL_TRILHA, 'aria-label': aberta ? null : `${rotulo}, bloqueada`,
      onclick: () => ativar(t.id, false),
    }, rotulo, aberta ? null : el('span', { class: 'aba__cadeado', 'aria-hidden': 'true' }, ' 🔒'));
  });

  function marcar() {
    for (const aba of abas) {
      const sim = aba.dataset.trilha === ativo;
      aba.setAttribute('aria-selected', String(sim));
      aba.tabIndex = sim ? 0 : -1;
    }
  }

  function ativar(id, focar) {
    const mudou = id !== ativo;
    ativo = id;
    marcar();
    if (focar) abas.find((a) => a.dataset.trilha === id)?.focus();
    if (mudou) aoTrocar(id);
  }

  const lista = el('div', {
    role: 'tablist', class: 'abas__lista', 'aria-label': 'Trilhas',
    onkeydown: (ev) => {
      const i = trilhas.findIndex((t) => t.id === ativo);
      const novo = indiceDaAba(i, ev.key, trilhas.length);
      if (novo === null) return;
      ev.preventDefault();
      ativar(trilhas[novo].id, true);
    },
  }, abas);
  marcar();
  el_.classList.add('abas');
  el_.replaceChildren(lista);
  return { ativo: () => ativo };
}

// ---------- Casca da tela de fase ----------

/**
 * Desenha a parte comum da tela de fase em `el_`: barra (Voltar e ↻), cabeça
 * (selo, título, objetivo, cenário, "Saiba mais", 💡 e Passo a passo), aviso
 * de ajuda, `corpo` (vazio, para o tipo montar a sua área) e a seção de
 * resultado com a `regiao` aria-live.
 *
 * - `concluido` (truthy): a fase já está concluída e abre com o ↻ visível.
 * - `aoRefazer()`: chamado ao apertar o ↻, antes de a casca zerar a ajuda e o
 *   resultado; o tipo limpa a sua área ali. Devolver `false` cancela (por
 *   exemplo, com uma resposta ainda a caminho).
 * - `aoSaibaMais(fase, botao)`: só leitura, não conta como ajuda.
 *
 * Avisa com os eventos "ajuda" (dica ou passo aberto) e "refazer" (↻).
 * Devolve { corpo, regiao, resultado, ajudaUsada(), marcarConcluida(), ativo() }.
 */
export function renderCasca(el_, fase, { concluido, aoVoltar, aoRefazer, aoSaibaMais } = {}) {
  const idTitulo = novoId('titulo');
  let ajudaUsada = 'sem';
  let dicasVistas = 0;
  // Fase já concluída (aberta assim ou depois do primeiro acerto): refazer não dá estrelas.
  let concluida = Boolean(concluido);

  // Ajuda: o 💡 mostra uma dica por clique e o "Passo a passo" abre os passos.
  // Sem usar nenhum dos dois, o acerto vale 3 estrelas.
  const totalDicas = fase.dicas.length;
  const textoAviso = el('p', { class: 'ajuda__aviso' });
  // aria-live: cada dica nova é lida pelo leitor de tela.
  const listaDicas = el('ul', { class: 'ajuda__lista', 'aria-live': 'polite' });
  const listaPassos = el('ol', { class: 'dica ajuda__passos', hidden: true },
    fase.passoAPasso.map((p) => el('li', {}, p)));
  const caixaAjuda = el('div', { class: 'ajuda__conteudo' }, listaDicas, listaPassos);
  const contadorDica = el('span', { class: 'botao-dica__contador', 'aria-hidden': 'true' });
  const botaoDica = el('button', { type: 'button', class: 'botao botao--pequeno botao-dica', onclick: () => mostrarDica() },
    el('span', { class: 'botao-dica__icone', 'aria-hidden': 'true' }, '💡'), contadorDica);
  const botaoPasso = el('button', { type: 'button', class: 'botao botao--pequeno', 'aria-expanded': 'false',
    onclick: () => alternarPasso() }, 'Passo a passo');

  function atualizarAviso() {
    textoAviso.textContent = avisoAjuda(ajudaUsada, concluida);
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
    listaDicas.append(el('li', { class: 'dica' }, el('strong', {}, `Dica ${dicasVistas + 1}: `), fase.dicas[dicasVistas]));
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

  const regiao = el('div', { class: 'desafio__regiao', 'aria-live': 'polite' });
  const corpo = el('section', {});
  const resultado = el('section', { class: 'desafio__resultado', 'aria-label': 'Resultado' }, regiao);

  // ↻ Refazer: só aparece em fase concluída (ou logo depois do primeiro acerto).
  const botaoRefazer = el('button', { type: 'button', class: 'botao botao--pequeno botao-refazer',
    'aria-label': 'Refazer a fase', title: 'Refazer a fase', hidden: !concluido, onclick: () => refazer() },
  el('span', { 'aria-hidden': 'true' }, '↻'));

  function refazer() {
    if (aoRefazer?.() === false) return; // o tipo pediu para esperar
    regiao.replaceChildren();
    ajudaUsada = 'sem';
    dicasVistas = 0;
    listaDicas.replaceChildren();
    botaoDica.removeAttribute('aria-disabled');
    listaPassos.hidden = true;
    botaoPasso.setAttribute('aria-expanded', 'false');
    atualizarBotaoDica();
    atualizarAviso();
    el_.dispatchEvent(new CustomEvent('refazer', { bubbles: true }));
  }

  const titulo = el('h2', { class: 'desafio__titulo', id: idTitulo, tabindex: '-1' }, fase.titulo);
  const raiz = el('article', { class: 'desafio', 'aria-labelledby': idTitulo },
    el('div', { class: 'desafio__barra' },
      el('button', { type: 'button', class: 'botao desafio__voltar', onclick: () => aoVoltar?.() }, '← Voltar à trilha'),
      botaoRefazer),
    el('header', { class: 'desafio__cabeca' },
      el('span', { class: 'selo' }, seloDaFase(fase)),
      titulo,
      el('p', { class: 'desafio__texto desafio__objetivo' }, fase.objetivo),
      el('p', { class: 'desafio__texto' }, fase.cenario),
      // Só leitura: não mexe na área do tipo nem no estado da ajuda.
      aoSaibaMais && el('button', { type: 'button', class: 'botao desafio__saiba-mais',
        onclick: (ev) => aoSaibaMais(fase, ev.currentTarget) }, 'Saiba mais'),
      // O CSS põe esta coluna no canto superior direito, ao lado do selo.
      el('div', { class: 'desafio__acoes' },
        el('div', { class: 'desafio__ajuda-botoes', role: 'group', 'aria-label': 'Ajuda' }, botaoDica, botaoPasso))),
    el('section', { class: 'ajuda', 'aria-label': 'Dicas e passos' }, textoAviso, caixaAjuda),
    corpo,
    resultado,
  );
  el_.replaceChildren(raiz);
  titulo.focus();

  return {
    /** Onde o tipo monta a sua área (formulário, opções, caixa de código ou campo da flag). */
    corpo,
    /** Região aria-live do resultado: mensagens e a conquista entram aqui. */
    regiao,
    /** A seção do resultado, para o tipo juntar detalhes depois da região. */
    resultado,
    /** A maior ajuda usada até agora ('sem', 'dicas' ou 'passo'). */
    ajudaUsada: () => ajudaUsada,
    /** Depois do acerto a fase está concluída: mostra o ↻ e troca o aviso. */
    marcarConcluida() {
      botaoRefazer.hidden = false;
      concluida = true;
      atualizarAviso();
    },
    /** A fase ainda está na tela? (respostas atrasadas são ignoradas) */
    ativo: () => raiz.isConnected,
  };
}

/** Fase já concluída aberta de novo: as estrelas salvas na região do resultado. */
export function mostrarFaseConcluida(regiao, n) {
  regiao.replaceChildren(el('div', { class: 'resultado resultado--acerto' },
    el('p', { class: 'resultado__titulo' }, `Fase concluída com ${n} de 3 estrelas.`),
    estrelas(n)));
}

// ---------- Conquista ----------

export const AVISO_REPETICAO = 'Fase já concluída: sem XP desta vez.';

/**
 * Mostra as estrelas desta tentativa, o XP ganho e, se for o caso, o aviso do
 * que o acerto desbloqueou (`desbloqueou`: o texto, ou `true` para
 * "Nível desbloqueado!"). Num replay (`repeticao`) não há XP: avisa isso e, se as
 * estrelas salvas (`melhor`) forem outras, lembra quantas ficaram.
 */
export function mostrarConquista(el_, { estrelas: n, melhor = n, xpGanho, desbloqueou, repeticao = false,
  proxima, aoProxima, aoVoltar }) {
  const temBotao = proxima !== undefined && (proxima ? aoProxima : aoVoltar);
  const botao = !temBotao ? null : proxima
    ? el('button', { type: 'button', class: 'botao botao--ciano conquista__proxima', onclick: () => aoProxima(proxima) },
      'Próxima fase ▶')
    : el('button', { type: 'button', class: 'botao conquista__proxima', onclick: () => aoVoltar() }, 'Voltar à trilha');
  el_.append(el('div', { class: 'conquista' },
    el('p', { class: 'so-leitor' }, `${n} de 3 estrelas.`),
    estrelas(n),
    repeticao ? el('p', { class: 'conquista__recorde' }, AVISO_REPETICAO)
      : el('span', { class: 'selo conquista__xp' }, `+${xpGanho} XP`),
    melhor !== n ? el('p', { class: 'conquista__recorde' }, `As estrelas desta fase continuam ${melhor} de 3.`) : null,
    desbloqueou ? el('p', { class: 'conquista__nivel' },
      typeof desbloqueou === 'string' ? desbloqueou : 'Nível desbloqueado!') : null,
    botao,
  ));
}
