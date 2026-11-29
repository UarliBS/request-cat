// Validação do formulário e verificação das tentativas. Sem acesso à rede nem ao DOM.

function lerCabecalhos(texto) {
  const cabecalhos = {};
  for (const linha of String(texto ?? '').split('\n')) {
    if (!linha.trim()) continue;
    const i = linha.indexOf(':');
    if (i <= 0) return { erro: `Cabeçalho inválido: "${linha.trim()}". Use o formato Nome: valor.` };
    cabecalhos[linha.slice(0, i).trim()] = linha.slice(i + 1).trim();
  }
  return { cabecalhos };
}

export function validarPedido({ metodo, url, cabecalhosTexto, corpo }, desafio) {
  if (String(metodo ?? 'GET').trim() === '') return { ok: false, campo: 'metodo', erro: 'Escolha um método.' };
  let bruto = String(url ?? '').trim();
  if (bruto && !/^[a-z][a-z0-9+.-]*:\/\//i.test(bruto)) bruto = `https://${bruto}`;
  // O site roda em https: um pedido http seria bloqueado pelo navegador (conteúdo misto).
  bruto = bruto.replace(/^http:\/\//i, 'https://');
  let alvo;
  try {
    alvo = new URL(bruto);
    if (!/^https?:$/.test(alvo.protocol) || !alvo.hostname) throw new Error('url');
  } catch {
    return { ok: false, campo: 'url', erro: 'Essa URL não parece válida. Exemplo: https://httpbin.org/get' };
  }
  if (desafio) {
    const host = new URL(desafio.inicial.url).host;
    if (alvo.host !== host) {
      return { ok: false, campo: 'url', erro: `Este desafio usa ${host}. Troque o endereço para continuar.` };
    }
  }
  const lidos = lerCabecalhos(cabecalhosTexto);
  if (lidos.erro) return { ok: false, campo: 'cabecalhos', erro: lidos.erro };

  const texto = corpo ?? '';
  const ehJson = Object.entries(lidos.cabecalhos)
    .some(([nome, valor]) => nome.toLowerCase() === 'content-type' && /json/i.test(valor));
  if (ehJson && texto.trim()) {
    try { JSON.parse(texto); } catch {
      return { ok: false, campo: 'corpo', erro: 'O corpo não é um JSON válido. Confira aspas e chaves.' };
    }
  }
  return {
    ok: true,
    pedido: { metodo: String(metodo ?? 'GET').trim().toUpperCase(), url: alvo.href, cabecalhos: lidos.cabecalhos, corpo: texto },
  };
}

export function verificarTentativa(desafio, pedido, resposta) {
  const v = desafio.verificar;
  const bateuCodigo = resposta.status === v.status && (!v.redirecionado || resposta.redirecionado === true);
  const bateuCaminho = v.metodos.includes(pedido.metodo) && v.url.test(pedido.url);
  const resultado = bateuCodigo ? (bateuCaminho ? 'acerto' : 'atalho') : 'diferente';
  return { resultado, esperado: v.status, recebido: resposta.status };
}
