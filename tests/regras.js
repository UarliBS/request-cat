// Regra compartilhada: um texto de apoio (dica, saibaMais) não pode entregar a resposta.
// Fica fora do glob *.test.js de propósito: é só um helper.
export function semResposta(texto, desafio) {
  const problemas = [];
  if (/https?:\/\//i.test(texto)) problemas.push(`com URL: ${texto}`);
  if (/httpbin|jsonplaceholder/i.test(texto)) problemas.push(`com o host: ${texto}`);
  if (desafio.verificar.url.test(texto)) problemas.push(`casa com a URL da fase: ${texto}`);
  return problemas;
}
