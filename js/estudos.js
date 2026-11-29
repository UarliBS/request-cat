// Request Cat — melhorias opcionais da página de estudos.
// O conteúdo de estudos.html é estático: nada aqui é necessário para lê-lo.

/** Ids das <section> de estudos.html, na ordem da página. */
export const SECOES_ESTUDO = ['cliente-servidor', 'http', 'https', 'verbos', 'html5', 'semantica', 'formularios', 'multimidia'];

const MENSAGEM_FORM = 'Formulário válido! 😺 Num site de verdade, os dados iriam para o servidor.';

/** O submit do formulário de exemplo só chega aqui se a validação nativa passou. */
function ligarFormulario(doc) {
  const form = doc.getElementById('form-exemplo');
  const status = form?.querySelector('[role="status"]');
  if (!form || !status) return;
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    status.textContent = MENSAGEM_FORM;
  });
  form.addEventListener('input', () => { status.textContent = ''; });
}

/** Marca no sumário o link da seção que está na tela. */
function destacarSumario(doc, win) {
  if (typeof win.IntersectionObserver !== 'function') return;
  const links = new Map();
  for (const a of doc.querySelectorAll('.sumario a[href^="#"]')) links.set(a.getAttribute('href').slice(1), a);
  const secoes = SECOES_ESTUDO.map((id) => doc.getElementById(id)).filter(Boolean);
  if (!secoes.length) return;

  const visiveis = new Set();
  const marcar = () => {
    const atual = secoes.find((s) => visiveis.has(s.id));
    if (!atual) return;
    for (const [id, a] of links) {
      if (id === atual.id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
  };

  // A faixa de observação é o terço de cima da tela: a seção "atual" é a que está sendo lida.
  const obs = new win.IntersectionObserver((entradas) => {
    for (const e of entradas) {
      if (e.isIntersecting) visiveis.add(e.target.id);
      else visiveis.delete(e.target.id);
    }
    marcar();
  }, { rootMargin: '0px 0px -66% 0px' });
  for (const s of secoes) obs.observe(s);
}

if (typeof document !== 'undefined') {
  ligarFormulario(document);
  destacarSumario(document, window);
}
