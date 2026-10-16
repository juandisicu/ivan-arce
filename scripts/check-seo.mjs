// SEO del paso 5 (plan, sección 4) sobre dist/: sitemap, robots, llms.txt, canonical, títulos y descripciones
// únicos, og:image por página y schema JSON-LD que se pueda leer. Construir antes con CONTEXT=production.
import { existsSync, readFileSync } from 'node:fs';
import { crearSalida, htmlFiles } from './lib/salida.mjs';

const s = crearSalida('SEO');
const SITE = readFileSync('src/config.ts', 'utf8').match(/SITE_URL = '([^']+)'/)?.[1];

s.titulo('archivos');
for (const f of ['sitemap-index.xml', 'robots.txt', 'llms.txt']) {
  existsSync(`dist/${f}`) ? s.ok(`dist/${f}`) : s.mal(`falta dist/${f}`);
}
if (existsSync('dist/robots.txt')) {
  const robots = readFileSync('dist/robots.txt', 'utf8');
  /Sitemap:\s*https:\/\//i.test(robots) ? s.ok('robots.txt enlaza el sitemap') : s.mal('robots.txt no enlaza el sitemap');
  !/Disallow:\s*\/\s*$/m.test(robots) ? s.ok('robots.txt no bloquea el sitio') : s.mal('robots.txt bloquea todo el sitio');
}

s.titulo('cada página');
const titulos = new Map();
const descripciones = new Map();
for (const file of htmlFiles()) {
  const html = readFileSync(file, 'utf8');
  const es404 = file.endsWith('404.html');
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1];
  const desc = html.match(/<meta name="description" content="([^"]*)"/)?.[1];
  const canonical = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
  const og = html.match(/<meta property="og:image" content="([^"]*)"/)?.[1];
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  const prob = [];
  if (!title) prob.push('sin <title>');
  if (!desc) prob.push('sin descripción');
  if (/noindex/.test(html) && !es404) prob.push('tiene noindex (construir con CONTEXT=production)');
  if (!es404 && !canonical?.startsWith(`${SITE}/`)) prob.push(`canonical ${canonical ?? 'ausente'}`);
  if (!es404 && !og) prob.push('sin og:image');
  if (!es404 && ld.length === 0) prob.push('sin schema JSON-LD');
  for (const [, json] of ld) {
    try {
      const data = JSON.parse(json);
      if (!String(data['@context'] ?? '').includes('schema.org')) prob.push('JSON-LD sin @context schema.org');
    } catch {
      prob.push('JSON-LD que no se puede leer');
    }
  }
  if (title) titulos.set(title, [...(titulos.get(title) ?? []), file]);
  if (desc) descripciones.set(desc, [...(descripciones.get(desc) ?? []), file]);
  prob.length === 0 ? s.ok(file) : s.mal(`${file}: ${prob.join('; ')}`);
}

s.titulo('únicos');
for (const [tipo, mapa] of [
  ['título', titulos],
  ['descripción', descripciones],
]) {
  const rep = [...mapa].filter(([, fs]) => fs.length > 1);
  rep.length === 0 ? s.ok(`cada ${tipo} es único`) : rep.forEach(([t, fs]) => s.mal(`${tipo} repetido "${t}": ${fs.join(', ')}`));
}
s.fin();
