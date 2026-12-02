// Ponto de entrada: monta as abas e a trilha ativa, abre as fases e liga o fluxo da requisição.
import { TEORIA } from './desafios.js';
import { TRILHAS, trilhaPorId, acharFase } from './trilhas/index.js';
import { PEDIDOS } from './trilhas/pedidos.js';
import { validarPedido, verificarTentativa } from './verificar.js';
import { enviarRequisicao, ErroApi } from './api.js';
import {
  carregarProgresso, salvarProgresso, registrarAcerto, registrarTeoria, definirPerfil,
  reiniciarProgresso, definirTrilha, trilhaLiberada, trilhaAberta, podeAbrirFase,
} from './progresso.js';
import { criarSons } from './sons.js';
import { painelVolume, proximoSom, criarLimitador } from './volume.js';
import { SKINS, desenharGatoHacker } from './skins.js';
import {
  DESAFIOS_HACKER, IDS_MINI_DESAFIOS, criarDesafioHacker, temMiniDesafioFeito, sortearTrilha,
} from './hacker.js';
import {
  iniciarDesafioHacker, podeAbrirModoHacker, dialogoListaHacker, dialogoApresentacaoHacker,
  dialogoAvisoHacker, dialogoDesafioHacker, TERMINAL_HACKER, estadoTela,
} from './modo-hacker.js';
import {
  renderTrilha, renderTrilhaBloqueada, avisoDesbloqueio, renderDesafio, renderLaboratorio,
  mostrarConquista, proximaFase, laboratorioLiberado,
  renderInicio, renderPerfil, renderAbas, ID_PAINEL_TRILHA, idDaAba,
  TEXTOS_REINICIO, dialogoConfirmarReinicio, dialogoHacker, dialogoTimer, dialogoMensagem,
  dialogoHackeado, dialogoPreso, dialogoInfo, conteudoSaibaMais, conteudoSobre, contagemFlutuante,
} from './tela.js';
import { renderCasca, mostrarFaseConcluida } from './casca.js';
import { montarEscolha } from './fases/escolha.js';
import { montarCodigo } from './fases/codigo.js';

const app = document.getElementById('app');
const elXp = document.getElementById('xp');
const elPerfil = document.getElementById('perfil');
const logo = document.getElementById('logo');
const inicio = document.createElement('div');
// Coluna da trilha: as abas das trilhas em cima e, no painel da aba, o mapa (<nav>).
const colunaTrilha = document.createElement('div');
colunaTrilha.className = 'trilhas';
const abas = document.createElement('div');
const painelTrilha = document.createElement('div');
painelTrilha.id = ID_PAINEL_TRILHA;
painelTrilha.className = 'trilhas__painel';
painelTrilha.setAttribute('role', 'tabpanel');
const trilha = document.createElement('nav');
painelTrilha.append(trilha);
colunaTrilha.append(abas, painelTrilha);
const painel = document.createElement('div');
painel.className = 'painel';
// A tela do desafio avisa com o evento "ajuda" quando o aluno abre uma dica.
painel.addEventListener('ajuda', () => sons.tocar('dica'));
// E com o evento "refazer" quando o aluno aperta o ↻ de uma fase concluída.
painel.addEventListener('refazer', () => sons.tocar('clique'));

let progresso = carregarProgresso();
const sons = criarSons(progresso.som, { volume: progresso.volume });

// Trava de salvamento: enquanto o desafio hacker corre, nada grava no
// localStorage (nem o botão de som), senão o próprio site recriaria a chave
// que o jogador está tentando apagar. Todo salvamento passa por salvar().
let salvamentoPausado = false;
function pausarSalvamento(pausar) {
  salvamentoPausado = Boolean(pausar);
}
function salvar() {
  if (!salvamentoPausado) salvarProgresso(progresso);
}

// Os dois controles de som (o 🔊 do topo e o do canto da contagem) abrem o
// mesmo painel de volume (js/volume.js) e ficam sincronizados: toda mudança
// passa por aplicarSom(), que chama atualizarControlesSom().
const estadoSom = () => ({ ligado: sons.ligado(), volume: sons.volume() });
// Segurar a seta muda o volume a cada passo: o clique de confirmação toca no
// máximo uma vez a cada 150 ms.
const cliqueDoVolume = criarLimitador(150);
function opcoesVolume() {
  return {
    ...estadoSom(),
    aoMudarVolume: (volume) => aplicarSom(proximoSom(estadoSom(), { volume })),
    aoAlternar: () => {
      aplicarSom(proximoSom(estadoSom(), { alternar: true }));
      sons.tocar('clique');
    },
    aoSoltar: () => { if (cliqueDoVolume.pode()) sons.tocar('clique'); }, // um clique no volume novo
  };
}
const botaoSom = document.getElementById('botao-som');
const painelSomTopo = painelVolume({ ...opcoesVolume(), botao: botaoSom });
botaoSom.after(painelSomTopo.elemento);
function atualizarControlesSom() {
  const { ligado, volume } = estadoSom();
  painelSomTopo.atualizar(ligado, volume);
  telaTimer?.atualizarSom(ligado, volume);
}

function atualizarXp() {
  elXp.textContent = `${progresso.xp} XP`;
}

function atualizarPerfil() {
  renderPerfil(elPerfil, progresso);
}

function mostrarInicio({ focar = false } = {}) {
  app.classList.remove('app--desafio');
  renderInicio(inicio, progresso, jogar, { aoEscolherSkin: () => sons.tocar('clique') });
  app.replaceChildren(inicio);
  if (focar) inicio.querySelector('h2')?.focus();
}

function jogar(apelido, skinId) {
  const r = definirPerfil(progresso, apelido, skinId);
  if (!r.ok) return;
  sons.tocar('clique');
  progresso = r.progresso;
  salvar();
  atualizarPerfil();
  mostrarTrilha();
  painel.querySelector('h2')?.focus();
}

// A trilha aberta: a salva no progresso ou, se o id não existir, a primeira.
// Pode ser uma trilha bloqueada, se o aluno escolheu a aba dela: o painel mostra o aviso.
const trilhaAtiva = () => trilhaPorId(progresso.trilha);
const liberada = (id) => trilhaLiberada(progresso, TRILHAS, id);

function mostrarTrilha() {
  app.classList.remove('app--desafio');
  // Ao abrir (carregar, Jogar, reiniciar), uma trilha salva que está bloqueada
  // vira a primeira liberada. Só em memória: o próximo salvamento grava.
  progresso = { ...progresso, trilha: trilhaAberta(progresso, TRILHAS) };
  desenharAbas();
  desenharTrilha();
  mostrarBoasVindas();
  app.replaceChildren(colunaTrilha, painel);
}

function desenharAbas() {
  renderAbas(abas, TRILHAS, trilhaAtiva().id, trocarTrilha, { liberada });
}

// Troca de aba (clique ou setas): salva a trilha e mostra o mapa e as boas-vindas dela.
// As abas não são redesenhadas, então o foco continua na aba escolhida.
function trocarTrilha(id) {
  sons.tocar('clique');
  progresso = definirTrilha(progresso, id);
  salvar();
  app.classList.remove('app--desafio');
  desenharTrilha();
  mostrarBoasVindas();
}

logo.addEventListener('click', (ev) => {
  ev.preventDefault();
  sons.tocar('clique');
  mostrarInicio({ focar: true });
});

function desenharTrilha() {
  const ativa = trilhaAtiva();
  painelTrilha.setAttribute('aria-labelledby', idDaAba(ativa.id));
  if (liberada(ativa.id)) renderTrilha(trilha, ativa, progresso, escolher);
  else renderTrilhaBloqueada(trilha, ativa, TRILHAS);
}

// Painel da direita: o texto de boas-vindas muda conforme a trilha. Na trilha
// bloqueada, fica só o primeiro parágrafo: o aviso do que falta já está no painel da trilha.
function mostrarBoasVindas() {
  const ativa = trilhaAtiva();
  const { titulo } = ativa.boasVindas;
  const paragrafos = liberada(ativa.id) ? ativa.boasVindas.paragrafos : [ativa.boasVindas.paragrafos[0]];
  const secao = document.createElement('section');
  secao.className = 'desafio boas-vindas';
  secao.setAttribute('aria-labelledby', 'boas-vindas-titulo');
  const h2 = document.createElement('h2');
  h2.id = 'boas-vindas-titulo';
  h2.tabIndex = -1;
  h2.textContent = titulo;
  secao.append(h2, ...paragrafos.map((texto) => {
    const p = document.createElement('p');
    p.className = 'desafio__texto';
    p.textContent = texto;
    return p;
  }));
  painel.replaceChildren(secao);
}

function voltar(idDoNo) {
  sons.tocar('clique');
  app.classList.remove('app--desafio');
  mostrarBoasVindas();
  desenharTrilha();
  trilha.querySelector(`[data-id="${idDoNo}"]`)?.focus();
}

function escolher(id) {
  // Fase bloqueada na fila, de trilha bloqueada ou que não existe: não abre
  // (um botão velho na tela ou um "Próxima fase" não passam daqui).
  if (id !== 'laboratorio' && !podeAbrirFase(progresso, id, TRILHAS)) return;
  sons.tocar('clique');
  if (id === 'laboratorio') {
    abrirLaboratorio();
    return;
  }
  const achada = acharFase(id);
  if (!achada) return;
  const { trilha: trilhaDaFase, fase: desafio } = achada;
  if (!['pedido', 'escolha', 'codigo'].includes(desafio.tipo)) return; // a flag chega com a Toca do Hacker
  if (trilhaDaFase.id !== trilhaAtiva().id) {
    // A fase é de outra trilha: a aba acompanha.
    progresso = definirTrilha(progresso, trilhaDaFase.id);
    salvar();
    desenharAbas();
    desenharTrilha();
  }
  app.classList.add('app--desafio');
  if (desafio.tipo !== 'pedido') {
    abrirFaseDaCasca(trilhaDaFase, desafio);
    return;
  }

  let tela;
  // bruto: os valores crus do formulário, guardados para reabrir a fase concluída.
  async function executar(pedido, ajuda, bruto) {
    try {
      tela.mostrarCarregando();
      sons.tocar('carregando');
      const resposta = await enviarRequisicao(pedido);
      if (!tela.ativo()) return; // O aluno já voltou para a trilha: ignora a resposta.
      const verificacao = verificarTentativa(desafio, pedido, resposta);
      tela.mostrarResultado(verificacao, resposta, pedido);
      if (verificacao.resultado !== 'acerto') {
        sons.tocar('erro');
        return;
      }
      concluirFase(trilhaDaFase, desafio, tela, ajuda, bruto);
    } catch (erro) {
      // Qualquer erro (da API ou inesperado, como um desafio mal escrito)
      // vira mensagem amigável com "Tentar de novo", como no laboratório.
      if (!(erro instanceof ErroApi)) console.error(erro);
      if (!tela.ativo()) return;
      sons.tocar('erro');
      tela.mostrarErroApi(erro instanceof ErroApi ? erro : null);
    }
  }

  async function aoEnviar(bruto, ajuda) {
    sons.tocar('clique');
    const validacao = validarPedido(bruto, desafio);
    if (!validacao.ok) {
      sons.tocar('erro');
      tela.mostrarErroCampo(validacao.campo, validacao.erro);
      return;
    }
    await executar(validacao.pedido, ajuda, bruto);
  }

  // Fase já concluída: abre com o resultado salvo (o pedido pode faltar no progresso antigo).
  const feitas = progresso.concluidos[id] ?? 0;
  const concluido = feitas > 0 ? { estrelas: feitas, pedido: progresso.resolvidos[id] } : null;
  tela = renderDesafio(painel, desafio, aoEnviar, () => voltar(id), {
    concluido, aoSaibaMais: (d, botao) => abrirInfo(conteudoSaibaMais(d), botao),
  });
}

// Os tipos que montam a sua área dentro da casca comum (js/casca.js).
const MONTAR = { escolha: montarEscolha, codigo: montarCodigo };

/**
 * Abre uma fase de `escolha` ou `codigo`: a casca (cabeça, ajuda, ↻, resultado)
 * e, no corpo dela, a área do tipo. Errar não custa estrela (só a ajuda custa);
 * o acerto segue o mesmo caminho do pedido (concluirFase).
 */
function abrirFaseDaCasca(trilhaDaFase, fase) {
  const feitas = progresso.concluidos[fase.id] ?? 0;
  let area = null;
  const tela = renderCasca(painel, fase, {
    concluido: feitas > 0,
    aoVoltar: () => voltar(fase.id),
    aoRefazer: () => area?.limpar(),
    aoSaibaMais: (f, botao) => abrirInfo(conteudoSaibaMais(f), botao),
  });
  // Fase concluída: a área abre com o código ou a opção que resolveu.
  area = MONTAR[fase.tipo](tela.corpo, fase, {
    concluido: feitas > 0 ? progresso.resolvidos[fase.id] ?? null : null,
    aoConferir(resultado, resolvido) {
      sons.tocar('clique');
      tela.regiao.replaceChildren();
      if (!resultado.acerto) {
        sons.tocar('erro');
        return;
      }
      concluirFase(trilhaDaFase, fase, tela, tela.ajudaUsada(), resolvido);
    },
  });
  if (feitas > 0) mostrarFaseConcluida(tela.regiao, feitas);
}

/**
 * Caminho comum do acerto, igual em todo tipo de fase: registra estrelas e XP
 * (replay não ganha nada), guarda o resolvido no formato do tipo, toca os sons,
 * mostra a conquista com "Próxima fase" (na mesma trilha) e atualiza o mapa.
 * `tela` é o retorno da casca: { regiao, marcarConcluida }.
 */
function concluirFase(trilhaDaFase, fase, tela, ajuda, resolvido) {
  const antes = progresso;
  const r = registrarAcerto(progresso, fase.id, ajuda, resolvido);
  progresso = r.progresso;
  salvar();
  // "Nível desbloqueado!" quando o acerto abre a 1ª fase de um nível novo, ou
  // "Trilha 2 desbloqueada: Oficina de Tags!" quando termina a trilha exigida.
  const desbloqueou = avisoDesbloqueio(antes, progresso, trilhaDaFase, TRILHAS);
  if (TRILHAS.some((t) => trilhaLiberada(antes, TRILHAS, t.id) !== liberada(t.id))) desenharAbas();
  sons.tocar('acerto');
  if (desbloqueou) sons.tocar('desbloqueio');
  mostrarConquista(tela.regiao, {
    estrelas: r.estrelas, melhor: r.melhor, xpGanho: r.xpGanho, desbloqueou, repeticao: r.repeticao,
    proxima: proximaFase(trilhaDaFase.fases, progresso, fase.id), aoProxima: (proximo) => escolher(proximo),
    aoVoltar: () => voltar(fase.id),
  });
  tela.marcarConcluida();
  atualizarXp();
  desenharTrilha();
}

function abrirLaboratorio() {
  // O laboratório é da Rota dos Pedidos.
  if (!laboratorioLiberado(progresso, PEDIDOS.fases)) return;
  app.classList.add('app--desafio');

  let lab;
  async function ver(id) {
    const teoria = TEORIA.find((t) => t.id === id);
    if (!teoria) return;
    sons.tocar('clique');
    const tentarDeNovo = () => ver(id);
    try {
      lab.mostrarCarregando(id);
      sons.tocar('carregando');
      const resposta = await enviarRequisicao({ metodo: 'GET', url: teoria.url, cabecalhos: {}, corpo: '' });
      if (!lab.ativo()) return; // O aluno já saiu do laboratório: ignora a resposta.
      const r = registrarTeoria(progresso, id);
      progresso = r.progresso;
      lab.mostrarResposta(id, resposta, r.xpGanho);
      sons.tocar('acerto');
      if (r.xpGanho > 0) {
        salvar();
        atualizarXp();
        desenharTrilha();
      }
    } catch (erro) {
      // Qualquer erro (da API ou inesperado) vira mensagem amigável com "Tentar de novo".
      if (!(erro instanceof ErroApi)) console.error(erro);
      if (!lab.ativo()) return;
      sons.tocar('erro');
      lab.mostrarErroApi(id, erro instanceof ErroApi ? erro : null, tentarDeNovo);
    }
  }

  lab = renderLaboratorio(painel, TEORIA, progresso, ver, () => voltar('laboratorio'));
}

// ---------- "Saiba mais" (só leitura) ----------
// Diálogo próprio: não mexe no desafio hacker nem na trava de salvamento.

const dialogoInfoEl = document.getElementById('dialogo-info');
let origemInfo = null;

function abrirInfo(conteudo, origem) {
  if (document.getElementById('dialogo').open || dialogoInfoEl.open) return;
  sons.tocar('clique');
  origemInfo = origem;
  dialogoInfo(dialogoInfoEl, { ...conteudo, aoFechar: () => dialogoInfoEl.close() });
  dialogoInfoEl.showModal();
  dialogoInfoEl.scrollTop = 0; // o foco no "Fechar" (último item) rola o diálogo até o fim em telas pequenas
}

dialogoInfoEl.addEventListener('cancel', (ev) => {
  ev.preventDefault();
  dialogoInfoEl.close();
});
dialogoInfoEl.addEventListener('close', () => {
  dialogoInfoEl.replaceChildren();
  const origem = origemInfo;
  origemInfo = null;
  if (origem?.isConnected) origem.focus();
});

const botaoSobre = document.getElementById('botao-sobre');
botaoSobre.addEventListener('click', () => abrirInfo(conteudoSobre(), botaoSobre));

// ---------- Reiniciar progresso, desafio hacker (ADR 0006) e Mini desafios ----------

const botaoReiniciar = document.getElementById('botao-reiniciar');
const botaoModoHacker = document.getElementById('botao-modo-hacker');
botaoModoHacker.prepend(desenharGatoHacker({ tamanho: 20 }));
const dialogo = document.getElementById('dialogo');
let desafio = null; // o cronômetro do reinício
let sessao = null; // o mini desafio do Modo hacker que está correndo
let origemDialogo = null; // quem abriu o #dialogo (🗑️ ou Mini desafios): recebe o foco no fim
const REINICIO = DESAFIOS_HACKER.find((d) => d.id === 'reinicio');
let musica = null; // o laço tocando agora (sons.tocarLaco)
let trilhaAtual = null; // a trilha sorteada do cronômetro que corre (null sem cronômetro)
let ultimaTrilha = null; // a última sorteada na sessão: o próximo sorteio não a repete
let restanteTimer = Infinity; // segundos que faltam no cronômetro que corre
let telaTimer = null; // a tela da contagem, para o botão de som acompanhar o do topo
// Minimizar (estadoTela em js/modo-hacker.js): 'aberta', 'minimizada' ou 'fim';
// null sem cronômetro. A contagem flutuante só existe com a tela minimizada.
let estado = null;
let contagem = null;
// Fechar o <dialog> para minimizar NÃO encerra o desafio: minimizar() liga
// esta flag antes do dialogo.close(), e o handler de "close" a lê, desliga
// e sai sem chamar encerrarDesafio (o cronômetro, a música, a trava de
// salvamento e a sessão continuam). Qualquer outro fechamento encerra.
let minimizando = false;
const movimentoReduzido = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

// Corta só o som do laço; o cronômetro (e a trilha sorteada) seguem.
function silenciarTrilha() {
  musica?.parar();
  musica = null;
}

// Fim do cronômetro: corta o laço e esquece a trilha e a tela. Pode ser chamada mais de uma vez.
function pararTrilha() {
  silenciarTrilha();
  telaTimer?.painelSom?.destruir(); // sem painel aberto nem ouvintes (documento e media query) depois da contagem
  trilhaAtual = null;
  telaTimer = null;
  restanteTimer = Infinity;
}

// Começo de todo cronômetro (reinício e mini desafios): sorteia a trilha,
// sem repetir a última, e toca. Nunca duas trilhas juntas.
function comecarTrilha(tela) {
  pararTrilha();
  estado = 'aberta';
  trilhaAtual = sortearTrilha(ultimaTrilha);
  ultimaTrilha = trilhaAtual;
  telaTimer = tela;
  musica = sons.tocarLaco(trilhaAtual);
}

// A cada tique: a contagem flutuante acompanha e, nos últimos 10 s, o
// andamento acelera (sem isso com movimento reduzido).
function tiqueDaTrilha(restante) {
  const antes = restanteTimer;
  restanteTimer = restante;
  contagem?.atualizar(restante);
  if (restante <= 10 && antes > 10 && !movimentoReduzido()) musica?.acelerar();
}

/**
 * O único caminho para mudar o som (o painel do topo e o da contagem): aplica
 * o volume (ao vivo, também na trilha que toca), grava no progresso (pela
 * trava de salvamento), atualiza os dois controles e, com um cronômetro
 * correndo, silenciar corta a música na hora e reativar retoma a MESMA
 * trilha, uma vez só (acelerada se já estiver nos 10 s finais). Só mudar o
 * volume não reinicia nada.
 */
function aplicarSom({ ligado, volume }) {
  const mudouLigado = ligado !== sons.ligado();
  sons.definirVolume(volume);
  if (mudouLigado) sons.alternar();
  progresso = { ...progresso, som: sons.ligado(), volume: sons.volume() };
  salvar();
  atualizarControlesSom();
  if (!mudouLigado) return;
  silenciarTrilha(); // silenciar: para tudo; reativar: nunca dois laços juntos
  if (ligado && trilhaAtual) {
    musica = sons.tocarLaco(trilhaAtual);
    if (restanteTimer <= 10 && !movimentoReduzido()) musica.acelerar();
  }
}
atualizarControlesSom();

// Para o desafio antes de fechar: o evento "close" chega depois, e um tique
// pendente ainda poderia tocar a sirene ou dar a vitória.
const fecharDialogo = () => {
  encerrarDesafio();
  if (dialogo.open) dialogo.close();
};
const semProgresso = (p) => p.xp <= 0 && !Object.values(p.concluidos).some((n) => n > 0);
const skinDoJogador = () => SKINS.find((s) => s.id === progresso.skin) ?? SKINS[0];

// Para o desafio (se ainda corre), solta a trava e grava o progresso em
// memória: desistir ou perder deixa tudo como estava, mesmo que a chave
// tenha sido mexida no meio. Pode ser chamada mais de uma vez.
function encerrarDesafio() {
  pararTrilha();
  removerContagem();
  estado = null;
  if (desafio?.ativo()) desafio.cancelar();
  desafio = null;
  // Mini desafio: para o tempo e, nos de storage, grava de novo o progresso
  // da memória (desfaz a trapaça) e solta a trava.
  sessao?.encerrar();
  sessao = null;
  if (salvamentoPausado) {
    pausarSalvamento(false);
    salvar();
  }
}

// Esc vale como "Não", "Desistir" ou "Fechar": em todo passo, fecha sem mudar nada.
// Com o painel de volume da contagem aberto, o Esc fecha só o painel (o painel
// já segura o próprio Esc; esta é a garantia para o desafio não acabar).
dialogo.addEventListener('cancel', (ev) => {
  ev.preventDefault();
  const painelSom = telaTimer?.painelSom;
  if (painelSom?.aberto()) {
    painelSom.fechar({ devolverFoco: true });
    return;
  }
  fecharDialogo();
});
// Fechar por qualquer caminho para o timer: sem sirene nem callbacks depois.
// O foco volta a quem abriu o fluxo (🗑️ ou Mini desafios).
dialogo.addEventListener('close', () => {
  if (minimizando) {
    minimizando = false; // foi o minimizar: o desafio segue, o conteúdo fica
    return;
  }
  encerrarDesafio();
  dialogo.replaceChildren();
  const origem = origemDialogo ?? botaoReiniciar;
  origemDialogo = null;
  if (origem.isConnected) origem.focus();
});

// Minimizar: o diálogo sai da tela e a contagem flutuante (canto inferior
// esquerdo) entra. Nada para: o cronômetro, a música, a trava e a sessão.
function minimizar() {
  if (!dialogo.open || estado !== 'aberta') return;
  sons.tocar('clique');
  telaTimer?.painelSom?.fechar(); // o painel de volume não fica aberto escondido
  estado = estadoTela(estado, 'minimizar');
  contagem = contagemFlutuante(Number.isFinite(restanteTimer) ? restanteTimer : 0, { aoAbrir: restaurar });
  document.body.append(contagem.elemento);
  document.body.classList.add('com-contagem');
  minimizando = true;
  dialogo.close();
  contagem.botao.focus();
}

// Reabre a MESMA tela (o campo de resposta guarda o texto, o número está em
// dia porque os tiques continuaram). O autofocus põe o foco nela.
function restaurar() {
  if (estado !== 'minimizada' || dialogoInfoEl.open) return;
  sons.tocar('clique');
  estado = estadoTela(estado, 'restaurar');
  removerContagem();
  dialogo.showModal();
}

function removerContagem() {
  contagem?.remover();
  contagem = null;
  document.body.classList.remove('com-contagem');
}

// Vencer ou perder: a tela do resultado já está no #dialogo. Minimizado, ele
// reabre sozinho, e a contagem some (e o "Saiba mais", se aberto, fecha).
function mostrarFim(evento) {
  estado = estadoTela(estado, evento);
  removerContagem();
  if (dialogoInfoEl.open) dialogoInfoEl.close();
  if (!dialogo.open) dialogo.showModal();
}

botaoReiniciar.addEventListener('click', () => {
  if (dialogo.open || contagem) return;
  sons.tocar('clique');
  origemDialogo = botaoReiniciar;
  mostrarReinicio();
  dialogo.showModal();
});

// O fluxo do reinício, igual pelo 🗑️ ou pelo "Apagar o progresso" da lista.
function mostrarReinicio() {
  if (semProgresso(progresso)) {
    dialogoMensagem(dialogo, { titulo: TEXTOS_REINICIO.vazio, aoFechar: fecharDialogo });
  } else {
    dialogoConfirmarReinicio(dialogo, { aoSim: passoHacker, aoNao: fecharDialogo });
  }
}

// ---------- Mini desafios ("Modo hacker"): os 6 de js/modo-hacker.js ----------

// Um diálogo só: com o #dialogo (reinício ou outro desafio) ou o "Saiba mais"
// aberto, o clique é ignorado.
botaoModoHacker.addEventListener('click', () => {
  if (!podeAbrirModoHacker({ dialogoAberto: dialogo.open, infoAberto: dialogoInfoEl.open, minimizado: contagem !== null })) return;
  sons.tocar('clique');
  origemDialogo = botaoModoHacker;
  mostrarListaHacker();
  dialogo.showModal();
});

function mostrarListaHacker() {
  encerrarDesafio(); // nada corre na lista
  dialogoListaHacker(dialogo, {
    desafios: DESAFIOS_HACKER,
    hackeados: progresso.hackeados,
    aoEscolher: apresentarMiniDesafio,
    aoApagar: () => {
      sons.tocar('clique');
      mostrarReinicio();
    },
    aoFechar: fecharDialogo,
  });
}

// Recarregar (F5) ou fechar a página no meio de um mini desafio também desfaz
// a trapaça: o setItem é síncrono e roda no pagehide. Só com sessão: no
// reinício, apagar pelo DevTools é o objetivo e nada é regravado.
globalThis.addEventListener('pagehide', () => {
  if (sessao) encerrarDesafio();
});

// Voltar pelo bfcache traz a página como estava, com um diálogo (ou a
// contagem minimizada) sem cronômetro: fecha. O pagehide, acima, já encerrou
// o mini desafio, minimizado ou não; aqui sobra o reinício minimizado.
// Minimizado, o <dialog> já estava fechado e não há evento "close" (que
// limparia o conteúdo e devolveria o foco): limpa aqui, sem mexer no foco.
globalThis.addEventListener('pageshow', (e) => {
  if (!e.persisted) return;
  if (dialogo.open || contagem) fecharDialogo();
  if (!dialogo.open) {
    dialogo.replaceChildren();
    origemDialogo = null;
  }
});

function voltarLista() {
  sons.tocar('clique');
  mostrarListaHacker();
}

function apresentarMiniDesafio(id) {
  const mini = DESAFIOS_HACKER.find((d) => d.id === id && IDS_MINI_DESAFIOS.includes(d.id));
  if (!mini) return;
  sons.tocar('clique');
  dialogoApresentacaoHacker(dialogo, skinDoJogador(), mini, { aoAceitar: () => comecarMiniDesafio(mini), aoVoltar: voltarLista });
}

// O navegador pode lançar só de acessar o localStorage (storage bloqueado).
function storageDoNavegador() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function comecarMiniDesafio(mini) {
  sons.tocar('clique');
  encerrarDesafio(); // nunca dois desafios juntos
  const skin = skinDoJogador();
  let tela = null;
  const s = iniciarDesafioHacker({
    desafio: mini,
    progresso,
    // O progresso de agora (som, fases jogadas minimizado): é ele que o fim grava.
    obterProgresso: () => progresso,
    storage: storageDoNavegador(),
    pausarSalvamento,
    aoTique: (restante) => {
      tela?.atualizar(restante);
      tiqueDaTrilha(restante);
    },
    aoVencer: (novo) => miniVenceu(mini, skin, novo),
    aoPerder: miniPerdeu,
  });
  if (s.erro) {
    sons.tocar('erro');
    dialogoAvisoHacker(dialogo, s.erro, { aoVoltarLista: voltarLista, aoFechar: fecharDialogo });
    return;
  }
  sessao = s;
  tela = dialogoDesafioHacker(dialogo, skin, mini, {
    aoDesistir: fecharDialogo,
    aoConferir: (texto) => {
      const acertou = sessao?.conferir(texto) ?? false;
      if (!acertou) sons.tocar('erro');
      return acertou;
    },
    somVolume: opcoesVolume(),
    aoMinimizar: minimizar,
  });
  comecarTrilha(tela);
  s.iniciar();
}

// A restauração e a marca ✔ já foram gravadas pelo fluxo; `novo` é o progresso
// ATUAL da memória com o ✔ (nada do que mudou no meio se perde).
function miniVenceu(mini, skin, novo) {
  pararTrilha();
  sessao = null;
  if (novo) progresso = novo;
  sons.tocar('desbloqueio');
  dialogoHackeado(dialogo, skin, {
    licao: mini.licao, linhas: TERMINAL_HACKER[mini.id].fim, aoFechar: fecharDialogo, aoVoltarLista: voltarLista,
  });
  mostrarFim('vencer');
}

function miniPerdeu() {
  pararTrilha(); // a sirene toma o lugar da trilha
  sons.tocar('sirene');
  sessao = null; // o fluxo já restaurou o progresso
  dialogoPreso(dialogo, { aoFechar: fecharDialogo, aoVoltarLista: voltarLista });
  mostrarFim('perder');
}

function passoHacker() {
  sons.tocar('clique');
  dialogoHacker(dialogo, skinDoJogador(), { aoAceitar: passoTimer, aoSoReiniciar: soReiniciar });
}

function soReiniciar() {
  progresso = reiniciarProgresso(progresso);
  salvar();
  atualizarXp();
  if (!inicio.isConnected) mostrarTrilha(); // a trilha e a fase aberta mudaram
  sons.tocar('erro');
  dialogoMensagem(dialogo, { titulo: TEXTOS_REINICIO.soReiniciar, aoFechar: fecharDialogo });
}

function passoTimer() {
  sons.tocar('clique');
  const skin = skinDoJogador();
  pausarSalvamento(true);
  // Quem já fez mini desafios é avisado: vencer aqui apaga também os ✔.
  const aviso = temMiniDesafioFeito(progresso.hackeados) ? TEXTOS_REINICIO.atencao : null;
  const tela = dialogoTimer(dialogo, skin, REINICIO.tempo, {
    aoDesistir: fecharDialogo, aviso, somVolume: opcoesVolume(), aoMinimizar: minimizar,
  });
  comecarTrilha(tela);
  desafio = criarDesafioHacker({
    aoTique: (restante) => {
      tela.atualizar(restante);
      tiqueDaTrilha(restante);
    },
    aoVencer: () => venceu(skin),
    aoPerder: perdeu,
  });
  desafio.iniciar();
}

function venceu(skin) {
  pararTrilha();
  sons.tocar('desbloqueio');
  // O DevTools apagou tudo: recarrega do storage (vazio) e volta ao começo.
  desafio = null;
  pausarSalvamento(false);
  progresso = carregarProgresso();
  sons.definirVolume(progresso.volume);
  if (sons.ligado() !== progresso.som) sons.alternar();
  atualizarControlesSom();
  atualizarXp();
  atualizarPerfil();
  mostrarInicio();
  // Sem ✔ nem restauração: o reinício apaga tudo, inclusive `hackeados`.
  dialogoHackeado(dialogo, skin, { licao: REINICIO.licao, aoFechar: fecharDialogo });
  mostrarFim('vencer');
}

function perdeu() {
  pararTrilha(); // a sirene toma o lugar da trilha
  sons.tocar('sirene');
  encerrarDesafio(); // progresso intacto: grava o que estava em memória
  dialogoPreso(dialogo, { aoFechar: fecharDialogo });
  mostrarFim('perder');
}

atualizarXp();
atualizarPerfil();
// Sem apelido (primeira visita ou progresso antigo), começa pela página inicial.
if (progresso.apelido && progresso.skin) mostrarTrilha();
else mostrarInicio();

// Vindo do "Sobre o projeto" da página de estudos (./#sobre): abre o diálogo
// direto e tira o #sobre do endereço, para recarregar não abrir de novo.
if (location.hash === '#sobre') {
  history.replaceState(null, '', location.pathname + location.search);
  abrirInfo(conteudoSobre(), botaoSobre);
}
