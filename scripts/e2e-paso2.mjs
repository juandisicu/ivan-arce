// Pruebas de navegador del paso 2 (plan, sección 4). Elige el navegador según la máquina (scripts/lib/navegador.mjs).
// Requiere dist/ construido. Levanta `astro preview` en el puerto 4329 y lo apaga al final.
// Con E2E_BASE=https://... prueba esa URL (por ejemplo una vista previa de Netlify, con su CSP real).
// Con E2E_SIN_VIMEO=1 se salta la prueba de "playing" (máquinas sin salida a vimeo.com).
import { readFileSync } from 'node:fs';
import { abrirNavegador, levantarPreview } from './lib/navegador.mjs';

const REMOTE = process.env.E2E_BASE?.replace(/\/$/, '');
const preview = REMOTE ? null : levantarPreview(4329);
let BASE = REMOTE;
const PAGES = [
  '/',
  '/work/',
  '/work/type/short-film/',
  '/work/todo-example-short/',
  '/work/todo-example-commercial/',
  '/about/',
  '/contact/',
  '/no-existe/',
];
const VIDEO_PAGE = '/work/todo-example-short/';

let fallos = 0;
const ok = (m) => console.log(`  ok   ${m}`);
const mal = (m) => {
  fallos++;
  console.log(`  FALLA ${m}`);
};

const isVimeo = (url) => /(^|\.)vimeo(cdn)?\.com$/.test(new URL(url).hostname);

try {
  if (preview) await preview.listo();
  BASE ||= preview.base;
  const browser = await abrirNavegador();

  console.log('Paso 2: sin desborde horizontal a 360 px');
  {
    const page = await browser.newPage({ viewport: { width: 360, height: 780 } });
    for (const path of PAGES) {
      await page.goto(BASE + path);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      over <= 0 ? ok(`${path}`) : mal(`${path} se desborda ${over}px`);
    }
    await page.close();
  }

  console.log('Paso 2: el reproductor carga al clic y no antes');
  {
    const page = await browser.newPage();
    const vimeo = [];
    page.on('request', (r) => isVimeo(r.url()) && vimeo.push(r.url()));
    await page.goto(BASE + VIDEO_PAGE, { waitUntil: 'networkidle' });
    vimeo.length === 0 ? ok('0 peticiones a Vimeo antes del clic') : mal(`${vimeo.length} peticiones a Vimeo antes del clic`);
    await page.click('[data-video-facade] .facade-link');
    await page.waitForSelector('[data-video-facade] iframe', { state: 'attached', timeout: 5000 });
    (await page.locator('[data-video-facade] [data-status]').textContent()) === 'Loading' ||
    (await page.getAttribute('[data-video-facade]', 'data-state')) === 'playing'
      ? ok('muestra "Loading" o ya reproduce tras el clic')
      : mal('no muestra estado de carga');
    await page.waitForTimeout(1500);
    vimeo.length > 0 ? ok('tras el clic sí pide el reproductor') : mal('tras el clic no pidió el reproductor');
    if (process.env.E2E_SIN_VIMEO) console.log('  (E2E_SIN_VIMEO: se salta la prueba de "playing")');
    else try {
      await page.waitForFunction(() => document.querySelector('[data-video-facade]')?.getAttribute('data-state') === 'playing', null, { timeout: 12000 });
      ok('el reproductor avisa que está listo (estado playing)');
    } catch {
      mal(`el reproductor no llegó a "playing" (estado: ${await page.getAttribute('[data-video-facade]', 'data-state')})`);
    }
    await page.close();
  }

  console.log('Paso 2: F2, con Vimeo bloqueado aparece el mensaje propio');
  {
    const page = await browser.newPage();
    await page.route((url) => isVimeo(url.href), (route) => route.abort());
    await page.goto(BASE + VIDEO_PAGE);
    await page.click('[data-video-facade] .facade-link');
    try {
      await page.waitForSelector('[data-video-facade] [data-error]:not([hidden])', { timeout: 13000 });
      const text = (await page.locator('[data-video-facade] [data-error]').textContent()).replace(/\s+/g, ' ').trim();
      text.includes("The video couldn't load") ? ok(`mensaje: "${text}"`) : mal(`mensaje inesperado: "${text}"`);
      // N3: tras el error, el fotograma lleva a la página del video en vez de quedar muerto.
      const [req] = await Promise.all([
        page.waitForRequest((r) => r.url().startsWith('https://vimeo.com/'), { timeout: 5000 }).catch(() => null),
        page.click('[data-video-facade] .facade-link'),
      ]);
      req ? ok('tras el error, el fotograma lleva a Vimeo') : mal('tras el error, el fotograma no hace nada');
    } catch {
      mal('no apareció el mensaje de error');
    }
    await page.close();
  }

  console.log('Paso 2: menú del celular y selector de tema');
  {
    const page = await browser.newPage({ viewport: { width: 360, height: 780 } });
    await page.goto(BASE + '/');
    await page.click('[data-menu-btn]');
    (await page.isVisible('#site-menu a[href="/work/"]')) ? ok('el menú abre') : mal('el menú no abre');
    await page.keyboard.press('Escape');
    (await page.isHidden('#site-menu a[href="/work/"]')) ? ok('Esc cierra el menú') : mal('Esc no cierra el menú');
    await page.click('[data-menu-btn]');
    for (let i = 0; i < 8; i++) await page.keyboard.press('Tab');
    (await page.getAttribute('[data-menu-btn]', 'aria-expanded')) === 'false'
      ? ok('Tab fuera del menú lo cierra')
      : mal('Tab sale del menú y el panel sigue abierto');
    const before = await page.getAttribute('html', 'data-theme');
    await page.click('footer [data-theme-toggle]');
    const after = await page.getAttribute('html', 'data-theme');
    before !== after ? ok(`cambia de tema (${before} a ${after})`) : mal('el tema no cambia');
    await page.reload();
    (await page.getAttribute('html', 'data-theme')) === after ? ok('recuerda el tema al recargar') : mal('no recuerda el tema');
    await page.close();
  }

  console.log('Paso 2: correo');
  {
    const ctx = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'] });
    const page = await ctx.newPage();
    // Cuenta las escrituras al portapapeles para comprobar F1 (N7).
    await page.addInitScript(() => {
      window.__copias = 0;
      const orig = navigator.clipboard.writeText.bind(navigator.clipboard);
      navigator.clipboard.writeText = (t) => {
        window.__copias++;
        return orig(t);
      };
    });
    await page.goto(BASE + '/contact/');
    const href = await page.getAttribute('main a.btn[data-mail]', 'href');
    href?.startsWith('mailto:') && href.includes('subject=Project%20inquiry')
      ? ok('"Write to Ivan" abre el correo con asunto')
      : mal(`"Write to Ivan" href: ${href}`);
    const copy = page.locator('main [data-copy]');
    await copy.click();
    await copy.click(); // F1: el segundo clic se ignora
    (await copy.textContent()).trim() === 'Copied' ? ok('"Copy email" dice Copied') : mal('"Copy email" no confirma');
    const copias = await page.evaluate(() => window.__copias);
    copias === 1 ? ok('F1: dos clics seguidos copian una sola vez') : mal(`F1: dos clics copiaron ${copias} veces`);
    const html = await (await fetch(BASE + '/contact/')).text();
    // El correo real sale de src/config.ts; no debe aparecer ni completo ni partido en el HTML.
    const cfg = readFileSync('src/config.ts', 'utf8').match(/CONTACT_EMAIL = \{ user: '([^']+)', domain: '([^']+)' \}/);
    const [, user, domain] = cfg ?? [];
    const visible = !cfg || html.includes(`${user}@${domain}`) || html.includes(`${user} (at)`) || html.includes(`"${domain}"`);
    !visible ? ok('el correo no está legible en el HTML') : mal('el correo se lee en el HTML (o no encontré CONTACT_EMAIL)');
    await ctx.close();
  }

  await browser.close();
} catch (e) {
  mal(String(e));
} finally {
  preview?.parar();
}

console.log(fallos === 0 ? '\nNavegador: todo pasa.' : `\nNavegador: ${fallos} prueba(s) fallan.`);
process.exit(fallos === 0 ? 0 : 1);
