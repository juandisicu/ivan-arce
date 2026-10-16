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

// Valores mínimos de las cabeceras (B4 del supervisor), revisados en netlify.toml y en vivo.
function revisarValores(get, donde) {
  const csp = get('content-security-policy') ?? '';
  !/unsafe-inline|unsafe-eval/.test(csp) ? ok(`${donde}: CSP sin unsafe-inline ni unsafe-eval`) : mal(`${donde}: CSP con unsafe-*`);
  /frame-ancestors 'none'/.test(csp) ? ok(`${donde}: CSP con frame-ancestors 'none'`) : mal(`${donde}: CSP sin frame-ancestors 'none'`);
  const maxAge = Number((get('strict-transport-security') ?? '').match(/max-age=(\d+)/)?.[1] ?? 0);
  maxAge >= 31536000 ? ok(`${donde}: HSTS de al menos 1 año`) : mal(`${donde}: HSTS de ${maxAge} s`);
  get('x-content-type-options') === 'nosniff' ? ok(`${donde}: nosniff`) : mal(`${donde}: sin nosniff`);
  /same-origin/.test(get('cross-origin-opener-policy') ?? '') ? ok(`${donde}: COOP same-origin`) : mal(`${donde}: sin COOP`);
}
const tomlValor = (name) =>
  readFileSync('netlify.toml', 'utf8').match(new RegExp(`^\\s*${name}\\s*=\\s*"([^"]*)"`, 'im'))?.[1];
revisarValores(tomlValor, 'netlify.toml');

const preview = process.argv[2] || process.env.PREVIEW_URL;
if (preview) {
  console.log(`Paso 1: vista previa en vivo (${preview})`);
  try {
    for (const route of Object.keys(ROUTES)) {
      const res = await fetch(new URL(route, preview), { redirect: 'manual' });
      res.status === 200 ? ok(`${route} responde 200`) : mal(`${route} responde ${res.status}`);
      if (route === '/') {
        for (const h of HEADERS) res.headers.get(h) ? ok(`cabecera ${h}`) : mal(`sin cabecera ${h}`);
        revisarValores((h) => res.headers.get(h), 'en vivo');
        // Las vistas previas no se indexan (TRD sección 5); producción sí (PRODUCCION=1, paso 7).
        const html = await res.text();
        const noindex = /<meta name="robots" content="noindex/.test(html) || /noindex/.test(res.headers.get('x-robots-tag') ?? '');
        if (process.env.PRODUCCION) noindex ? mal('producción tiene noindex') : ok('producción se puede indexar');
        else {
          /<meta name="robots" content="noindex/.test(html) ? ok('noindex en el HTML') : mal('falta <meta name="robots" content="noindex"> en el HTML');
          /noindex/.test(res.headers.get('x-robots-tag') ?? '') ? ok('cabecera X-Robots-Tag: noindex') : mal('sin cabecera X-Robots-Tag: noindex');
        }
      }
    }
    const missing = await fetch(new URL('/no-existe-xyz/', preview));
    missing.status === 404 ? ok('ruta inexistente responde 404') : mal(`ruta inexistente responde ${missing.status}`);
    const http = await fetch(preview.replace(/^https:/, 'http:'), { redirect: 'manual' });
    [301, 308].includes(http.status) && (http.headers.get('location') ?? '').startsWith('https://')
      ? ok(`http redirige a https (${http.status})`)
      : mal(`http no redirige a https (${http.status})`);
  } catch (e) {
    // Sin red o URL mal escrita: cuenta como falla con un mensaje claro (B3).
    mal(`no pude llegar a la vista previa: ${e.cause?.code ?? e.message}`);
  }
} else {
  console.log('  (sin URL de vista previa: se salta la prueba en vivo)');
}

console.log(fallos === 0 ? '\nPaso 1: todo pasa.' : `\nPaso 1: ${fallos} prueba(s) fallan.`);
process.exit(fallos === 0 ? 0 : 1);
