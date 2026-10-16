// Revisa en dist/ que cada página tenga un solo H1 y que los encabezados no salten niveles (S7, S8).
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

function htmlFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return htmlFiles(p);
    return p.endsWith('.html') ? [p] : [];
  });
}

let fallos = 0;
for (const file of htmlFiles('dist')) {
  const html = readFileSync(file, 'utf8');
  const levels = [...html.matchAll(/<h([1-6])[\s>]/gi)].map((m) => Number(m[1]));
  const h1 = levels.filter((l) => l === 1).length;
  if (h1 !== 1) {
    fallos++;
    console.log(`FALLA ${file}: ${h1} H1`);
  }
  for (let i = 1; i < levels.length; i++) {
    if (levels[i] > levels[i - 1] + 1) {
      fallos++;
      console.log(`FALLA ${file}: salta de H${levels[i - 1]} a H${levels[i]}`);
    }
  }
}
console.log(fallos === 0 ? 'Encabezados: un H1 por página y en orden.' : `Encabezados: ${fallos} problema(s).`);
process.exit(fallos === 0 ? 0 : 1);
