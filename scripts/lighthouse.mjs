// Lighthouse en móvil y escritorio (plan, sección 4: pasos 3, 5 y 7).
// Uso: node scripts/lighthouse.mjs [--base URL] [--min 90] [--seo 100] [ruta ...]
// Sin --base levanta `astro preview` sobre dist/. Navegador: el de scripts/lib/navegador.mjs.
import { mkdirSync, writeFileSync } from 'node:fs';
import lighthouse from 'lighthouse';
import desktopConfig from 'lighthouse/core/config/desktop-config.js';
import { abrirNavegador, levantarPreview } from './lib/navegador.mjs';
import { crearSalida } from './lib/salida.mjs';

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(name);
  if (i === -1) return def;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
};
const remote = opt('--base', null);
const MIN = Number(opt('--min', 90));
const SEO = Number(opt('--seo', MIN));
const rutas = args.length ? args : ['/', '/work/', '/work/todo-example-short/', '/about/', '/contact/'];

const s = crearSalida('Lighthouse');
const preview = remote ? null : levantarPreview(4330);
let base = remote?.replace(/\/$/, '');
// Mismo navegador que el resto de las pruebas, con un puerto de depuración para Lighthouse.
const PUERTO = 9333;
const browser = await abrirNavegador({ args: [`--remote-debugging-port=${PUERTO}`] });
mkdirSync('docs/lighthouse', { recursive: true });
try {
  if (preview) await preview.listo();
  base ||= preview.base;
  for (const [modo, config] of [
    ['móvil', undefined],
    ['escritorio', desktopConfig],
  ]) {
    s.titulo(`${modo} (mínimo ${MIN}, SEO ${SEO})`);
    for (const ruta of rutas) {
      const r = await lighthouse(base + ruta, { port: PUERTO, output: 'json', logLevel: 'error' }, config);
      const cats = r.lhr.categories;
      const notas = Object.fromEntries(Object.entries(cats).map(([k, v]) => [k, Math.round((v.score ?? 0) * 100)]));
      const bajas = Object.entries(notas).filter(([k, v]) => v < (k === 'seo' ? SEO : MIN));
      const resumen = `${ruta}  rendimiento ${notas.performance}, accesibilidad ${notas.accessibility}, prácticas ${notas['best-practices']}, SEO ${notas.seo}`;
      bajas.length === 0 ? s.ok(resumen) : s.mal(resumen);
      const nombre = `${modo === 'móvil' ? 'movil' : 'escritorio'}${ruta.replace(/\//g, '_') || '_'}.json`;
      writeFileSync(`docs/lighthouse/${nombre}`, JSON.stringify(notas, null, 2));
    }
  }
} catch (e) {
  s.mal(String(e));
} finally {
  await browser.close();
  preview?.parar();
}
s.fin();
