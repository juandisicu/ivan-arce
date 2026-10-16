// Pruebas del paso 7 (plan, sección 4) sobre producción: pruebas 1, 2 y 5 en vivo, enlaces (también los
// externos) y Lighthouse. Uso: npm run test:paso7 -- https://dominio-final
import { correr, crearSalida } from './lib/salida.mjs';

const url = process.argv[2];
const s = crearSalida('Paso 7');
if (!url) {
  s.mal('falta la URL de producción: npm run test:paso7 -- https://...');
  s.fin();
}
const env = (vars, cmd) =>
  process.platform === 'win32'
    ? `${Object.entries(vars).map(([k, v]) => `set ${k}=${v}&&`).join(' ')} ${cmd}`
    : `${Object.entries(vars).map(([k, v]) => `${k}=${v}`).join(' ')} ${cmd}`;
correr(s, 'Rutas, cabeceras, https y sin noindex', env({ PRODUCCION: 1 }, `node scripts/test-paso1.mjs ${url}`), { mostrar: true });
correr(s, 'Navegador del paso 2 en producción', env({ E2E_BASE: url }, 'node scripts/e2e-paso2.mjs'), { mostrar: true });
correr(s, 'Enlaces, también externos', `npx linkinator ${url} --recurse`, { mostrar: true });
correr(s, 'Lighthouse en producción', `node scripts/lighthouse.mjs --base ${url} --min 90 --seo 100`, { mostrar: true });
for (const f of ['sitemap-index.xml', 'robots.txt', 'llms.txt']) {
  const res = await fetch(new URL(f, url)).catch(() => null);
  res?.status === 200 ? s.ok(`/${f} responde 200`) : s.mal(`/${f} responde ${res?.status ?? 'sin conexión'}`);
}
console.log(`
Falta a mano, en un celular real:
  - F3: el teclado no tapa nada en Contact ni el menú abierto.
  - F5: volver desde un proyecto deja la lista de Work en la misma posición y filtro.
  - "Write to Ivan" abre el correo del celular con el asunto "Project inquiry".`);
s.fin();
