// Puerta del ladrón (plan, sección 6). Hook PreToolUse de Claude Code sobre Bash y PowerShell.
// Bloquea `git commit` y `git push` si:
//   - no hay reporte del ladrón en docs/seguridad/ladron-*.md,
//   - el reporte más reciente (por nombre) tiene hallazgos críticos, altos o medios, o
//   - su huella ("Revisado: <sha256>") no coincide con el código que se commitea o se sube.
// El reporte debe tener estas dos líneas (la huella sale de `npm run ladron:huella`):
//   Hallazgos: criticos=0 altos=0 medios=0 bajos=2
//   Revisado: 3f2a...
// Al subir se revisa cada commit que todavía no está en el remoto.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { commitsSinSubir, huellaCommit, huellaPendiente } from '../ladron-huella.mjs';

const input = JSON.parse(readFileSync(0, 'utf8') || '{}');
const cmd = input?.tool_input?.command ?? '';
// Solo cuenta si "commit" o "push" es el subcomando de git (no "pre-commit" ni `git log --grep commit`), N11.
const subcomandos = cmd
  .split(/&&|\|\||[;|\n]/)
  .map((seg) => seg.trim().match(/^(?:\S+=\S*\s+)*git((?:\s+(?:-[cC]\s+\S+|--?[\w-]+(?:=\S+)?))*)\s+([\w-]+)/)?.[2])
  .filter(Boolean);
const esCommit = subcomandos.includes('commit');
const esPush = subcomandos.includes('push');
if (!esCommit && !esPush) process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
const dir = join(root, 'docs', 'seguridad');
const bloquear = (msg) => {
  console.error(`Puerta del ladrón: ${msg}`);
  process.exit(2);
};

const leerReporte = (f) => {
  const texto = readFileSync(join(dir, f), 'utf8');
  const m = texto.match(/Hallazgos:\s*criticos=(\d+)\s+altos=(\d+)\s+medios=(\d+)/i);
  return {
    f,
    graves: m ? m.slice(1).map(Number).reduce((a, b) => a + b, 0) : null,
    huella: texto.match(/Revisado:\s*([a-f0-9]{64})/i)?.[1],
  };
};
const reportes = existsSync(dir)
  ? readdirSync(dir)
      .filter((f) => /^ladron-.*\.md$/.test(f))
      .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
      .map(leerReporte)
  : [];
if (reportes.length === 0) bloquear('no hay reporte del ladrón en docs/seguridad/. Corre al ladrón antes del commit.');

if (esCommit) {
  // El más reciente por nombre (ladron-AAAA-MM-DD-vN.md) tiene que estar limpio y coincidir con lo que se commitea.
  const ultimo = reportes.at(-1);
  if (ultimo.graves === null) bloquear(`${ultimo.f} no tiene la línea "Hallazgos: criticos=N altos=N medios=N".`);
  if (ultimo.graves > 0) bloquear(`${ultimo.f} tiene hallazgos críticos, altos o medios. Entra el policía.`);
  if (!ultimo.huella) bloquear(`${ultimo.f} no tiene la línea "Revisado: <huella>" (npm run ladron:huella).`);
  if (huellaPendiente(root) !== ultimo.huella)
    bloquear(`el código cambió después de ${ultimo.f} (huella distinta). El ladrón tiene que revisar de nuevo.`);
}

if (esPush) {
  // Cada commit sin subir tiene que tener un reporte limpio con su huella, no solo el último (N11).
  const limpias = new Set(reportes.filter((r) => r.graves === 0 && r.huella).map((r) => r.huella));
  for (const rev of commitsSinSubir(root)) {
    if (!limpias.has(huellaCommit(root, rev)))
      bloquear(`el commit ${rev.slice(0, 7)} no tiene un reporte limpio del ladrón con su huella.`);
  }
}

process.exit(0);
