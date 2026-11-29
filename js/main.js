// Ponto de entrada: monta a trilha, abre os desafios e liga o fluxo da requisição.
import { DESAFIOS, TEORIA } from './desafios.js';
import { validarPedido, verificarTentativa } from './verificar.js';
import { enviarRequisicao, ErroApi } from './api.js';
import {
  carregarProgresso, salvarProgresso, registrarAcerto, registrarTeoria, nivelLiberado, definirPerfil,
  reiniciarProgresso,
} from './progresso.js';
import { criarSons } from './sons.js';
import { SKINS } from './skins.js';
import { TEMPO_HACKER, criarDesafioHacker } from './hacker.js';
import {
  renderTrilha, renderDesafio, renderLaboratorio, mostrarConquista, proximaFase, laboratorioLiberado,
  renderInicio, renderPerfil,
  TEXTOS_REINICIO, dialogoConfirmarReinicio, dialogoHacker, dialogoTimer, dialogoMensagem,
  dialogoHackeado, dialogoPreso, dialogoInfo, conteudoSaibaMais, conteudoSobre,
} from './tela.js';

const app = document.getElementById('app');
const elXp = document.getElementById('xp');
const elPerfil = document.getElementById('perfil');
const logo = document.getElementById('logo');
const inicio = document.createElement('div');
const trilha = document.createElement('nav');
const painel = document.createElement('div');
painel.className = 'painel';
// A tela do desafio avisa com o evento "ajuda" quando o aluno abre uma dica.
painel.addEventListener('ajuda', () => sons.tocar('dica'));
// E com o evento "refazer" quando o aluno aperta o ↻ de uma fase concluída.
painel.addEventListener('refazer', () => sons.tocar('clique'));

let progresso = carregarProgresso();
const sons = criarSons(progresso.som);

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

const botaoSom = document.getElementById('botao-som');
function atualizarBotaoSom() {
  const on = sons.ligado();
  botaoSom.textContent = on ? '🔊' : '🔇';
  botaoSom.setAttribute('aria-pressed', String(on));
  botaoSom.setAttribute('aria-label', on ? 'Desativar som' : 'Ativar som');
}
atualizarBotaoSom();
botaoSom.addEventListener('click', () => {
  progresso = { ...progresso, som: sons.alternar() };
  salvar();
  atualizarBotaoSom();
  sons.tocar('clique');
});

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

function mostrarTrilha() {
  app.classList.remove('app--desafio');
  desenharTrilha();
  mostrarBoasVindas();
  app.replaceChildren(trilha, painel);
}

logo.addEventListener('click', (ev) => {
  ev.preventDefault();
  sons.tocar('clique');
  mostrarInicio({ focar: true });
});

function desenharTrilha() {
  renderTrilha(trilha, DESAFIOS, progresso, escolher);
}

function niveisLiberados() {
  // Conta os níveis liberados (o 2 e o 3; o laboratório libera junto com o 3).
  const niveis = [...new Set(DESAFIOS.map((d) => d.nivel))].filter((n) => n > 1);
  return niveis.filter((n) => nivelLiberado(progresso, n)).length;
}

function mostrarBoasVindas() {
  const secao = document.createElement('section');
  secao.className = 'desafio boas-vindas';
  secao.setAttribute('aria-labelledby', 'boas-vindas-titulo');
  const h2 = document.createElement('h2');
  h2.id = 'boas-vindas-titulo';
  h2.tabIndex = -1;
  h2.textContent = 'Faça o servidor responder!';
  const p1 = document.createElement('p');
  p1.className = 'desafio__texto';
  p1.textContent = 'Cada fase da trilha é um código de status HTTP. Monte uma requisição de verdade e faça o servidor responder o código pedido.';
  const p2 = document.createElement('p');
  p2.className = 'desafio__texto';
  p2.textContent = 'Acertar sem ajuda vale 3 estrelas. Se precisar, abra as dicas 💡 (2 estrelas) ou o passo a passo (1 estrela). Escolha uma fase para começar.';
  secao.append(h2, p1, p2);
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
  sons.tocar('clique');
  if (id === 'laboratorio') {
    abrirLaboratorio();
    return;
  }
  const desafio = DESAFIOS.find((d) => d.id === id);
  if (!desafio) return;
  app.classList.add('app--desafio');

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
      const antes = niveisLiberados();
      const r = registrarAcerto(progresso, desafio.id, ajuda, bruto);
      progresso = r.progresso;
      salvar();
      const desbloqueou = niveisLiberados() > antes;
      sons.tocar('acerto');
      if (desbloqueou) sons.tocar('desbloqueio');
      mostrarConquista(tela.regiao, {
        estrelas: r.estrelas, melhor: r.melhor, xpGanho: r.xpGanho, desbloqueou, repeticao: r.repeticao,
        proxima: proximaFase(DESAFIOS, progresso, desafio.id), aoProxima: (proximo) => escolher(proximo),
        aoVoltar: () => voltar(id),
      });
      tela.marcarConcluida();
      atualizarXp();
      desenharTrilha();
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

function abrirLaboratorio() {
  if (!laboratorioLiberado(progresso, DESAFIOS)) return;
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

// ---------- Reiniciar progresso e desafio hacker (ADR 0006) ----------

const botaoReiniciar = document.getElementById('botao-reiniciar');
const dialogo = document.getElementById('dialogo');
let desafio = null;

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
  if (desafio?.ativo()) desafio.cancelar();
  desafio = null;
  if (salvamentoPausado) {
    pausarSalvamento(false);
    salvar();
  }
}

// Esc vale como "Não", "Desistir" ou "Fechar": em todo passo, fecha sem mudar nada.
dialogo.addEventListener('cancel', (ev) => {
  ev.preventDefault();
  fecharDialogo();
});
// Fechar por qualquer caminho para o timer: sem sirene nem callbacks depois.
dialogo.addEventListener('close', () => {
  encerrarDesafio();
  dialogo.replaceChildren();
  botaoReiniciar.focus();
});

botaoReiniciar.addEventListener('click', () => {
  if (dialogo.open) return;
  sons.tocar('clique');
  if (semProgresso(progresso)) {
    dialogoMensagem(dialogo, { titulo: TEXTOS_REINICIO.vazio, aoFechar: fecharDialogo });
  } else {
    dialogoConfirmarReinicio(dialogo, { aoSim: passoHacker, aoNao: fecharDialogo });
  }
  dialogo.showModal();
});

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
  const tela = dialogoTimer(dialogo, skin, TEMPO_HACKER, { aoDesistir: fecharDialogo });
  desafio = criarDesafioHacker({
    aoTique: tela.atualizar,
    aoVencer: () => venceu(skin),
    aoPerder: perdeu,
  });
  desafio.iniciar();
}

function venceu(skin) {
  sons.tocar('desbloqueio');
  // O DevTools apagou tudo: recarrega do storage (vazio) e volta ao começo.
  desafio = null;
  pausarSalvamento(false);
  progresso = carregarProgresso();
  if (sons.ligado() !== progresso.som) sons.alternar();
  atualizarBotaoSom();
  atualizarXp();
  atualizarPerfil();
  mostrarInicio();
  dialogoHackeado(dialogo, skin, { aoFechar: fecharDialogo });
}

function perdeu() {
  sons.tocar('sirene');
  encerrarDesafio(); // progresso intacto: grava o que estava em memória
  dialogoPreso(dialogo, { aoFechar: fecharDialogo });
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
