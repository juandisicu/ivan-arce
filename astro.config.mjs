// @ts-check
import { defineConfig } from 'astro/config';

// SITE_URL vive en src/config.ts; se repite aquí porque la config de Astro no importa TypeScript.
export default defineConfig({
  site: 'https://middlefilm.netlify.app',
  output: 'static',
  trailingSlash: 'always',
  build: {
    // CSS en archivos propios, para que la CSP no necesite 'unsafe-inline' en style-src.
    inlineStylesheets: 'never',
  },
  vite: {
    build: {
      sourcemap: false,
      assetsInlineLimit: 0,
    },
  },
  devToolbar: { enabled: false },
});
