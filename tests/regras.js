// Regra compartilhada: um texto de apoio (dica, saibaMais) não pode entregar a resposta.
// Fica fora do glob *.test.js de propósito: é só um helper.
// Trechos do caminho da rota que resolve cada fase: nenhuma dica pode citá-los.
const PROIBIDAS = { 200: ['/get'], 404: ['/posts'], 201: ['posts'], 405: ['/get'], 401: ['bearer'], 302: ['redirect'],
  206: ['range/', 'bytes='], 416: ['range/', 'bytes='],
  304: ['etag/', 'if-none-match', 'if-match'], 412: ['etag/', 'if-none-match', 'if-match'],
  406: ['/image', 'text/plain'],
};

export function semResposta(texto, desafio) {
  const problemas = [];
  if (/https?:\/\//i.test(texto)) problemas.push(`com URL: ${texto}`);
  if (/httpbin|jsonplaceholder/i.test(texto)) problemas.push(`com o host: ${texto}`);
  if (desafio.verificar.url.test(texto)) problemas.push(`casa com a URL da fase: ${texto}`);
  for (const w of PROIBIDAS[desafio.id] ?? []) {
    if (texto.toLowerCase().includes(w)) problemas.push(`com trecho da rota "${w}": ${texto}`);
  }
  return problemas;
}
