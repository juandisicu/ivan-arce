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
  '/work/todo-example-short/',
  '/work/todo-example-experimental/',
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
const isYouTube = (url) => /(^|\.)(youtube(-nocookie)?\.com|ytimg\.com|googlevideo\.com)$/.test(new URL(url).hostname);
const REEL_ID = 'XsbeoTu6CYA';
const FONDO_ID = 'zvdICG4u8WA';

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

  console.log('Portada: el reel de YouTube carga al clic; el fondo entra después de cargar la página');
  {
    const page = await browser.newPage();
    const reel = [];
    const fondo = [];
    page.on('request', (r) => {
      if (!isYouTube(r.url())) return;
      if (r.url().includes(REEL_ID)) reel.push(r.url());
      if (r.url().includes(FONDO_ID)) fondo.push(r.url());
    });
    await page.goto(BASE + '/', { waitUntil: 'load' });
    const html = await (await fetch(BASE + '/')).text();
    !/<iframe/i.test(html)
      ? ok('el HTML no trae ningún iframe: el fondo entra con JavaScript después de cargar')
      : mal('el HTML ya trae un iframe');
    await page.waitForSelector('[data-hero-video] iframe', { state: 'attached', timeout: 6000 }).catch(() => null);
    const src = await page.getAttribute('[data-hero-video] iframe', 'src').catch(() => null);
    src && src.includes(`youtube-nocookie.com/embed/${FONDO_ID}`) && src.includes('mute=1') && src.includes('loop=1')
      ? ok('el fondo entra después de cargar, silenciado y en bucle')
      : mal(`el fondo no entró bien (src: ${src})`);
    (await page.getAttribute('[data-hero-video] iframe', 'tabindex')) === '-1' ? ok('el fondo no se enfoca con Tab') : mal('el fondo se puede enfocar');
    reel.length === 0 ? ok('0 peticiones del reel antes del clic') : mal(`${reel.length} peticiones del reel antes del clic`);
    await page.click('[data-video-facade] .facade-link');
    await page.waitForSelector('[data-video-facade] iframe', { state: 'attached', timeout: 5000 });
    const reelSrc = await page.getAttribute('[data-video-facade] iframe', 'src');
    reelSrc.startsWith(`https://www.youtube-nocookie.com/embed/${REEL_ID}?`) && reelSrc.includes('origin=')
      ? ok('tras el clic pide el reel por youtube-nocookie')
      : mal(`el reel no pidió bien el reproductor (src: ${reelSrc})`);
    await page.close();

    // M1 y M2 (ronda 5): con un reproductor falso que imita los mensajes de YouTube.
    // "responde": avisa "reproduciendo" al recibir "listening" y guarda los comandos que recibe.
    // "mudo": nunca avisa (autoplay bloqueado, error o consentimiento).
    const falso = (responde) => `<!doctype html><body style="background:red"><script>
      window.cmds = [];
      addEventListener('message', (e) => {
        const d = JSON.parse(e.data);
        if (d.event === 'listening' && ${responde}) parent.postMessage(JSON.stringify({ event: 'onStateChange', info: 1 }), '*');
        if (d.event === 'command') { window.cmds.push(d.func); parent.postMessage(JSON.stringify({ event: 'onStateChange', info: d.func === 'pauseVideo' ? 2 : 1 }), '*'); }
      });
    </script></body>`;
    for (const responde of [true, false]) {
      const p2 = await browser.newPage();
      await p2.route((url) => isYouTube(url.href) && url.href.includes(FONDO_ID), (route) =>
        route.fulfill({ status: 200, contentType: 'text/html', body: falso(responde) }),
      );
      await p2.goto(BASE + '/', { waitUntil: 'load' });
      await p2.waitForSelector('[data-hero-video] iframe', { state: 'attached', timeout: 6000 }).catch(() => null);
      if (responde) {
        await p2.waitForSelector('[data-hero-video] iframe.playing', { timeout: 5000 }).catch(() => null);
        (await p2.locator('[data-hero-video] iframe.playing').count()) === 1
          ? ok('el fondo se muestra cuando el reproductor avisa que reproduce')
          : mal('el fondo no se mostró con el reproductor reproduciendo');
        (await p2.isVisible('[data-hero-toggle]')) ? ok('hay botón para pausar el fondo') : mal('no aparece el botón de pausa');
        await p2.click('[data-hero-toggle]');
        await p2.waitForTimeout(300);
        const cmds = await p2.frameLocator('[data-hero-video] iframe').locator('body').evaluate(() => window.cmds);
        const etiqueta = await p2.textContent('[data-hero-toggle]');
        cmds.includes('pauseVideo') && etiqueta === 'Play video' && (await p2.getAttribute('[data-hero-toggle]', 'aria-pressed')) === 'true'
          ? ok('el botón pausa el fondo y cambia a "Play video"')
          : mal(`el botón no pausó (comandos: ${cmds}, texto: ${etiqueta})`);
        await p2.click('[data-hero-toggle]');
        await p2.waitForTimeout(300);
        const cmds2 = await p2.frameLocator('[data-hero-video] iframe').locator('body').evaluate(() => window.cmds);
        cmds2.at(-1) === 'playVideo' ? ok('el botón vuelve a reproducir el fondo') : mal('el botón no volvió a reproducir');
      } else {
        await p2.waitForTimeout(2000);
        (await p2.locator('[data-hero-video] iframe.playing').count()) === 0
          ? ok('si el reproductor no avisa, el fondo sigue oculto')
          : mal('el fondo se mostró sin que el reproductor reproduzca');
        await p2.waitForFunction(() => !document.querySelector('[data-hero-video] iframe'), null, { timeout: 12000 }).then(
          () => ok('si no reproduce en 10 s, el fondo se quita'),
          () => mal('el fondo que no reproduce no se quitó'),
        );
        (await p2.isHidden('[data-hero-toggle]')) ? ok('sin video no se muestra el botón de pausa') : mal('el botón de pausa quedó sin video');
      }
      await p2.close();
    }

    const quieta = await browser.newPage({ reducedMotion: 'reduce' });
    await quieta.goto(BASE + '/', { waitUntil: 'load' });
    await quieta.waitForTimeout(3500);
    (await quieta.locator('[data-hero-video] iframe').count()) === 0
      ? ok('con "reducir movimiento" el fondo no carga')
      : mal('con "reducir movimiento" el fondo igual carga');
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
