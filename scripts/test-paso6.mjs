// Pruebas del paso 6 (plan, sección 4): npm audit y secretlint limpios, y el último reporte del ladrón
// con cero críticos, altos o medios y riesgo de 10/100 o menos.
import { readdirSync, readFileSync } from 'node:fs';
import { correr, crearSalida } from './lib/salida.mjs';

const s = crearSalida('Paso 6');
correr(s, 'npm audit sin vulnerabilidades', 'npm audit --audit-level=low');
correr(s, 'secretlint limpio', 'npx secretlint "**/*"');
const rep = readdirSync('docs/seguridad').filter((f) => /^ladron-.*\.md$/.test(f)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).at(-1);
if (!rep) s.mal('no hay reporte del ladrón');
else {
  const t = readFileSync(`docs/seguridad/${rep}`, 'utf8');
  const [c, a, m] = (t.match(/criticos=(\d+)\s+altos=(\d+)\s+medios=(\d+)/) ?? []).slice(1).map(Number);
  const riesgo = Number(t.match(/Riesgo:\s*(\d+)\/100/)?.[1] ?? 999);
  c + a + m === 0 ? s.ok(`${rep}: cero críticos, altos y medios`) : s.mal(`${rep}: ${c} críticos, ${a} altos, ${m} medios`);
  riesgo <= 10 ? s.ok(`${rep}: riesgo ${riesgo}/100`) : s.mal(`${rep}: riesgo ${riesgo}/100 (máximo 10)`);
}
s.fin();
