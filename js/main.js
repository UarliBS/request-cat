// Ponto de entrada: monta a trilha, abre os desafios e liga o fluxo da requisição.
import { DESAFIOS, TEORIA } from './desafios.js';
import { validarPedido, verificarTentativa } from './verificar.js';
import { enviarRequisicao, ErroApi } from './api.js';
import {
  carregarProgresso, salvarProgresso, registrarAcerto, registrarTeoria, nivelLiberado, definirPerfil,
} from './progresso.js';
import { criarSons } from './sons.js';
import {
  renderTrilha, renderDesafio, renderLaboratorio, mostrarConquista, renderInicio, renderPerfil,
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
  salvarProgresso(progresso);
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
  salvarProgresso(progresso);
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
  return [2, 3].filter((n) => nivelLiberado(progresso, n)).length;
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
      salvarProgresso(progresso);
      const desbloqueou = niveisLiberados() > antes;
      sons.tocar('acerto');
      if (desbloqueou) sons.tocar('desbloqueio');
      mostrarConquista(tela.regiao, {
        estrelas: r.estrelas, melhor: r.melhor, xpGanho: r.xpGanho, desbloqueou, repeticao: r.repeticao,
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
  tela = renderDesafio(painel, desafio, aoEnviar, () => voltar(id), { concluido });
}

function abrirLaboratorio() {
  if (!nivelLiberado(progresso, 3)) return;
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
        salvarProgresso(progresso);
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

atualizarXp();
atualizarPerfil();
// Sem apelido (primeira visita ou progresso antigo), começa pela página inicial.
if (progresso.apelido && progresso.skin) mostrarTrilha();
else mostrarInicio();
