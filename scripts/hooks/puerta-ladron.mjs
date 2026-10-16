// Puerta del ladrón (plan, sección 6). Hook PreToolUse de Claude Code sobre Bash y PowerShell.
// Bloquea `git commit` y `git push` si:
//   - no hay reporte del ladrón en docs/seguridad/ladron-*.md,
//   - el reporte más reciente (por nombre) tiene hallazgos críticos, altos o medios, o
//   - su huella ("Revisado: <sha256>") no coincide con el código que se commitea o se sube.
// El reporte debe tener estas dos líneas (la huella sale de `npm run ladron:huella`):
//   Hallazgos: criticos=0 altos=0 medios=0 bajos=2
//   Revisado: 3f2a...
// Cada commit pasa por esta puerta; al subir se revisa el último commit.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { huellaPendiente, huellaUltimoCommit } from '../ladron-huella.mjs';

const input = JSON.parse(readFileSync(0, 'utf8') || '{}');
const cmd = input?.tool_input?.command ?? '';
const esCommit = /\bgit\b[^|;&]*\bcommit\b/.test(cmd);
const esPush = /\bgit\b[^|;&]*\bpush\b/.test(cmd);
if (!esCommit && !esPush) process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
const dir = join(root, 'docs', 'seguridad');
const bloquear = (msg) => {
  console.error(`Puerta del ladrón: ${msg}`);
  process.exit(2);
};

// El más reciente por nombre (ladron-AAAA-MM-DD-vN.md), no por fecha de archivo.
const reportes = existsSync(dir)
  ? readdirSync(dir)
      .filter((f) => /^ladron-.*\.md$/.test(f))
      .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
  : [];
if (reportes.length === 0) bloquear('no hay reporte del ladrón en docs/seguridad/. Corre al ladrón antes del commit.');

const ultimo = reportes.at(-1);
const texto = readFileSync(join(dir, ultimo), 'utf8');
const m = texto.match(/Hallazgos:\s*criticos=(\d+)\s+altos=(\d+)\s+medios=(\d+)/i);
if (!m) bloquear(`${ultimo} no tiene la línea "Hallazgos: criticos=N altos=N medios=N".`);
const [c, a, me] = m.slice(1).map(Number);
if (c + a + me > 0) bloquear(`${ultimo} tiene ${c} críticos, ${a} altos y ${me} medios. Entra el policía.`);

const revisado = texto.match(/Revisado:\s*([a-f0-9]{64})/i)?.[1];
if (!revisado) bloquear(`${ultimo} no tiene la línea "Revisado: <huella>" (npm run ladron:huella).`);

const actual = esCommit ? huellaPendiente(root) : huellaUltimoCommit(root);
if (actual !== revisado) {
  bloquear(
    esCommit
      ? `el código cambió después de ${ultimo} (huella distinta). El ladrón tiene que revisar de nuevo.`
      : `el último commit no es el código que revisó ${ultimo} (huella distinta).`,
  );
}

process.exit(0);
