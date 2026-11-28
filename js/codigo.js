// Gera snippets equivalentes (fetch e curl) a partir de um Pedido.

const SEM_CORPO = ['GET', 'HEAD'];

const js = (s) =>
  "'" +
  String(s)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r') +
  "'";

const sh = (s) => "'" + String(s).replace(/'/g, `'\\''`) + "'";

const temCorpo = (p) => p.corpo !== '' && !SEM_CORPO.includes(p.metodo);

export function gerarFetch(pedido) {
  const opcoes = [];
  if (pedido.metodo !== 'GET') opcoes.push(`  method: ${js(pedido.metodo)},`);
  const cab = Object.entries(pedido.cabecalhos ?? {});
  if (cab.length) {
    opcoes.push('  headers: {');
    for (const [k, v] of cab) opcoes.push(`    ${js(k)}: ${js(v)},`);
    opcoes.push('  },');
  }
  if (temCorpo(pedido)) opcoes.push(`  body: ${js(pedido.corpo)},`);
  const chamada = opcoes.length
    ? `const resposta = await fetch(${js(pedido.url)}, {\n${opcoes.join('\n')}\n});`
    : `const resposta = await fetch(${js(pedido.url)});`;
  return `${chamada}\nconsole.log(resposta.status);`;
}

export function gerarCurl(pedido) {
  const partes = ['curl -i'];
  if (pedido.metodo !== 'GET') partes.push(`-X ${pedido.metodo}`);
  partes.push(sh(pedido.url));
  for (const [k, v] of Object.entries(pedido.cabecalhos ?? {})) partes.push(`-H ${sh(`${k}: ${v}`)}`);
  if (temCorpo(pedido)) partes.push(`-d ${sh(pedido.corpo)}`);
  return partes.join(' ');
}
