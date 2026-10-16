// Puerta del ladrón (plan, sección 6). Hook PreToolUse de Claude Code sobre Bash.
// Bloquea `git commit` y `git push` si:
//   - no hay reporte del ladrón en docs/seguridad/ladron-*.md,
//   - el reporte es más viejo que el último archivo cambiado (solo en commit), o
//   - el reporte tiene hallazgos críticos, altos o medios.
// El reporte debe tener una línea así:  Hallazgos: criticos=0 altos=0 medios=0 bajos=2
import { execSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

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

const reportes = existsSync(dir)
  ? readdirSync(dir)
      .filter((f) => /^ladron-.*\.md$/.test(f))
      .map((f) => ({ f, t: statSync(join(dir, f)).mtimeMs }))
      .sort((a, b) => b.t - a.t)
  : [];
if (reportes.length === 0) bloquear('no hay reporte del ladrón en docs/seguridad/. Corre al ladrón antes del commit.');

const ultimo = reportes[0];
const texto = readFileSync(join(dir, ultimo.f), 'utf8');
const m = texto.match(/Hallazgos:\s*criticos=(\d+)\s+altos=(\d+)\s+medios=(\d+)/i);
if (!m) bloquear(`${ultimo.f} no tiene la línea "Hallazgos: criticos=N altos=N medios=N".`);
const [c, a, me] = m.slice(1).map(Number);
if (c + a + me > 0) bloquear(`${ultimo.f} tiene ${c} críticos, ${a} altos y ${me} medios. Entra el policía.`);

if (esCommit) {
  const cambiados = execSync('git status --porcelain --untracked-files=all', { cwd: root, encoding: 'utf8' })
    .split('\n')
    .map((l) => l.slice(3).trim().replace(/^"|"$/g, ''))
    .filter((p) => p && !p.startsWith('docs/seguridad/') && !p.startsWith('docs/capturas/'))
    .map((p) => join(root, p))
    .filter((p) => existsSync(p) && statSync(p).isFile());
  const masNuevo = Math.max(0, ...cambiados.map((p) => statSync(p).mtimeMs));
  if (masNuevo > ultimo.t) bloquear(`hay cambios más nuevos que ${ultimo.f}. El ladrón tiene que revisar de nuevo.`);
}

process.exit(0);
