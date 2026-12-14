// Puerta del ladrón desde los hooks de Git: `node scripts/hooks/puerta-git.mjs commit|push`.
// Corre en cualquier commit o push (terminal, VS Code o el asistente), no solo en sesiones del asistente.
// Falla cerrado: cualquier error bloquea.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { puntasPrePush, remotoValido } from '../ladron-huella.mjs';
import { revisarPuerta } from '../puerta.mjs';

const modo = process.argv[2];
let motivo = null;
try {
  if (modo !== 'commit' && modo !== 'push') throw new Error(`modo desconocido "${modo}"`);
  const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
  // pre-push: Git manda por la entrada estándar lo que se sube; se revisa eso, no la rama actual
  // (así `git push origin otra-rama` o `git push origin x:main` no se saltan la puerta).
  // Git pasa el remoto como primer argumento del hook: solo las ramas de ese remoto cuentan como ya subidas.
  // Si es una URL suelta o un nombre raro, no se descuenta nada y se revisa todo (falla cerrado).
  if (modo === 'push') {
    const arg = process.argv[3] ?? '';
    const remoto = remotoValido(root, arg) ? arg : null;
    motivo = revisarPuerta(root, { push: true, puntas: puntasPrePush(readFileSync(0, 'utf8')), remoto });
  } else {
    motivo = revisarPuerta(root, { commit: true, indice: true });
  }
} catch (e) {
  motivo = `error al revisar (${e?.message ?? e}); se bloquea por seguridad.`;
}

if (motivo) {
  console.error(`Puerta del ladrón: ${motivo}`);
  process.exit(1);
}
