// Controle de volume (Task 36): rótulo, ícone, a regra pura do liga/desliga
// com o volume e o painel (conferido pelo código-fonte: os testes rodam sem DOM).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rotuloVolume, iconeVolume, proximoSom, VOLUME_AO_RELIGAR } from '../js/volume.js';

const ler = (caminho) => readFileSync(new URL(`../${caminho}`, import.meta.url), 'utf8');

test('rotuloVolume: "Volume: sem som" desligado ou em 0, senão a porcentagem', () => {
  assert.equal(rotuloVolume(false, 0.6), 'Volume: sem som');
  assert.equal(rotuloVolume(true, 0), 'Volume: sem som');
  assert.equal(rotuloVolume(true, 0.33), 'Volume: 33%');
  assert.equal(rotuloVolume(true, 0.34), 'Volume: 34%');
  assert.equal(rotuloVolume(true, 0.6), 'Volume: 60%');
  assert.equal(rotuloVolume(true, 1), 'Volume: 100%');
  assert.equal(rotuloVolume(true, 0.15 + 0.05 * 3), 'Volume: 30%', 'arredonda a soma de passos');
});

test('iconeVolume: 🔇 sem som ou 0, 🔈 até 33%, 🔉 até 66%, 🔊 acima', () => {
  assert.equal(iconeVolume(false, 1), '🔇');
  assert.equal(iconeVolume(true, 0), '🔇');
  assert.equal(iconeVolume(true, 0.01), '🔈');
  assert.equal(iconeVolume(true, 0.33), '🔈');
  assert.equal(iconeVolume(true, 0.34), '🔉');
  assert.equal(iconeVolume(true, 0.66), '🔉');
  assert.equal(iconeVolume(true, 0.67), '🔊');
  assert.equal(iconeVolume(true, 1), '🔊');
});

test('proximoSom: volume 0 desliga, e subir a partir de 0 religa', () => {
  assert.deepEqual(proximoSom({ ligado: true, volume: 0.6 }, { volume: 0 }), { ligado: false, volume: 0 });
  assert.deepEqual(proximoSom({ ligado: false, volume: 0 }, { volume: 0.05 }), { ligado: true, volume: 0.05 });
  assert.deepEqual(proximoSom({ ligado: true, volume: 0.6 }, { volume: 0.4 }), { ligado: true, volume: 0.4 });
});

test('proximoSom: mexer no volume com o som silenciado religa', () => {
  assert.deepEqual(proximoSom({ ligado: false, volume: 0.6 }, { volume: 0.65 }), { ligado: true, volume: 0.65 });
});

test('proximoSom: o volume fica entre 0 e 1, e lixo mantém o atual', () => {
  assert.deepEqual(proximoSom({ ligado: true, volume: 0.6 }, { volume: 3 }), { ligado: true, volume: 1 });
  assert.deepEqual(proximoSom({ ligado: true, volume: 0.6 }, { volume: -1 }), { ligado: false, volume: 0 });
  assert.deepEqual(proximoSom({ ligado: true, volume: 0.6 }, { volume: 'x' }), { ligado: true, volume: 0.6 });
});

test('proximoSom: alternar silencia sem perder o volume e reativa no mesmo nível', () => {
  assert.deepEqual(proximoSom({ ligado: true, volume: 0.6 }, { alternar: true }), { ligado: false, volume: 0.6 });
  assert.deepEqual(proximoSom({ ligado: false, volume: 0.6 }, { alternar: true }), { ligado: true, volume: 0.6 });
});

test('proximoSom: reativar com o volume em 0 volta a um nível audível', () => {
  assert.ok(VOLUME_AO_RELIGAR > 0 && VOLUME_AO_RELIGAR <= 1);
  assert.deepEqual(proximoSom({ ligado: false, volume: 0 }, { alternar: true }), { ligado: true, volume: VOLUME_AO_RELIGAR });
});

test('painelVolume: slider rotulado 0–100 em passos de 5, aria-valuetext e botão silenciar com aria-pressed', () => {
  const src = ler('js/volume.js');
  const trecho = src.match(/export function painelVolume[\s\S]*?\n\}\n/)?.[0] ?? '';
  assert.ok(trecho, 'falta painelVolume');
  assert.match(trecho, /type: 'range'/);
  assert.match(trecho, /min: '0'/);
  assert.match(trecho, /max: '100'/);
  assert.match(trecho, /step: '5'/);
  assert.match(trecho, /el\('label'[^)]*for: /);
  assert.match(trecho, /'Volume'/);
  assert.match(trecho, /'aria-valuetext'/);
  assert.match(trecho, /'aria-pressed'/);
  assert.doesNotMatch(src, /innerHTML|createElement/);
});

test('painelVolume: o botão de abrir tem aria-expanded e aria-controls, e Esc, clique fora e foco saindo fecham', () => {
  const src = ler('js/volume.js');
  const trecho = src.match(/export function painelVolume[\s\S]*?\n\}\n/)?.[0] ?? '';
  assert.match(trecho, /'aria-expanded'/);
  assert.match(trecho, /'aria-controls'/);
  assert.match(trecho, /'Escape'/);
  assert.match(trecho, /stopPropagation\(\)/, 'Esc dentro da contagem não chega ao diálogo');
  assert.match(trecho, /pointerdown/, 'clique fora');
  assert.match(trecho, /focusout/, 'foco saindo');
  assert.match(trecho, /botao\.focus\(\)/, 'Esc devolve o foco ao botão');
});

test('main.js: aplicarSom é o único caminho do som, para os dois controles', () => {
  const main = ler('js/main.js');
  assert.doesNotMatch(main, /alternarSom/);
  assert.match(main, /function aplicarSom\(\{ ligado, volume \}\)/);
  const trecho = main.match(/function aplicarSom\(\{ ligado, volume \}\) \{[\s\S]*?\n\}/)?.[0] ?? '';
  assert.match(trecho, /definirVolume\(volume\)/);
  assert.match(trecho, /salvar\(\)/, 'grava pela trava de salvamento');
  assert.match(trecho, /silenciarTrilha\(\)/, 'silenciar para a música');
  assert.match(trecho, /tocarLaco\(trilhaAtual\)/, 'reativar retoma a mesma trilha');
  assert.match(trecho, /acelerar\(\)/, 'nos 10 s finais, retoma acelerada');
  assert.match(trecho, /atualizarControlesSom\(\)/);
  assert.match(main, /painelVolume\(/);
});

test('main.js: Esc com o painel da contagem aberto fecha só o painel', () => {
  const main = ler('js/main.js');
  const cancel = main.match(/dialogo\.addEventListener\('cancel', \(ev\) => \{[\s\S]*?\n\}\);/)?.[0] ?? '';
  assert.match(cancel, /painelSom\?\.aberto\(\)/);
  const minimizar = main.match(/function minimizar\(\) \{[\s\S]*?\n\}/)?.[0] ?? '';
  assert.match(minimizar, /painelSom\?\.fechar\(\)/, 'minimizar fecha o painel');
});

test('componentes.css: o painel de volume alinha pela direita e não anima com movimento reduzido', () => {
  const css = ler('css/componentes.css');
  assert.match(css, /\.volume__painel\s*\{[^}]*position:\s*absolute[^}]*right:\s*0/);
  assert.match(css, /prefers-reduced-motion: reduce\)\s*\{[^}]*\.volume__painel[^}]*animation: none/);
});
