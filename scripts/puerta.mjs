// Lógica de la puerta del ladrón (plan, sección 6), compartida por el hook de Claude Code
// (scripts/hooks/puerta-ladron.mjs) y los hooks de Git (.githooks/pre-commit y pre-push).
// Bloquea si:
//   - no hay reporte del ladrón en docs/seguridad/ladron-*.md,
//   - al commitear, el reporte más reciente (por nombre) tiene hallazgos críticos, altos o medios,
//     o su huella ("Revisado: <sha256>") no coincide con el código que se commitea,
//   - al subir, algún commit que todavía no está en el remoto no tiene un reporte limpio con su huella.
// El reporte debe tener estas dos líneas (la huella sale de `npm run ladron:huella`):
//   Hallazgos: criticos=0 altos=0 medios=0 bajos=2
//   Revisado: 3f2a...
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { commitsSinSubir, huellaCommit, huellaIndice, huellaPendiente } from './ladron-huella.mjs';

// Devuelve el motivo del bloqueo, o null si puede pasar. Cualquier excepción la trata quien llama: bloquea.
// indice: el hook pre-commit de Git revisa lo preparado (git add), no el disco.
// puntas: el hook pre-push de Git pasa los commits que se suben (de su entrada estándar), no la rama actual.
// remoto: el hook pre-push pasa el remoto destino; solo sus ramas cuentan como ya revisadas (ver commitsSinSubir).
export function revisarPuerta(root, { commit = false, push = false, indice = false, puntas, remoto } = {}) {
  const dir = join(root, 'docs', 'seguridad');
  const leer = (f) => {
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
        .map(leer)
    : [];
  if (reportes.length === 0) return 'no hay reporte del ladrón en docs/seguridad/. Corre al ladrón antes del commit.';

  if (commit) {
    const ultimo = reportes.at(-1);
    if (ultimo.graves === null) return `${ultimo.f} no tiene la línea "Hallazgos: criticos=N altos=N medios=N".`;
    if (ultimo.graves > 0) return `${ultimo.f} tiene hallazgos críticos, altos o medios. Entra el policía.`;
    if (!ultimo.huella) return `${ultimo.f} no tiene la línea "Revisado: <huella>" (npm run ladron:huella).`;
    if ((indice ? huellaIndice(root) : huellaPendiente(root)) !== ultimo.huella)
      return `el código cambió después de ${ultimo.f} (huella distinta). El ladrón tiene que revisar de nuevo.`;
  }

  if (push) {
    const limpias = new Set(reportes.filter((r) => r.graves === 0 && r.huella).map((r) => r.huella));
    for (const rev of commitsSinSubir(root, puntas, remoto)) {
      if (!limpias.has(huellaCommit(root, rev)))
        return `el commit ${rev.slice(0, 7)} no tiene un reporte limpio del ladrón con su huella.`;
    }
  }
  return null;
}

// Subcomandos de git que aparecen en una línea de comandos (Bash o PowerShell).
// Mira cada tramo separado por ; && || | o salto de línea, y también lo que va entre comillas
// (bash -c "git commit", pwsh -Command '...'). Acepta antes de git: & ( . call, variables VAR=x, env y rutas.
export function subcomandosGit(cmd) {
  const textos = [cmd, ...[...cmd.matchAll(/"([^"]*)"|'([^']*)'/g)].map((m) => m[1] ?? m[2])];
  const re =
    /^[\s&(.{]*(?:call\s+)?(?:env\s+)?(?:[A-Za-z_][\w]*=\S*\s+)*(?:\S*[\\/])?git(?:\.exe)?((?:\s+(?:-[cC]\s+\S+|--?[\w-]+(?:=\S+)?))*)\s+([\w-]+)/i;
  return textos
    .flatMap((t) => t.split(/&&|\|\||[;|\n]/))
    .map((seg) => seg.match(re)?.[2]?.toLowerCase())
    .filter(Boolean);
}
