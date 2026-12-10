// Regressão da camada visual C3 (10/12/2026).
//
// Prova que o C3 é só aparência: o build atual SEM o bloco de css/c3.css tem
// de ser byte a byte igual à versão de referência (a publicada antes do C3,
// ou qualquer build anterior que se queira comparar). Assim fica provado que
// o JavaScript, os dados, a autenticação, a ligação ao Supabase e a impressão
// não mudaram. Verifica também as regras da própria camada.
//
// Uso (na pasta do repositório, depois de `node build-hosted.js`):
//   node testes/c3_build_identico.js <referencia.html>
// Exemplo: node testes/c3_build_identico.js "$(git show <commit>:docs/index.html > /tmp/ref.html; echo /tmp/ref.html)"
const fs = require('fs');
const path = require('path');

const raiz = path.join(__dirname, '..');
const ref = process.argv[2];
if (!ref) { console.error('Indica o ficheiro de referência (index.html anterior ao C3).'); process.exit(2); }

const build = fs.readFileSync(path.join(raiz, 'dist-hosted', 'index.html'), 'utf8');
const c3 = fs.readFileSync(path.join(raiz, 'css', 'c3.css'), 'utf8');
const referencia = fs.readFileSync(ref, 'utf8');
let falhas = 0;
const ok = (cond, msg) => { console.log((cond ? 'OK    ' : 'FALHA ') + msg); if (!cond) falhas++; };

// 1. O bloco C3 aparece uma só vez, no sítio da linha <link> do template.
const bloco = '  <style>\n' + c3 + '\n</style>\n';
const n = build.split(bloco).length - 1;
ok(n === 1, 'o bloco de css/c3.css está embutido uma vez no build (' + n + ')');

// 2. Sem esse bloco, o build é igual à referência, byte a byte.
const semC3 = build.replace(bloco, '');
ok(semC3 === referencia, 'build sem o C3 = referência, byte a byte (' + semC3.length + ' / ' + referencia.length + ' caracteres)');

// 3. Regras da camada.
ok(!/<\/style/i.test(c3), 'css/c3.css não contém a etiqueta de fecho de style');
ok(!/#CBBFA2/i.test(c3.replace(/\/\*[\s\S]*?\*\//g, '')), 'o bege institucional não é repetido fora dos comentários (usa var(--brand-bege))');
ok(!/url\(\s*['"]?(https?:)?\/\//i.test(c3), 'nenhum pedido externo (fontes ou imagens) em css/c3.css');
ok(!/src:\s*url/i.test(c3), 'fontes só por local(), nenhum ficheiro de fonte alojado');

// Tudo o que muda o aspeto está dentro de @media screen (fora dele só os @font-face e comentários).
const semComentarios = c3.replace(/\/\*[\s\S]*?\*\//g, '');
const i = semComentarios.indexOf('@media screen');
const antes = semComentarios.slice(0, i).replace(/@font-face\s*\{[^}]*\}/g, '').trim();
ok(i >= 0 && antes === '', 'fora de @media screen só há @font-face (a impressão não muda)');
let prof = 0, fim = -1;
for (let k = semComentarios.indexOf('{', i); k < semComentarios.length; k++) {
  if (semComentarios[k] === '{') prof++;
  else if (semComentarios[k] === '}') { prof--; if (prof === 0) { fim = k; break; } }
}
ok(fim > 0 && semComentarios.slice(fim + 1).trim() === '', 'o bloco @media screen fecha no fim do ficheiro (nada fica de fora)');

// 4. Nenhuma credencial na camada.
ok(!/(sb_secret|sb_publishable|service_role|eyJhbGci)/i.test(c3), 'sem credenciais em css/c3.css');

console.log(falhas ? '\n' + falhas + ' falha(s).' : '\nTudo OK.');
process.exit(falhas ? 1 : 0);
