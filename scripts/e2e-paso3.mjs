// Pruebas de navegador del paso 3: F4 (cambiar de tema con un video abierto) y capturas a 360 y 1440 px
// en Night y Parchment, que se guardan en docs/capturas/paso3/ para la revisión visual.
import { mkdirSync } from 'node:fs';
import { abrirNavegador, levantarPreview } from './lib/navegador.mjs';
import { crearSalida } from './lib/salida.mjs';

const REMOTE = process.env.E2E_BASE?.replace(/\/$/, '');
const preview = REMOTE ? null : levantarPreview(4331);
let BASE = REMOTE;
const PANTALLAS = {
  inicio: '/',
  work: '/work/',
  proyecto: '/work/forwards/',
  about: '/about/',
  contacto: '/contact/',
  '404': '/no-existe/',
};
const s = crearSalida('Paso 3, navegador');

try {
  if (preview) await preview.listo();
  BASE ||= preview.base;
  const browser = await abrirNavegador();

  s.titulo('F4, cambiar de tema con un video abierto');
  {
    const page = await browser.newPage();
    const errores = [];
    page.on('pageerror', (e) => errores.push(String(e)));
    // El reel de la portada: ningún proyecto real tiene video todavía (2026-12-14).
    await page.goto(BASE + PANTALLAS.inicio);
    await page.click('[data-video-facade] .facade-link');
    await page.waitForSelector('[data-video-facade] iframe', { state: 'attached' });
    const src = await page.getAttribute('[data-video-facade] iframe', 'src');
    await page.click('footer [data-theme-toggle]');
    await page.click('footer [data-theme-toggle]');
    const despues = await page.getAttribute('[data-video-facade] iframe', 'src').catch(() => null);
    despues === src ? s.ok('el reproductor sigue en su lugar tras cambiar de tema dos veces') : s.mal('el reproductor se perdió al cambiar de tema');
    // Se espera a que termine la transición de color (180 ms) y se exige 7:1 entre texto y fondo (N15).
    await page.waitForTimeout(500);
    const par = await page.evaluate(() => {
      const st = getComputedStyle(document.body);
      return [st.color, st.backgroundColor];
    });
    const lum = (rgb) => {
      const c = rgb.match(/\d+(\.\d+)?/g).slice(0, 3).map((v) => Number(v) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    };
    const [a, b] = par.map(lum).sort((x, y) => y - x);
    const ratio = (a + 0.05) / (b + 0.05);
    ratio >= 7 ? s.ok(`texto sobre fondo ${ratio.toFixed(2)}:1 después de cambiar de tema (${par[0]} sobre ${par[1]})`) : s.mal(`texto sobre fondo ${ratio.toFixed(2)}:1 (${par[0]} sobre ${par[1]})`);
    errores.length === 0 ? s.ok('sin errores de JavaScript') : s.mal(errores.join('\n'));
    await page.close();
  }

  s.titulo('Capturas 360 y 1440 px, Night y Parchment');
  mkdirSync('docs/capturas/paso3', { recursive: true });
  for (const tema of ['dark', 'light']) {
    for (const ancho of [360, 1440]) {
      const ctx = await browser.newContext({ viewport: { width: ancho, height: ancho === 360 ? 780 : 900 } });
      await ctx.addInitScript((t) => localStorage.setItem('theme', t), tema);
      const page = await ctx.newPage();
      for (const [nombre, ruta] of Object.entries(PANTALLAS)) {
        await page.goto(BASE + ruta, { waitUntil: 'networkidle' });
        // Baja por la página para que carguen las imágenes diferidas antes de la captura completa.
        await page.evaluate(async () => {
          for (let y = 0; y < document.body.scrollHeight; y += 600) {
            window.scrollTo(0, y);
            await new Promise((r) => setTimeout(r, 60));
          }
          window.scrollTo(0, 0);
        });
        await page.waitForLoadState('networkidle');
        const real = await page.getAttribute('html', 'data-theme');
        const archivo = `docs/capturas/paso3/${nombre}-${tema === 'dark' ? 'night' : 'parchment'}-${ancho}.png`;
        await page.screenshot({ path: archivo, fullPage: true });
        real === tema ? s.ok(archivo) : s.mal(`${archivo}: el tema quedó en ${real}`);
      }
      await ctx.close();
    }
  }
  await browser.close();
} catch (e) {
  s.mal(String(e));
} finally {
  preview?.parar();
}
s.fin();
