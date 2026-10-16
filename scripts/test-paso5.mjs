// Pruebas del paso 5 (plan, sección 4): SEO sobre un build de producción y Lighthouse SEO 100.
// Al final vuelve a construir sin CONTEXT=production, para que una vista previa no salga sin noindex.
import { correr, crearSalida } from './lib/salida.mjs';

const s = crearSalida('Paso 5');
const prod = process.platform === 'win32' ? 'set CONTEXT=production&& npm run build' : 'CONTEXT=production npm run build';
correr(s, 'Build de producción', prod);
correr(s, 'Sitemap, robots, llms.txt, canonical, títulos, descripciones, og:image y schema', 'node scripts/check-seo.mjs', { mostrar: true });
correr(s, 'Lighthouse SEO 100 (y 90+ en lo demás)', 'node scripts/lighthouse.mjs --min 90 --seo 100', { mostrar: true });
correr(s, 'Build normal de vuelta (con noindex)', 'npm run build');
console.log('\nFalta a mano: pasar el JSON-LD de una página por https://validator.schema.org/.');
s.fin();
