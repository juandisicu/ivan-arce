// Pruebas de navegador del paso 2 (plan, sección 4). Elige el navegador según la máquina (scripts/lib/navegador.mjs).
// Requiere dist/ construido. Levanta `astro preview` en el puerto 4329 y lo apaga al final.
// Con E2E_BASE=https://... prueba esa URL (por ejemplo una vista previa de Netlify, con su CSP real).
// Con E2E_SIN_VIMEO=1 se salta la prueba de "playing" (máquinas sin salida a vimeo.com ni youtube).
import { readFileSync } from 'node:fs';
import { abrirNavegador, levantarPreview } from './lib/navegador.mjs';

const REMOTE = process.env.E2E_BASE?.replace(/\/$/, '');
const preview = REMOTE ? null : levantarPreview(4329);
let BASE = REMOTE;
const PAGES = [
  '/',
  '/work/',
  '/work/type/short-film/',
  '/work/forwards/',
  '/work/the-gift/',
  '/about/',
  '/contact/',
  '/no-existe/',
];
// Ningún proyecto real tiene video todavía (2026-12-14): el reproductor se prueba con el reel de la portada (YouTube).
const VIDEO_PAGE = '/';

let fallos = 0;
const ok = (m) => console.log(`  ok   ${m}`);
const mal = (m) => {
  fallos++;
  console.log(`  FALLA ${m}`);
};

const isVimeo = (url) => /(^|\.)vimeo(cdn)?\.com$/.test(new URL(url).hostname);
const isYouTube = (url) => /(^|\.)(youtube(-nocookie)?\.com|ytimg\.com|googlevideo\.com)$/.test(new URL(url).hostname);
const REEL_ID = 'XsbeoTu6CYA';
const isPlayer = (url) => isVimeo(url) || isYouTube(url);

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
    page.on('request', (r) => isPlayer(r.url()) && vimeo.push(r.url()));
    await page.goto(BASE + VIDEO_PAGE, { waitUntil: 'networkidle' });
    vimeo.length === 0 ? ok('0 peticiones al reproductor antes del clic') : mal(`${vimeo.length} peticiones al reproductor antes del clic`);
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

  console.log('Portada: el reel de YouTube carga al clic; el fondo es un video local en bucle con botón de pausa');
  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const reel = [];
    page.on('request', (r) => {
      if (isYouTube(r.url()) && r.url().includes(REEL_ID)) reel.push(r.url());
    });
    await page.goto(BASE + '/', { waitUntil: 'load' });
    const html = await (await fetch(BASE + '/')).text();
    !/<iframe/i.test(html) && !/<video/i.test(html)
      ? ok('el HTML no trae iframe ni video: el fondo entra con JavaScript después de cargar')
      : mal('el HTML ya trae un iframe o un video');
    /<img[^>]*class="hero-media"/.test(html) && /<source[^>]*image\/avif/.test(html)
      ? ok('el HTML trae la imagen fija del fondo (AVIF/WebP)')
      : mal('el HTML no trae la imagen fija del fondo');
    await page.waitForSelector('[data-hero-video] video', { state: 'attached', timeout: 6000 }).catch(() => null);
    const src = await page.getAttribute('[data-hero-video] video', 'src').catch(() => null);
    src === '/media/loop-1920.mp4' ? ok('a 1440 px entra el video de 1920 después de cargar') : mal(`el video no entró bien (src: ${src})`);
    const attrs = await page.evaluate(() => {
      const v = document.querySelector('[data-hero-video] video');
      return v && { muted: v.muted, loop: v.loop, controls: v.controls, tab: v.tabIndex };
    });
    attrs && attrs.muted && attrs.loop && !attrs.controls && attrs.tab === -1
      ? ok('el video va sin sonido, en bucle, sin controles y no se enfoca con Tab')
      : mal(`atributos del video inesperados: ${JSON.stringify(attrs)}`);
    const decodifica = await page.evaluate(() => document.createElement('video').canPlayType('video/mp4; codecs="avc1.640028"') !== '');
    if (!decodifica) {
      console.log('  omitida: este navegador no decodifica H.264; no se prueba la reproducción ni la pausa');
    } else {
      await page.waitForSelector('[data-hero-video] video.playing', { timeout: 10000 }).catch(() => null);
      const t0 = await page.evaluate(() => document.querySelector('[data-hero-video] video').currentTime);
      await page.waitForTimeout(1200);
      const t1 = await page.evaluate(() => document.querySelector('[data-hero-video] video').currentTime);
      t1 > t0 ? ok(`el video se reproduce solo (${t0.toFixed(2)} s -> ${t1.toFixed(2)} s)`) : mal(`el video no avanza (${t0} -> ${t1})`);
      (await page.isVisible('[data-hero-toggle]')) && (await page.textContent('[data-hero-toggle]')) === 'Pause video'
        ? ok('hay botón "Pause video"')
        : mal('no aparece el botón de pausa');
      await page.click('[data-hero-toggle]');
      const pausa = await page.evaluate(() => document.querySelector('[data-hero-video] video').paused);
      pausa && (await page.textContent('[data-hero-toggle]')) === 'Play video' && (await page.getAttribute('[data-hero-toggle]', 'aria-pressed')) === 'true'
        ? ok('el botón pausa el video y cambia a "Play video"')
        : mal('el botón no pausó el video');
      await page.reload({ waitUntil: 'load' });
      await page.waitForSelector('[data-hero-toggle]:not([hidden])', { timeout: 10000 }).catch(() => null);
      const sigue = await page.evaluate(() => document.querySelector('[data-hero-video] video')?.paused);
      sigue && (await page.textContent('[data-hero-toggle]')) === 'Play video'
        ? ok('al recargar, la pausa se recuerda')
        : mal('al recargar el video volvió a moverse');
      await page.click('[data-hero-toggle]');
      await page.waitForTimeout(600);
      (await page.evaluate(() => !document.querySelector('[data-hero-video] video').paused))
        ? ok('el botón vuelve a reproducir el video')
        : mal('el botón no volvió a reproducir');
    }
    reel.length === 0 ? ok('0 peticiones del reel antes del clic') : mal(`${reel.length} peticiones del reel antes del clic`);
    await page.click('[data-video-facade] .facade-link');
    await page.waitForSelector('[data-video-facade] iframe', { state: 'attached', timeout: 5000 });
    const reelSrc = await page.getAttribute('[data-video-facade] iframe', 'src');
    reelSrc.startsWith(`https://www.youtube-nocookie.com/embed/${REEL_ID}?`) && reelSrc.includes('origin=')
      ? ok('tras el clic pide el reel por youtube-nocookie')
      : mal(`el reel no pidió bien el reproductor (src: ${reelSrc})`);
    await page.close();

    const movil = await browser.newPage({ viewport: { width: 360, height: 780 } });
    await movil.goto(BASE + '/', { waitUntil: 'load' });
    await movil.waitForSelector('[data-hero-video] video', { state: 'attached', timeout: 6000 }).catch(() => null);
    const srcMovil = await movil.getAttribute('[data-hero-video] video', 'src').catch(() => null);
    srcMovil === '/media/loop-1280.mp4' ? ok('a 360 px entra el video de 1280') : mal(`a 360 px el video no es el de 1280 (src: ${srcMovil})`);
    await movil.close();

    const roto = await browser.newPage();
    await roto.route('**/media/*.mp4', (route) => route.abort());
    await roto.goto(BASE + '/', { waitUntil: 'load' });
    await roto.waitForTimeout(3500);
    (await roto.locator('[data-hero-video] video').count()) === 0 && (await roto.isVisible('[data-hero-video] img')) && (await roto.isHidden('[data-hero-toggle]'))
      ? ok('si el video no carga, se quita, queda la imagen fija y no hay botón de pausa')
      : mal('con el video bloqueado no quedó solo la imagen fija');
    await roto.close();

    const quieta = await browser.newPage({ reducedMotion: 'reduce' });
    const pedidos = [];
    quieta.on('request', (r) => r.url().includes('/media/') && pedidos.push(r.url()));
    await quieta.goto(BASE + '/', { waitUntil: 'load' });
    await quieta.waitForTimeout(3500);
    (await quieta.locator('[data-hero-video] video').count()) === 0 && pedidos.length === 0 && (await quieta.isHidden('[data-hero-toggle]'))
      ? ok('con "reducir movimiento" no se pide el video, queda la imagen fija y no hay botón')
      : mal(`con "reducir movimiento" algo se movió (videos: ${pedidos.length})`);
    await quieta.close();

    const bloqueada = await browser.newPage();
    await bloqueada.route((url) => isYouTube(url.href), (route) => route.abort());
    await bloqueada.goto(BASE + '/');
    await bloqueada.click('[data-video-facade] .facade-link');
    try {
      await bloqueada.waitForSelector('[data-video-facade] [data-error]:not([hidden])', { timeout: 13000 });
      const text = (await bloqueada.locator('[data-video-facade] [data-error]').textContent()).replace(/\s+/g, ' ').trim();
      text.includes('Watch it on YouTube') ? ok(`F2 con YouTube bloqueado: "${text}"`) : mal(`mensaje inesperado: "${text}"`);
    } catch {
      mal('con YouTube bloqueado no apareció el mensaje de error');
    }
    await bloqueada.close();
  }

  console.log('M3 (ronda 5): el correo del pie no se parte a mitad del dominio a 360 px');
  {
    const page = await browser.newPage({ viewport: { width: 360, height: 780 } });
    for (const path of ['/', '/about/', '/contact/']) {
      await page.goto(BASE + path);
      await page.waitForFunction(() => document.querySelector('footer [data-mail-text]')?.textContent.includes('@'));
      const lineasDominio = await page.evaluate(() => {
        const a = document.querySelector('footer [data-mail-text]');
        const nodo = [...a.childNodes].at(-1);
        const r = document.createRange();
        r.selectNodeContents(nodo);
        return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size;
      });
      lineasDominio === 1 ? ok(`${path}: el dominio del correo queda en una sola línea`) : mal(`${path}: el dominio del correo se parte en ${lineasDominio} líneas`);
    }
    await page.close();
  }

  console.log('Paso 2: F2, con el reproductor bloqueado aparece el mensaje propio');
  {
    const page = await browser.newPage();
    await page.route((url) => isPlayer(url.href), (route) => route.abort());
    await page.goto(BASE + VIDEO_PAGE);
    await page.click('[data-video-facade] .facade-link');
    try {
      await page.waitForSelector('[data-video-facade] [data-error]:not([hidden])', { timeout: 13000 });
      const text = (await page.locator('[data-video-facade] [data-error]').textContent()).replace(/\s+/g, ' ').trim();
      text.includes("The video couldn't load") ? ok(`mensaje: "${text}"`) : mal(`mensaje inesperado: "${text}"`);
      // N3: tras el error, el fotograma lleva a la página del video en vez de quedar muerto.
      const [req] = await Promise.all([
        page.waitForRequest((r) => r.url().startsWith(`https://www.youtube.com/watch?v=${REEL_ID}`), { timeout: 5000 }).catch(() => null),
        page.click('[data-video-facade] .facade-link'),
      ]);
      req ? ok('tras el error, el fotograma lleva a YouTube') : mal('tras el error, el fotograma no hace nada');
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
      ? ok('"Write to us" abre el correo con asunto')
      : mal(`"Write to us" href: ${href}`);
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
