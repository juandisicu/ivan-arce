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
  const paths = [...lines(git(['diff', '--no-renames', '--name-only', 'HEAD'], root)), ...nuevos];
  // Lo que va a quedar en el commit: archivos del índice y nuevos. Un archivo sacado del índice
  // (git rm --cached) cuenta como borrado aunque siga en el disco, igual que en huellaCommit.
  const enCommit = new Set([...lines(git(['ls-files'], root)), ...nuevos]);
  return calcular(paths, (p) => {
    const f = join(root, p);
    return enCommit.has(p) && existsSync(f) && statSync(f).isFile() ? readFileSync(f) : null;
  });
}

// Lo preparado para el commit (el índice), no el disco: es lo que el hook pre-commit tiene que revisar.
// Si en el disco queda otra versión, el commit guarda la del índice y esa es la que cuenta.
// Da lo mismo que huellaPendiente cuando todo lo cambiado está preparado con git add.
export function huellaIndice(root) {
  const paths = lines(git(['diff', '--cached', '--no-renames', '--name-only', 'HEAD'], root));
  return calcular(paths, (p) => {
    try {
      return git(['cat-file', '-p', `:${p}`], root);
    } catch {
      return null;
    }
  });
}

// Un commit ya hecho (lo que se está por subir): mismos archivos y contenidos que se revisaron antes de ese commit.
export function huellaCommit(root, rev = 'HEAD') {
  const paths = lines(git(['diff', '--no-renames', '--name-only', `${rev}~1`, rev], root));
  return calcular(paths, (p) => {
    try {
      return git(['cat-file', '-p', `${rev}:${p}`], root);
    } catch {
      return null;
    }
  });
}

// Commits alcanzables desde las puntas dadas que todavía no están en el remoto.
// Por defecto la rama actual; el hook pre-push pasa los commits que de verdad se suben y el remoto destino.
// remoto: undefined = cualquier remoto (hook del asistente); null = ninguno, se revisa todo (push a una URL suelta);
// nombre = solo las ramas de ese remoto, así un commit en refs/remotes/<otro>/ no se salta la revisión.
export function commitsSinSubir(root, puntas = ['HEAD'], remoto) {
  if (puntas.length === 0) return [];
  for (const p of puntas) if (!/^(HEAD|[0-9a-f]{40}|[0-9a-f]{64})$/.test(p)) throw new Error(`punta inválida "${p}"`);
  if (remoto === null) return lines(git(['rev-list', ...puntas], root));
  if (remoto === undefined) return lines(git(['rev-list', ...puntas, '--not', '--remotes'], root));
  if (!remotoValido(root, remoto)) throw new Error(`remoto inválido "${remoto}"`);
  return lines(git(['rev-list', ...puntas, '--not', `--remotes=${remoto}`], root));
}

// Nombre de remoto aceptable: sin comodines ni barras, y configurado en este repo.
export function remotoValido(root, remoto) {
  return /^[A-Za-z0-9._-]+$/.test(remoto) && !remoto.startsWith('-') && lines(git(['remote'], root)).includes(remoto);
}

// Lee la entrada estándar del hook pre-push: "<ref local> <sha local> <ref remota> <sha remota>" por línea.
// Devuelve los sha locales que se suben (los borrados de rama, sha de ceros, no suben nada).
export function puntasPrePush(texto) {
  const puntas = [];
  for (const linea of texto.split('\n').map((l) => l.trim()).filter(Boolean)) {
    const partes = linea.split(/\s+/);
    if (partes.length !== 4 || !/^[0-9a-f]{40}([0-9a-f]{24})?$/.test(partes[1])) throw new Error(`línea de pre-push inválida "${linea}"`);
    if (!/^0+$/.test(partes[1])) puntas.push(partes[1]);
  }
  return puntas;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  console.log(`Revisado: ${huellaPendiente(process.cwd())}`);
}
