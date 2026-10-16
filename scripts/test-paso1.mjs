// Pruebas del paso 1 (plan de implementación, sección 4).
// Uso: npm run test:paso1                      (local: build, check, rutas, cabeceras en netlify.toml)
//      npm run test:paso1 -- https://xxxx.netlify.app   (además prueba la vista previa en vivo)
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const ROUTES = { '/': 'index.html', '/work/': 'work/index.html', '/about/': 'about/index.html', '/contact/': 'contact/index.html' };
const HEADERS = [
  'strict-transport-security',
  'content-security-policy',
  'x-frame-options',
  'x-content-type-options',
  'referrer-policy',
  'permissions-policy',
];

let fallos = 0;
const ok = (msg) => console.log(`  ok   ${msg}`);
const mal = (msg) => {
  fallos++;
  console.log(`  FALLA ${msg}`);
};

function run(label, cmd) {
  try {
    execSync(cmd, { stdio: 'pipe' });
    ok(label);
  } catch (e) {
    mal(`${label}\n${e.stdout?.toString().slice(-2000) ?? ''}${e.stderr?.toString().slice(-2000) ?? ''}`);
  }
}

console.log('Paso 1: build y tipos');
run('astro check sin errores', 'npx astro check');
run('npm run build sin errores', 'npm run build');

console.log('Paso 1: rutas en dist/');
for (const [route, file] of Object.entries(ROUTES)) {
  existsSync(`dist/${file}`) ? ok(`${route} existe`) : mal(`${route} no existe (dist/${file})`);
}
existsSync('dist/404.html') ? ok('404 existe') : mal('404 no existe');

console.log('Paso 1: cabeceras en netlify.toml');
const toml = readFileSync('netlify.toml', 'utf8').toLowerCase();
for (const h of HEADERS) toml.includes(h) ? ok(h) : mal(`falta ${h}`);

const preview = process.argv[2] || process.env.PREVIEW_URL;
if (preview) {
  console.log(`Paso 1: vista previa en vivo (${preview})`);
  for (const route of Object.keys(ROUTES)) {
    const res = await fetch(new URL(route, preview), { redirect: 'manual' });
    res.status === 200 ? ok(`${route} responde 200`) : mal(`${route} responde ${res.status}`);
    if (route === '/') {
      for (const h of HEADERS) res.headers.get(h) ? ok(`cabecera ${h}`) : mal(`sin cabecera ${h}`);
    }
  }
  const missing = await fetch(new URL('/no-existe-xyz/', preview));
  missing.status === 404 ? ok('ruta inexistente responde 404') : mal(`ruta inexistente responde ${missing.status}`);
} else {
  console.log('  (sin URL de vista previa: se salta la prueba en vivo)');
}

console.log(fallos === 0 ? '\nPaso 1: todo pasa.' : `\nPaso 1: ${fallos} prueba(s) fallan.`);
process.exit(fallos === 0 ? 0 : 1);
