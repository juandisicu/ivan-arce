// Abre el navegador para las pruebas en cualquier máquina (N1 del supervisor):
//   - PW_EXECUTABLE=/ruta/a/chromium  usa ese navegador (por ejemplo /opt/pw-browsers/chromium en la nube),
//   - en Windows, el Edge instalado,
//   - si no, el Chromium de Playwright, si está instalado.
import { spawn, spawnSync } from 'node:child_process';
import { chromium } from 'playwright';

export async function abrirNavegador(extra = {}) {
  const intentos = [];
  if (process.env.PW_EXECUTABLE) intentos.push({ executablePath: process.env.PW_EXECUTABLE });
  if (process.platform === 'win32') intentos.push({ channel: 'msedge' });
  intentos.push({});
  const errores = [];
  for (const opts of intentos) {
    try {
      return await chromium.launch({ ...opts, ...extra });
    } catch (e) {
      errores.push(`${JSON.stringify(opts)}: ${String(e).split('\n')[0]}`);
    }
  }
  throw new Error(
    `No encontré un navegador para las pruebas. Define PW_EXECUTABLE con la ruta a Chromium o Edge.\n  ${errores.join('\n  ')}`,
  );
}

// Levanta `astro preview` y lo apaga con todo su árbol de procesos (N8), también en Linux y Mac.
// Astro 7 deja un solo preview por proyecto: si ya hay uno corriendo, se usa la URL que informa.
export function levantarPreview(port) {
  const server = spawn(`npx astro preview --port ${port} --host 127.0.0.1`, {
    shell: true,
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: process.platform !== 'win32',
  });
  let base = `http://127.0.0.1:${port}`;
  const leer = (chunk) => {
    // "URL: http://..." o "already running at http://..." (Astro 7 deja un solo preview por proyecto).
    const m = chunk.toString().match(/(?:URL:|running at)\s*(http:\/\/[^\s]+?:\d+)/);
    if (m) base = m[1];
  };
  server.stdout.on('data', leer);
  server.stderr.on('data', leer);
  const preview = {
    get base() {
      return base;
    },
    async listo() {
      for (let i = 0; i < 60; i++) {
        try {
          if ((await fetch(base)).ok) return;
        } catch {}
        await new Promise((r) => setTimeout(r, 500));
      }
      throw new Error('astro preview no arrancó');
    },
    parar() {
      // Astro 7 puede dejar el preview corriendo de fondo, aparte de la shell: se apaga con su propio comando.
      spawnSync('npx astro preview stop', { shell: true, stdio: 'ignore' });
      // spawnSync: el apagado termina antes de que la prueba haga process.exit.
      if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(server.pid), '/t', '/f'], { stdio: 'ignore' });
      else {
        try {
          process.kill(-server.pid, 'SIGTERM');
        } catch {}
      }
    },
  };
  return preview;
}
