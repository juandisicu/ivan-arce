// Pruebas del paso 2 (plan, sección 4): build, un H1, encabezados, enlaces, guiones largos y navegador.
import { execSync } from 'node:child_process';

const steps = [
  ['Build limpio', 'npm run build'],
  ['Un H1 por página y encabezados en orden', 'node scripts/check-h1.mjs'],
  ['Sin guiones largos', 'node scripts/check-dashes.mjs'],
  ['Sin enlaces rotos', 'npm run test:links'],
  ['Navegador: 360 px, video, F2, menú, tema, correo', 'node scripts/e2e-paso2.mjs'],
];

let fallos = 0;
for (const [label, cmd] of steps) {
  console.log(`\n== ${label}`);
  try {
    execSync(cmd, { stdio: 'inherit' });
  } catch {
    fallos++;
  }
}
console.log(fallos === 0 ? '\nPaso 2: todo pasa.' : `\nPaso 2: ${fallos} grupo(s) fallan.`);
process.exit(fallos === 0 ? 0 : 1);
