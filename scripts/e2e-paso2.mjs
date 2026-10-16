// Pruebas de navegador del paso 2 (plan, sección 4). Usa el Edge instalado; no baja navegadores.
// Requiere dist/ construido. Levanta `astro preview` en el puerto 4329 y lo apaga al final.
// Con E2E_BASE=https://... prueba esa URL (por ejemplo una vista previa de Netlify, con su CSP real).
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const PORT = 4329;
const REMOTE = process.env.E2E_BASE?.replace(/\/$/, '');
const BASE = REMOTE || `http://127.0.0.1:${PORT}`;
const PAGES = [
  '/',
  '/work/',
  '/work/type/short-film/',
  '/work/type/documentary/',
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

const server = REMOTE
  ? null
  : spawn(`npx astro preview --port ${PORT} --host 127.0.0.1`, { shell: true, stdio: 'ignore' });
const stop = () => {
  if (!server) return;
  if (process.platform === 'win32') spawn('taskkill', ['/pid', String(server.pid), '/t', '/f'], { stdio: 'ignore' });
  else server.kill();
};

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(BASE)).ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('astro preview no arrancó');
}

const isVimeo = (url) => /(^|\.)vimeo(cdn)?\.com$/.test(new URL(url).hostname);

try {
  await waitForServer();
  const browser = await chromium.launch({ channel: 'msedge' });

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
    try {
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
    await page.goto(BASE + '/contact/');
    const href = await page.getAttribute('main a.btn[data-mail]', 'href');
    href?.startsWith('mailto:') && href.includes('subject=Project%20inquiry')
      ? ok('"Write to Ivan" abre el correo con asunto')
      : mal(`"Write to Ivan" href: ${href}`);
    const copy = page.locator('main [data-copy]');
    await copy.click();
    await copy.click(); // F1: el segundo clic se ignora
    (await copy.textContent()).trim() === 'Copied' ? ok('"Copy email" dice Copied') : mal('"Copy email" no confirma');
    await ctx.close();
  }

  await browser.close();
} catch (e) {
  mal(String(e));
} finally {
  stop();
}

console.log(fallos === 0 ? '\nNavegador: todo pasa.' : `\nNavegador: ${fallos} prueba(s) fallan.`);
process.exit(fallos === 0 ? 0 : 1);
