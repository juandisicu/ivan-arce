// Puerta del ladrón desde los hooks de Git: `node scripts/hooks/puerta-git.mjs commit|push`.
// Corre en cualquier commit o push (terminal, VS Code o Claude), no solo en sesiones de Claude.
// Falla cerrado: cualquier error bloquea.
import { execFileSync } from 'node:child_process';
import { revisarPuerta } from '../puerta.mjs';

const modo = process.argv[2];
let motivo = null;
try {
  if (modo !== 'commit' && modo !== 'push') throw new Error(`modo desconocido "${modo}"`);
  const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
  motivo = revisarPuerta(root, { [modo]: true });
} catch (e) {
  motivo = `error al revisar (${e?.message ?? e}); se bloquea por seguridad.`;
}

if (motivo) {
  console.error(`Puerta del ladrón: ${motivo}`);
  process.exit(1);
}
