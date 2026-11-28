// Ponto de entrada: monta a trilha, abre os desafios e liga o fluxo da requisição.
import { DESAFIOS } from './desafios.js';
import { validarPedido, verificarTentativa } from './verificar.js';
import { enviarRequisicao, ErroApi } from './api.js';
import { carregarProgresso, salvarProgresso, registrarAcerto, nivelLiberado } from './progresso.js';
import { renderTrilha, renderDesafio, mostrarConquista } from './tela.js';

// Provisório: a Task 7 troca este objeto pelos sons 8-bit de verdade.
const sons = { tocar() {} };

const app = document.getElementById('app');
const elXp = document.getElementById('xp');
const trilha = document.createElement('nav');
const painel = document.createElement('div');
painel.className = 'painel';
// A tela do desafio avisa com o evento "ajuda" quando o aluno abre uma dica.
painel.addEventListener('ajuda', () => sons.tocar('dica'));

let progresso = carregarProgresso();

function atualizarXp() {
  elXp.textContent = `${progresso.xp} XP`;
}

function desenharTrilha() {
  renderTrilha(trilha, DESAFIOS, progresso, escolher);
}

function niveisLiberados() {
  return [2, 3].filter((n) => nivelLiberado(progresso, n)).length;
}

function mostrarBoasVindas() {
  const secao = document.createElement('section');
  secao.className = 'desafio boas-vindas';
  secao.setAttribute('aria-labelledby', 'boas-vindas-titulo');
  const h2 = document.createElement('h2');
  h2.id = 'boas-vindas-titulo';
  h2.textContent = 'Provoque o servidor!';
  const p1 = document.createElement('p');
  p1.className = 'desafio__texto';
  p1.textContent = 'Cada fase da trilha é um código de status HTTP. Monte uma requisição de verdade e faça o servidor responder o código pedido.';
  const p2 = document.createElement('p');
  p2.className = 'desafio__texto';
  p2.textContent = 'Sem ajuda vale 3 estrelas, com dicas 2 e com o passo a passo 1. Escolha uma fase para começar.';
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
  if (id === 'laboratorio') return; // A Task 6 monta o laboratório.
  const desafio = DESAFIOS.find((d) => d.id === id);
  if (!desafio) return;
  app.classList.add('app--desafio');

  let tela;
  async function executar(pedido, ajuda) {
    tela.mostrarCarregando();
    sons.tocar('carregando');
    let resposta;
    try {
      resposta = await enviarRequisicao(pedido);
    } catch (erro) {
      if (!(erro instanceof ErroApi)) throw erro;
      sons.tocar('erro');
      tela.mostrarErroApi(erro, () => executar(pedido, ajuda));
      return;
    }
    const verificacao = verificarTentativa(desafio, pedido, resposta);
    tela.mostrarResultado(verificacao, resposta, pedido);
    if (verificacao.resultado !== 'acerto') {
      sons.tocar('erro');
      return;
    }
    const antes = niveisLiberados();
    const r = registrarAcerto(progresso, desafio.id, ajuda);
    progresso = r.progresso;
    salvarProgresso(progresso);
    const desbloqueou = niveisLiberados() > antes;
    sons.tocar('acerto');
    if (desbloqueou) sons.tocar('desbloqueio');
    mostrarConquista(tela.regiao, { estrelas: r.estrelas, xpGanho: r.xpGanho, desbloqueou });
    atualizarXp();
    desenharTrilha();
  }

  async function aoEnviar(bruto, ajuda) {
    sons.tocar('clique');
    const validacao = validarPedido(bruto, desafio);
    if (!validacao.ok) {
      sons.tocar('erro');
      tela.mostrarErroCampo(validacao.campo, validacao.erro);
      return;
    }
    await executar(validacao.pedido, ajuda);
  }

  tela = renderDesafio(painel, desafio, aoEnviar, () => voltar(id));
}

atualizarXp();
desenharTrilha();
mostrarBoasVindas();
app.replaceChildren(trilha, painel);
