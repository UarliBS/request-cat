import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { maiorAjuda, idAtual, cortar, textoDoStatus, mensagemResultado, rotuloDica, AVISO_LABORATORIO, LIMITE_CORPO,
  anuncioDoTimer, avisoAjuda, proximaFase, NOME_ROTA, laboratorioLiberado, ordemDaTrilha, TEXTOS_REINICIO, conteudoSaibaMais, TEXTOS_SOBRE,
  indiceDaAba, seloDaFase, nomeDoNivel, avisoTrilhaBloqueada, avisoDesbloqueio, gatoDoNivel, rotuloContagem } from '../js/tela.js';
import { faseLiberada } from '../js/progresso.js';
import { TRILHAS } from '../js/trilhas/index.js';
import { trilhaPorId } from '../js/trilhas/index.js';
import { DESAFIOS, TEORIA } from '../js/desafios.js';

const vazio = () => ({ concluidos: {}, teoriaVista: [], xp: 0, som: false });
const concluir = (ids) => ({ ...vazio(), concluidos: Object.fromEntries(ids.map((id) => [id, 3])) });
const ids = (nivel) => DESAFIOS.filter((d) => d.nivel === nivel).map((d) => d.id);

test('maiorAjuda: passo > dicas > sem, e nunca diminui', () => {
  assert.equal(maiorAjuda('sem', 'dicas'), 'dicas');
  assert.equal(maiorAjuda('dicas', 'passo'), 'passo');
  assert.equal(maiorAjuda('passo', 'sem'), 'passo');
  assert.equal(maiorAjuda('dicas', 'sem'), 'dicas');
  assert.equal(maiorAjuda('sem', 'sem'), 'sem');
});

test('idAtual: começa no primeiro desafio', () => {
  assert.equal(idAtual(DESAFIOS, vazio()), DESAFIOS[0].id);
});

test('idAtual: pula os concluídos', () => {
  assert.equal(idAtual(DESAFIOS, concluir(['200'])), '404');
  assert.equal(idAtual(DESAFIOS, concluir(['200', '201'])), '404');
});

test('idAtual: não aponta para nível bloqueado', () => {
  const p = concluir(['200', '404']);
  assert.equal(idAtual(DESAFIOS, p), '201');
});

test('idAtual: nível 1 completo passa para o nível 2', () => {
  assert.equal(idAtual(DESAFIOS, concluir(ids(1))), ids(2)[0]);
});

test('idAtual: com o Nível 2 completo e a teoria por ver, aponta para o laboratório', () => {
  const p = concluir([...ids(1), ...ids(2)]);
  assert.equal(idAtual(DESAFIOS, p), 'laboratorio');
});

test('idAtual: com a teoria vista, aponta para a primeira fase do Nível 3', () => {
  const p = { ...concluir([...ids(1), ...ids(2)]), teoriaVista: TEORIA.map((t) => t.id) };
  assert.equal(idAtual(DESAFIOS, p), ids(3)[0]);
});

test('idAtual: tudo concluído e teoria vista devolve null', () => {
  const p = { ...concluir(DESAFIOS.map((d) => d.id)), teoriaVista: TEORIA.map((t) => t.id) };
  assert.equal(idAtual(DESAFIOS, p), null);
  assert.equal(idAtual(DESAFIOS, concluir(DESAFIOS.map((d) => d.id))), 'laboratorio');
});

test('laboratório libera ao concluir o Nível 2, mesmo com o Nível 3 por fazer', () => {
  assert.equal(laboratorioLiberado(concluir(ids(1)), DESAFIOS), false);
  assert.equal(laboratorioLiberado(concluir([...ids(1), ...ids(2)]), DESAFIOS), true);
  assert.ok(ids(3).length > 0, 'o Nível 3 existe');
});

test('o laboratório vem depois do Nível 2 e antes do Nível 3 no mapa', () => {
  const ordem = ordemDaTrilha(DESAFIOS);
  assert.deepEqual(ordem, [...ids(1), ...ids(2), 'laboratorio', ...ids(3)]);
});

test('Nível 3 · Cabeçalhos: 206, 416, 304, 412 e 406, nessa ordem', () => {
  assert.deepEqual(ids(3), ['206', '416', '304', '412', '406']);
});

test('textoDoStatus: frases dos códigos do Nível 3 (HTTP/2 vem sem statusText)', () => {
  assert.equal(textoDoStatus(206, ''), 'Partial Content');
  assert.equal(textoDoStatus(304, ''), 'Not Modified');
  assert.equal(textoDoStatus(406, ''), 'Not Acceptable');
  assert.equal(textoDoStatus(412, ''), 'Precondition Failed');
  assert.equal(textoDoStatus(416, ''), 'Range Not Satisfiable');
});

test('passo a passo não manda "deixar" um método que abre em branco', () => {
  for (const d of DESAFIOS) {
    if (d.inicial.metodo !== '') continue;
    for (const passo of d.passoAPasso) assert.doesNotMatch(passo, /Deixe o método/, `${d.id}: ${passo}`);
  }
});

test('cortar: mantém textos curtos e corta em 2 000 caracteres', () => {
  assert.equal(LIMITE_CORPO, 2000);
  assert.equal(cortar('abc'), 'abc');
  assert.equal(cortar('x'.repeat(2000)), 'x'.repeat(2000));
  const cortado = cortar('x'.repeat(2500));
  assert.ok(cortado.startsWith('x'.repeat(2000) + '\n'));
  assert.ok(!cortado.includes('x'.repeat(2001)));
  assert.match(cortado, /cortado em 2 000 caracteres/);
  assert.equal(cortar(undefined), '');
});

test('textoDoStatus: usa o statusText e cai na frase padrão quando vem vazio (HTTP/2)', () => {
  assert.equal(textoDoStatus(404, 'Not Found'), 'Not Found');
  assert.equal(textoDoStatus(404, ''), 'Not Found');
  assert.equal(textoDoStatus(302), 'Found');
  assert.equal(textoDoStatus(299, ''), '');
});

test('mensagemResultado: atalho é neutro e cita o código recebido', () => {
  const d200 = DESAFIOS.find((d) => d.id === '200');
  const m = mensagemResultado(d200, { resultado: 'atalho', esperado: 200, recebido: 200 }, { status: 200, redirecionado: false });
  assert.match(m, /200/);
  assert.doesNotMatch(m, /erro/i);
  assert.match(m, /caminho/);
});

test('mensagemResultado: atalho no 302 cita o 302, acerto e diferente', () => {
  const d302 = DESAFIOS.find((d) => d.id === '302');
  const d404 = DESAFIOS.find((d) => d.id === '404');
  assert.match(mensagemResultado(d302, { resultado: 'atalho', esperado: 200, recebido: 200 }, { status: 200, redirecionado: true }), /^Deu 302/);
  assert.match(mensagemResultado(d404, { resultado: 'acerto', esperado: 404, recebido: 404 }, { status: 404 }), /Acertou/);
  assert.equal(mensagemResultado(d404, { resultado: 'diferente', esperado: 404, recebido: 200 }, { status: 200 }),
    'O servidor respondeu 200, o desafio pede 404.');
});

test('mensagemResultado: acerto diz que você fez o servidor responder o código', () => {
  const d404 = DESAFIOS.find((d) => d.id === '404');
  const m = mensagemResultado(d404, { resultado: 'acerto', esperado: 404, recebido: 404 }, { status: 404 });
  assert.match(m, /Você fez o servidor responder o código de status 404!/);
});

test('objetivos citam o "código de status" pelo nome', () => {
  for (const d of DESAFIOS) {
    if (!/receba o/.test(d.objetivo)) continue; // o 302 é escrito de outro jeito
    assert.match(d.objetivo, new RegExp(`receba o código de status ${d.codigo} `), d.objetivo);
  }
});

test('AVISO_LABORATORIO usa o texto novo', () => {
  assert.equal(AVISO_LABORATORIO, 'Esse código não dá pra conseguir de verdade aqui, só ver ele acontecer.');
});

test('nenhum texto do site fala em "provocar"', () => {
  const textos = [AVISO_LABORATORIO, rotuloDica(0, 3), rotuloDica(3, 3)];
  for (const d of DESAFIOS) {
    textos.push(d.objetivo, d.cenario, ...d.dicas, ...d.passoAPasso);
    for (const resultado of ['acerto', 'atalho', 'diferente']) {
      textos.push(mensagemResultado(d, { resultado, esperado: d.codigo, recebido: 200 }, { status: 200, redirecionado: true }));
    }
  }
  for (const t of TEORIA) textos.push(t.titulo, t.cenario);
  for (const texto of textos) assert.doesNotMatch(texto, /provo[cq]/i, texto);
  for (const arquivo of ['js/main.js', 'js/tela.js', 'js/desafios.js', 'index.html', 'README.md', 'CONTRIBUTING.md']) {
    const conteudo = readFileSync(new URL(`../${arquivo}`, import.meta.url), 'utf8');
    assert.doesNotMatch(conteudo, /provo[cq]/i, arquivo);
  }
});

test('rotuloDica: conta a próxima dica e nunca passa do total', () => {
  assert.equal(rotuloDica(0, 3), 'Mostrar dica 1 de 3');
  assert.equal(rotuloDica(2, 3), 'Mostrar dica 3 de 3');
  assert.equal(rotuloDica(3, 3), 'Todas as dicas vistas');
  assert.equal(rotuloDica(4, 3), 'Todas as dicas vistas');
});

test('avisoAjuda: promete estrelas só em fase não concluída', () => {
  assert.equal(avisoAjuda('sem', false), 'Acertando agora, você ganha 3 estrelas.');
  assert.equal(avisoAjuda('dicas', false), 'Acertando agora, você ganha 2 estrelas.');
  assert.equal(avisoAjuda('passo', false), 'Acertando agora, você ganha 1 estrela.');
  for (const ajuda of ['sem', 'dicas', 'passo']) {
    const texto = avisoAjuda(ajuda, true);
    assert.equal(texto, 'Fase já concluída: refazer não muda estrelas nem XP.');
    assert.doesNotMatch(texto, /ganha/);
  }
});

test('anuncioDoTimer: só nos marcos 30, 10 e 0', () => {
  assert.equal(anuncioDoTimer(30, null), 'Faltam 30 segundos.');
  assert.equal(anuncioDoTimer(29, 30), null);
  assert.equal(anuncioDoTimer(11, 12), null);
  assert.equal(anuncioDoTimer(10, 11), 'Faltam 10 segundos.');
  assert.equal(anuncioDoTimer(9, 10), null);
  // O navegador pode atrasar o intervalo e pular o 10: anuncia ao cruzar.
  assert.equal(anuncioDoTimer(9, 11), 'Faltam 10 segundos.');
  assert.equal(anuncioDoTimer(1, 2), null);
  assert.equal(anuncioDoTimer(0, 1), 'Tempo esgotado.');
});

test('textos do reinício seguem o spec', () => {
  assert.equal(TEXTOS_REINICIO.pergunta, 'Deseja reiniciar todo o progresso?');
  assert.equal(TEXTOS_REINICIO.hacker, 'Você pode usar suas habilidades pra hackear…');
  assert.equal(TEXTOS_REINICIO.dica, 'Dica: este site guarda tudo no localStorage.');
  assert.equal(TEXTOS_REINICIO.soReiniciar, 'Fica pra próxima!');
  assert.equal(TEXTOS_REINICIO.hackeado, 'Hackeado! 😼');
  assert.equal(TEXTOS_REINICIO.preso, 'Preso!');
  assert.equal(TEXTOS_REINICIO.naoConseguiu, 'Você não conseguiu hackear a tempo.');
  assert.equal(TEXTOS_REINICIO.atencao, 'Atenção: todo o seu progresso será perdido, incluindo os mini desafios feitos.');
});

test('conteudoSaibaMais: título com o código, parágrafos do desafio e link para a seção de estudos', () => {
  const d = DESAFIOS.find((x) => x.id === '404');
  const c = conteudoSaibaMais(d);
  assert.ok(c.titulo.startsWith('404'));
  assert.deepEqual(c.paragrafos, d.saibaMais);
  assert.equal(c.link.href, 'estudos.html#' + d.estudo);
});

test('main.js: diálogo informativo devolve o foco a quem abriu', () => {
  const src = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
  assert.match(src, /dialogo-info/);
  const trecho = src.match(/dialogoInfoEl.addEventListener\('close'[\s\S]*?\n\}\);/)?.[0] ?? '';
  assert.ok(trecho, 'handler de close do dialogoInfoEl');
  assert.doesNotMatch(trecho, /botaoReiniciar/);
  assert.match(trecho, /origem/);
});

test('TEXTOS_SOBRE segue o spec', () => {
  assert.equal(TEXTOS_SOBRE.titulo, 'Sobre o projeto');
  const ideia = TEXTOS_SOBRE.ideia.join(' ');
  assert.match(ideia, /gamificad/);
  assert.match(ideia, /sala de aula/);
  const como = TEXTOS_SOBRE.comoFunciona.join(' ');
  assert.ok(como.includes('Oficina de Tags'), 'Oficina');
  for (const termo of ['localStorage', 'httpbin', 'JSONPlaceholder', 'http.cat']) assert.ok(como.includes(termo), termo);
});

test('TEXTOS_SOBRE não traz o nome do autor', () => {
  const json = JSON.stringify(TEXTOS_SOBRE);
  assert.ok(!json.includes('Warllen') && !json.includes('Barreiros'));
});

test('index.html tem o botão Sobre o projeto no rodapé', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const rodape = html.slice(html.indexOf('<footer'));
  assert.match(rodape, /<button[^>]*id="botao-sobre"/);
});

test('mensagemResultado: atalho manda reler as dicas ou o passo a passo', () => {
  const d200 = DESAFIOS.find((x) => x.id === '200');
  const m = mensagemResultado(d200, { resultado: 'atalho', esperado: 200, recebido: 200 }, { status: 200, redirecionado: false });
  assert.match(m, /Releia as dicas ou abra o passo a passo\./);
  assert.ok(!m.includes('rota e o método'));
});

test('TEXTOS_SOBRE não guarda créditos mortos', () => {
  assert.equal('creditos' in TEXTOS_SOBRE, false);
});

test('desafio 401 aponta para a seção http dos estudos', () => {
  assert.equal(DESAFIOS.find((x) => x.id === '401').estudo, 'http');
});

test('proximaFase: vai para a seguinte liberada e não feita', () => {
  // Na fila, a 404 só abre depois da 200 feita (é quando o "Próxima fase" aparece).
  assert.equal(proximaFase(DESAFIOS, concluir(['200']), '200'), '404');
  assert.equal(proximaFase(DESAFIOS, vazio(), '200'), null);
});

test('proximaFase: pula as concluídas', () => {
  assert.equal(proximaFase(DESAFIOS, concluir(['200', '404']), '200'), '201');
});

test('proximaFase: segue a fila, mesmo com progresso fora de ordem', () => {
  // 404 e 201 feitos, 200 não: depois de 201 vem 405 (a anterior, 201, está feita).
  assert.equal(proximaFase(DESAFIOS, concluir(['404', '201']), '201'), '405');
  // Com só a 200 feita, a 201 ainda está bloqueada: a próxima é a 404.
  assert.equal(proximaFase(DESAFIOS, concluir(['200']), '200'), '404');
});

test('proximaFase: trilha completa devolve null', () => {
  assert.equal(proximaFase(DESAFIOS, concluir(DESAFIOS.map((d) => d.id)), '200'), null);
});

test('proximaFase: no replay de uma fase do meio, devolve a próxima não feita', () => {
  const p = concluir(['200', '404', '201']);
  assert.equal(proximaFase(DESAFIOS, p, '404'), '405');
});

test('NOME_ROTA', () => assert.equal(NOME_ROTA, 'Rota dos Pedidos'));

// ---------- Motor de trilhas (Task 22) ----------

test('indiceDaAba: setas andam e dão a volta, Home e End vão às pontas, outras teclas não mexem', () => {
  assert.equal(indiceDaAba(0, 'ArrowRight', 3), 1);
  assert.equal(indiceDaAba(2, 'ArrowRight', 3), 0);
  assert.equal(indiceDaAba(0, 'ArrowLeft', 3), 2);
  assert.equal(indiceDaAba(1, 'ArrowLeft', 3), 0);
  assert.equal(indiceDaAba(1, 'Home', 3), 0);
  assert.equal(indiceDaAba(1, 'End', 3), 2);
  assert.equal(indiceDaAba(1, 'Enter', 3), null);
  assert.equal(indiceDaAba(1, 'ArrowDown', 3), null);
  // Com uma aba só, tudo fica nela.
  for (const tecla of ['ArrowRight', 'ArrowLeft', 'Home', 'End']) assert.equal(indiceDaAba(0, tecla, 1), 0);
});

test('seloDaFase: o código na Rota, o selo nas outras trilhas', () => {
  assert.equal(seloDaFase(DESAFIOS.find((d) => d.id === '404')), '404');
  assert.equal(seloDaFase({ tipo: 'escolha', selo: '<nav>', codigo: 999 }), '<nav>');
  assert.equal(seloDaFase({ tipo: 'flag', selo: '🚩1' }), '🚩1');
});

test('nomeDoNivel: usa os nomes da trilha e cai em "Nível N"', () => {
  const rota = trilhaPorId('pedidos');
  assert.equal(nomeDoNivel(rota, 1), 'Nível 1 · O básico');
  assert.equal(nomeDoNivel(rota, 2), 'Nível 2 · Na prática');
  assert.equal(nomeDoNivel(rota, 3), 'Nível 3 · Cabeçalhos');
  assert.equal(nomeDoNivel(rota, 9), 'Nível 9');
});

test('idAtual: numa trilha sem laboratório (teoria vazia), nunca aponta para ele', () => {
  const p = concluir([...ids(1), ...ids(2)]);
  assert.equal(idAtual(DESAFIOS, p, []), ids(3)[0]);
});

test('idAtual e proximaFase ignoram concluídos de fases que não existem mais', () => {
  const p = { ...vazio(), concluidos: { 'fase-velha': 3, 200: 3 } };
  assert.equal(idAtual(DESAFIOS, p), '404');
  assert.equal(proximaFase(DESAFIOS, p, '200'), '404');
  assert.equal(proximaFase(DESAFIOS, p, 'fase-velha'), '404');
});

test('boas-vindas da Rota trazem os textos de antes', () => {
  const { boasVindas } = trilhaPorId('pedidos');
  assert.equal(boasVindas.titulo, 'Faça o servidor responder!');
  assert.match(boasVindas.paragrafos[0], /código de status HTTP/);
  assert.match(boasVindas.paragrafos[1], /3 estrelas/);
});

test('arquivos novos do motor não falam em "provocar"', () => {
  for (const arquivo of ['js/casca.js', 'js/dom.js', 'js/trilhas/index.js', 'js/trilhas/pedidos.js']) {
    const conteudo = readFileSync(new URL(`../${arquivo}`, import.meta.url), 'utf8');
    assert.doesNotMatch(conteudo, /provo[cq]/i, arquivo);
  }
});

test('o app não usa innerHTML nos módulos do motor', () => {
  for (const arquivo of ['js/casca.js', 'js/dom.js', 'js/tela.js', 'js/main.js']) {
    const codigo = readFileSync(new URL(`../${arquivo}`, import.meta.url), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, ''); // sem comentários
    assert.doesNotMatch(codigo, /innerHTML|outerHTML|insertAdjacentHTML/, arquivo);
  }
});

// ---------- Progressão em fila (Task 26) ----------

test('idAtual: com 404 feito e 200 não, o atual é a 200 (a primeira da fila)', () => {
  assert.equal(idAtual(DESAFIOS, concluir(['404'])), '200');
  assert.equal(idAtual(DESAFIOS, concluir(['200', '201'])), '404');
});

test('idAtual: o Nível 2 só abre na fila (sem o 201, o atual não passa do Nível 1)', () => {
  assert.equal(idAtual(DESAFIOS, concluir(['200', '404'])), '201');
});

test('proximaFase nunca devolve fase bloqueada', () => {
  const todos = DESAFIOS.map((d) => d.id);
  // Vários progressos, de vazio a quase completo, inclusive fora de ordem.
  const casos = [[], ['200'], ['404'], ['404', '201'], ['200', '405'], todos.slice(0, 5), todos.filter((_, i) => i % 2)];
  for (const feitos of casos) {
    const p = concluir(feitos);
    for (const atual of todos) {
      const prox = proximaFase(DESAFIOS, p, atual);
      if (prox !== null) assert.ok(faseLiberada(p, DESAFIOS, prox), `${feitos} a partir de ${atual}: ${prox}`);
    }
  }
});

test('avisoTrilhaBloqueada: monta o texto com os nomes das trilhas', () => {
  assert.equal(avisoTrilhaBloqueada(TRILHAS, 'tags'), 'Termine a Trilha 1 para liberar a Oficina de Tags.');
});

test('avisoDesbloqueio: nível novo, trilha nova ou nada', () => {
  const rota = trilhaPorId('pedidos');
  const todos = DESAFIOS.map((d) => d.id);
  // A 201 é a última do Nível 1: a 405 (1ª do Nível 2) abre.
  assert.equal(avisoDesbloqueio(concluir(['200', '404']), concluir(['200', '404', '201']), rota, TRILHAS), 'Nível desbloqueado!');
  // A 404 só libera a 201, do mesmo nível.
  assert.equal(avisoDesbloqueio(concluir(['200']), concluir(['200', '404']), rota, TRILHAS), null);
  // Replay: nada muda.
  assert.equal(avisoDesbloqueio(concluir(['200']), concluir(['200']), rota, TRILHAS), null);
  // A última fase da Rota libera a Trilha 2.
  assert.equal(avisoDesbloqueio(concluir(todos.slice(0, -1)), concluir(todos), rota, TRILHAS),
    'Trilha 2 desbloqueada: Oficina de Tags!');
  // Fora de ordem: o Nível 2 já estava aberto (405 feito), a 201 não anuncia nada.
  assert.equal(avisoDesbloqueio(concluir(['200', '404', '405']), concluir(['200', '404', '405', '201']), rota, TRILHAS), null);
});

test('gatoDoNivel: skins diferentes nos índices 0 a 5, lados alternando e o 6 volta à skin 0', () => {
  const skins = [0, 1, 2, 3, 4, 5].map((i) => gatoDoNivel(i).skin.id);
  assert.equal(new Set(skins).size, 6);
  assert.deepEqual([0, 1, 2, 3].map((i) => gatoDoNivel(i).lado), ['esquerda', 'direita', 'esquerda', 'direita']);
  assert.equal(gatoDoNivel(6).skin, gatoDoNivel(0).skin);
  assert.equal(gatoDoNivel(6).lado, 'esquerda');
});

test('dialogoTimer: o aviso de atenção vem depois da dica (e continua no 1º anúncio)', () => {
  const src = readFileSync(new URL('../js/tela.js', import.meta.url), 'utf8');
  const trecho = src.match(/export function dialogoTimer[\s\S]*?\n\}\n/)?.[0] ?? '';
  assert.ok(trecho);
  const dica = trecho.indexOf("class: 'dialogo__dica'");
  const aviso = trecho.indexOf("class: 'dialogo__atencao'");
  assert.ok(dica > 0 && aviso > dica, 'o aviso fica abaixo da dica');
  assert.match(trecho, /TEXTOS_REINICIO\.timer\} \$\{aviso\}/);
});

test('dialogoTimer: botão de som com aria-pressed, rótulo e atualizarSom', () => {
  const src = readFileSync(new URL('../js/tela.js', import.meta.url), 'utf8');
  const trecho = src.match(/export function dialogoTimer[\s\S]*?\n\}\n/)?.[0] ?? '';
  assert.match(trecho, /aoAlternarSom/);
  assert.match(trecho, /somLigado/);
  assert.match(trecho, /atualizarSom\(ligado\)/);
  assert.match(src, /'aria-pressed'/);
  assert.match(src, /'Desativar som' : 'Ativar som'/);
});

// ---------- Minimizar e contagem flutuante (Task 33) ----------

test('rotuloContagem: nome acessível da contagem flutuante', () => {
  assert.equal(rotuloContagem(23), 'Abrir o desafio, faltam 23 segundos');
  assert.equal(rotuloContagem(10), 'Abrir o desafio, faltam 10 segundos');
  assert.equal(rotuloContagem(1), 'Abrir o desafio, falta 1 segundo');
});

test('dialogoTimer: botão "Minimizar" com aoMinimizar', () => {
  const src = readFileSync(new URL('../js/tela.js', import.meta.url), 'utf8');
  const trecho = src.match(/export function dialogoTimer[\s\S]*?\n\}\n/)?.[0] ?? '';
  assert.match(trecho, /aoMinimizar/);
  assert.match(trecho, /'aria-label': 'Minimizar'/);
  // O foco começa (e volta ao reabrir) no "Minimizar", nunca no "Desistir".
  assert.match(trecho, /desistir\.removeAttribute\('autofocus'\)/);
  assert.match(trecho, /minimizar\.setAttribute\('autofocus', ''\)/);
});

test('dialogoTimer: minimizar e som são só ícones, num grupo no canto superior direito', () => {
  const src = readFileSync(new URL('../js/tela.js', import.meta.url), 'utf8');
  const trecho = src.match(/export function dialogoTimer[\s\S]*?\n\}\n/)?.[0] ?? '';
  // Grupo de controles de janela, rotulado, como primeiro filho do diálogo.
  assert.match(trecho, /class: 'dialogo__janela', role: 'group', 'aria-label': 'Controles do desafio'/);
  assert.match(trecho, /d\.prepend\(janela\)/);
  // O som não escreve mais o texto visível: o rótulo vai só no aria-label.
  assert.match(trecho, /som\.setAttribute\('aria-label', rotuloSom\(ligado\)\)/);
  assert.doesNotMatch(trecho, /` \$\{rotuloSom\(ligado\)\}`/);
  const css = readFileSync(new URL('../css/componentes.css', import.meta.url), 'utf8');
  assert.match(css, /\.dialogo__janela\s*\{[^}]*position:\s*absolute[^}]*top:[^}]*right:/);
});

test('contagemFlutuante: botão com o gato hacker, número, aria-label, região viva e urgência nos 10 s', () => {
  const src = readFileSync(new URL('../js/tela.js', import.meta.url), 'utf8');
  const trecho = src.match(/export function contagemFlutuante[\s\S]*?\n\}\n/)?.[0] ?? '';
  assert.ok(trecho, 'falta contagemFlutuante');
  assert.match(trecho, /el\('button'/);
  assert.match(trecho, /desenharGatoHacker\(/);
  assert.match(trecho, /'aria-label', rotuloContagem\(restante\)/);
  // Com o foco no botão, o nome não é reescrito a cada segundo (o leitor repetiria).
  assert.match(trecho, /activeElement !== botao\) nomear\(\)/);
  assert.match(trecho, /onfocus: nomear, onblur: nomear/);
  assert.match(trecho, /'aria-live': 'assertive'/);
  assert.match(trecho, /anuncioDoTimer\(/);
  assert.match(trecho, /contagem--urgente', restante <= 10/);
  assert.doesNotMatch(trecho, /innerHTML/);
});

test('componentes.css: a contagem flutuante fica fixa no canto inferior esquerdo', () => {
  const css = readFileSync(new URL('../css/componentes.css', import.meta.url), 'utf8');
  const regra = css.match(/\.contagem \{[^}]*\}/)?.[0] ?? '';
  assert.match(regra, /position: fixed/);
  assert.match(regra, /left:/);
  assert.match(regra, /bottom:/);
});

test('index.html: topo com o logo e, à direita, perfil, XP, 🗑️ e 🔊 (a ordem do DOM é a da tela)', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const topo = html.slice(html.indexOf('<header'), html.indexOf('</header>'));
  const pos = ['id="logo"', 'id="perfil"', 'id="xp"', 'id="botao-reiniciar"', 'id="botao-som"'].map((id) => topo.indexOf(id));
  assert.ok(pos.every((p) => p > 0), 'todos no topo');
  assert.deepEqual([...pos].sort((a, b) => a - b), pos, 'logo, perfil, XP, 🗑️, 🔊');
});

test('contagem flutuante: menor em telas de até 360 px e o pulso não tira o aperto do botão', () => {
  const css = readFileSync(new URL('../css/componentes.css', import.meta.url), 'utf8');
  const estreita = css.match(/@media \(max-width: 360px\) \{[\s\S]*?\n\}/)?.[0] ?? '';
  assert.match(estreita, /\.contagem__botao \.gato-hacker \{ width: 20px; height: 20px; \}/);
  const anim = readFileSync(new URL('../css/animacoes.css', import.meta.url), 'utf8');
  assert.match(anim, /\.contagem--urgente \{ animation: pulso-contagem/);
  assert.doesNotMatch(anim, /\.contagem__botao \{ animation/);
});
