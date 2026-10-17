// Huella del código que revisa el ladrón (plan, sección 6).
// Es un sha256 de cada archivo cambiado (ruta + contenido), sin docs/seguridad/ (donde va el propio reporte). La puerta la recalcula:
// si el código cambió después del reporte, la huella no coincide, aunque se toque el reporte.
//
// Uso: npm run ladron:huella   (imprime la huella de los cambios sin commit, para el reporte)
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// execFileSync con argumentos separados: un nombre de archivo raro no se interpreta como comando.
const git = (args, cwd) => execFileSync('git', args, { cwd, encoding: 'buffer', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
const lines = (buf) => buf.toString('utf8').split('\n').map((l) => l.trim()).filter(Boolean);
const fuera = (p) => p.startsWith('docs/seguridad/');
// Mismo resultado con LF o CRLF (Git en Windows convierte los finales de línea).
const norm = (buf) => Buffer.from(buf.toString('latin1').replace(/\r\n/g, '\n'), 'latin1');

function calcular(paths, leer) {
  const h = createHash('sha256');
  for (const p of [...new Set(paths)].filter((p) => !fuera(p)).sort()) {
    const contenido = leer(p);
    const c = contenido === null ? 'BORRADO' : createHash('sha256').update(norm(contenido)).digest('hex');
    h.update(`${p}\0${c}\n`);
  }
  return h.digest('hex');
}

// Cambios sin commit (lo que se está por commitear): archivos distintos de HEAD más los nuevos.
export function huellaPendiente(root) {
  const nuevos = lines(git(['ls-files', '--others', '--exclude-standard'], root));
  const paths = [...lines(git(['diff', '--name-only', 'HEAD'], root)), ...nuevos];
  // Lo que va a quedar en el commit: archivos del índice y nuevos. Un archivo sacado del índice
  // (git rm --cached) cuenta como borrado aunque siga en el disco, igual que en huellaCommit.
  const enCommit = new Set([...lines(git(['ls-files'], root)), ...nuevos]);
  return calcular(paths, (p) => {
    const f = join(root, p);
    return enCommit.has(p) && existsSync(f) && statSync(f).isFile() ? readFileSync(f) : null;
  });
}

// Un commit ya hecho (lo que se está por subir): mismos archivos y contenidos que se revisaron antes de ese commit.
export function huellaCommit(root, rev = 'HEAD') {
  const paths = lines(git(['diff', '--name-only', `${rev}~1`, rev], root));
  return calcular(paths, (p) => {
    try {
      return git(['cat-file', '-p', `${rev}:${p}`], root);
    } catch {
      return null;
    }
  });
}

// Commits que todavía no están en ningún remoto.
export function commitsSinSubir(root) {
  return lines(git(['rev-list', 'HEAD', '--not', '--remotes'], root));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  console.log(`Revisado: ${huellaPendiente(process.cwd())}`);
}
