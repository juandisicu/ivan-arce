// Busca guiones largos (—) en el texto del sitio (D16). Revisa src/ y dist/.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const EXT = /\.(astro|md|mdx|ts|html)$/;
function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return files(p);
    return EXT.test(p) ? [p] : [];
  });
}

let fallos = 0;
for (const file of [...files('src'), ...files('dist')]) {
  readFileSync(file, 'utf8')
    .split('\n')
    .forEach((line, i) => {
      if (line.includes('—')) {
        fallos++;
        console.log(`FALLA ${file}:${i + 1}: ${line.trim().slice(0, 120)}`);
      }
    });
}
console.log(fallos === 0 ? 'Sin guiones largos.' : `${fallos} línea(s) con guion largo.`);
process.exit(fallos === 0 ? 0 : 1);
