import { execSync } from 'node:child_process';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

// Salida común de las pruebas: "ok" o "FALLA", y el resumen al final.
export function crearSalida(nombre) {
  let fallos = 0;
  return {
    ok: (m) => console.log(`  ok   ${m}`),
    mal: (m) => {
      fallos++;
      console.log(`  FALLA ${m}`);
    },
    titulo: (m) => console.log(`\n${nombre}: ${m}`),
    fin() {
      console.log(fallos === 0 ? `\n${nombre}: todo pasa.` : `\n${nombre}: ${fallos} prueba(s) fallan.`);
      process.exit(fallos === 0 ? 0 : 1);
    },
    get fallos() {
      return fallos;
    },
  };
}

// Corre un comando y lo cuenta como prueba.
export function correr(salida, label, cmd, { mostrar = false } = {}) {
  try {
    execSync(cmd, { stdio: mostrar ? 'inherit' : 'pipe' });
    salida.ok(label);
    return true;
  } catch (e) {
    const txt = `${e.stdout?.toString() ?? ''}${e.stderr?.toString() ?? ''}`.trim().split('\n').slice(-15).join('\n');
    salida.mal(`${label}${txt ? `\n${txt}` : ''}`);
    return false;
  }
}

// Archivos HTML de dist/.
export function htmlFiles(dir = 'dist') {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return htmlFiles(p);
    return p.endsWith('.html') ? [p] : [];
  });
}
