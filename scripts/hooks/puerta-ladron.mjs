// Puerta del ladrón como hook PreToolUse del asistente sobre Bash y PowerShell (plan, sección 6).
// Solo carga cuando la sesión del asistente está abierta en esta carpeta; los hooks de Git
// (.githooks/pre-commit y pre-push) aplican la misma puerta en cualquier caso.
// Falla cerrado: cualquier error bloquea (exit 2), nunca deja pasar.
import { readFileSync } from 'node:fs';
import { revisarPuerta, subcomandosGit } from '../puerta.mjs';

let motivo = null;
try {
  const input = JSON.parse(readFileSync(0, 'utf8') || '{}');
  const subs = subcomandosGit(input?.tool_input?.command ?? '');
  const commit = subs.includes('commit');
  const push = subs.includes('push');
  if (commit || push) {
    const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
    motivo = revisarPuerta(root, { commit, push });
  }
} catch (e) {
  motivo = `error al revisar (${e?.message ?? e}); se bloquea por seguridad.`;
}

if (motivo) {
  console.error(`Puerta del ladrón: ${motivo}`);
  process.exit(2);
}
process.exit(0);
