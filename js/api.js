// Cliente HTTP do Request Cat: envia o pedido e devolve uma Resposta.
// Status fora de 2xx NÃO é erro; só falhas de rede, tempo e pedido inválido.

const MENSAGENS = {
  rede: 'Não foi possível falar com a API. Verifique sua conexão.',
  tempo: 'A API está demorando demais para responder.',
  pedido: 'A requisição tem um problema',
};

export class ErroApi extends Error {
  /** @param {'rede'|'tempo'|'pedido'} tipo @param {string} [detalhe] */
  constructor(tipo, detalhe) {
    const base = MENSAGENS[tipo];
    super(tipo === 'pedido' && detalhe ? `${base}: ${detalhe}` : base);
    this.name = 'ErroApi';
    this.tipo = tipo;
  }
}

export async function enviarRequisicao(pedido, { tempoLimite = 10000, fetchFn = globalThis.fetch } = {}) {
  const { metodo, url, cabecalhos, corpo } = pedido;

  let headers;
  try {
    if (!/^[A-Z]+$/.test(metodo)) throw new TypeError(`método inválido "${metodo}"`);
    headers = new Headers(cabecalhos);
  } catch (e) {
    throw new ErroApi('pedido', e.message);
  }

  const controlador = new AbortController();
  let estourou = false;
  const timer = setTimeout(() => { estourou = true; controlador.abort(); }, tempoLimite);

  try {
    const opts = { method: metodo, headers, signal: controlador.signal };
    if (corpo !== '' && metodo !== 'GET' && metodo !== 'HEAD') opts.body = corpo;

    const r = await fetchFn(url, opts);
    const texto = await r.text();
    return {
      status: r.status,
      statusText: r.statusText,
      redirecionado: r.redirected,
      url: r.url,
      cabecalhos: Object.fromEntries(r.headers.entries()),
      corpo: texto,
    };
  } catch (e) {
    if (e instanceof ErroApi) throw e;
    throw new ErroApi(estourou ? 'tempo' : 'rede');
  } finally {
    clearTimeout(timer);
  }
}
