// Regra compartilhada: um texto de apoio (dica, saibaMais) não pode entregar a resposta.
// Fica fora do glob *.test.js de propósito: é só um helper.
// Na Rota dos Pedidos: trechos do caminho da rota que resolve cada fase.
// Na Oficina de Tags: a resposta com sinal de tag ou de atributo (`<nav`,
// `type="date"`). A palavra do conceito ("navegação", "rodapé") continua livre.
export const PROIBIDAS = { 200: ['/get'], 404: ['/posts'], 201: ['posts'], 405: ['/get'], 401: ['bearer'], 302: ['redirect'],
  206: ['range/', 'bytes='], 416: ['range/', 'bytes='],
  304: ['etag/', 'if-none-match', 'if-match'], 412: ['etag/', 'if-none-match', 'if-match'],
  406: ['/image', 'text/plain'],
  'tag-nav': ['<nav'],
  'tag-main': ['<main'],
  'tag-article': ['<article'],
  'tag-esqueleto': ['<header', '<nav', '<main', '<footer'],
  'tag-div-soup': ['<header', '<nav', '<main', '<footer'],
  'tag-label': ['<label', 'for="', 'type="email"', 'required'],
  'tag-tipo-data': ['type="date"', '"date"'],
  'tag-fieldset': ['<fieldset', '<legend', '<label', 'for="'],
  'tag-alt': ['alt="', 'alt=""'],
  'tag-figure': ['<figure', '<figcaption'],
  'tag-video': ['<track', 'kind="captions"', 'controls'],
};

export function semResposta(texto, desafio) {
  const problemas = [];
  if (/https?:\/\//i.test(texto)) problemas.push(`com URL: ${texto}`);
  if (/httpbin|jsonplaceholder/i.test(texto)) problemas.push(`com o host: ${texto}`);
  if (desafio.verificar?.url?.test(texto)) problemas.push(`casa com a URL da fase: ${texto}`);
  for (const w of PROIBIDAS[desafio.id] ?? []) {
    if (texto.toLowerCase().includes(w)) problemas.push(`com trecho da resposta "${w}": ${texto}`);
  }
  return problemas;
}
