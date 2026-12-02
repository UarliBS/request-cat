import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Vários testes leem o código-fonte e esperam fim de linha LF. No Windows, com
// core.autocrlf=true, o Git trocaria por CRLF na cópia local e esses testes
// falhariam só ali. O .gitattributes fixa LF em qualquer máquina.
test('.gitattributes fixa fim de linha LF para os arquivos de texto', () => {
  const atributos = readFileSync(new URL('../.gitattributes', import.meta.url), 'utf8');
  assert.match(atributos, /^\*\s+text=auto\s+eol=lf\s*$/m);
});
