# Ivan Arce

Portafolio de Ivan Arce, director de cine. Astro 7 (salida estática) + Netlify. Sin backend.
El plano (6 documentos) está en la carpeta compartida del proyecto: `ivan-arce/plano/`.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor local |
| `npm run build` | Build a `dist/` (con noindex; producción lo quita con `CONTEXT=production`) |
| `npm run check` | Revisión de tipos (`astro check`) |
| `npm run test:paso1 -- <url>` | Build, rutas, cabeceras y sus valores; con URL, también la vista previa en vivo (noindex, https) |
| `npm run test:paso2` | Un H1, encabezados, guiones largos, enlaces y navegador (360 px, video, F1, F2, menú, tema, correo) |
| `npm run test:paso3` | Paso 2 + contraste de tokens, rasgos a evitar, F4, capturas en `docs/capturas/paso3/` y Lighthouse 90+ |
| `npm run test:paso5` | SEO sobre un build de producción y Lighthouse SEO 100 |
| `npm run test:paso6` | `npm audit`, secretlint y el último reporte del ladrón (riesgo de 10/100 o menos) |
| `npm run test:paso7 -- <url>` | Todo lo anterior sobre producción, más enlaces externos |
| `npm run ladron:huella` | Huella del código sin commit, para la línea `Revisado:` del reporte del ladrón |

Las pruebas de navegador usan `PW_EXECUTABLE` si está definida, si no el Edge de Windows, si no el Chromium de Playwright.
Con `E2E_BASE=<url>` las pruebas de navegador corren sobre una vista previa; con `E2E_SIN_VIMEO=1` se salta la prueba de "playing".

## Dónde se cambia cada cosa

- Correo, URL del sitio y redes: `src/config.ts` (la URL también en `astro.config.mjs`).
- Proyectos: un Markdown por proyecto en `src/content/work/`. El esquema está en `src/content.config.ts`; el build falla si falta un campo obligatorio o un `alt`.
- Colores, espacios y tamaños: `src/styles/tokens.css`.
- Cabeceras de seguridad y HTTPS: `netlify.toml`.

## Vista previa y producción

- Vista previa (borrador, con noindex): `npm run build` y luego `netlify deploy --no-build --dir dist`.
  Sin `--no-build`, la CLI vuelve a construir como producción y quita el noindex del HTML.
- Producción: solo con el OK de Juan.

## Automatizaciones

- `.githooks/pre-commit`: secretlint sobre los archivos del commit (`npm install` lo activa con `prepare`).
- `.githooks/pre-commit` y `.githooks/pre-push`: la puerta del ladrón bloquea `git commit` y `git push` si el último reporte (`docs/seguridad/ladron-*.md`) tiene hallazgos críticos, altos o medios, o si su huella (`Revisado:`) no coincide con el código que se commitea o se sube.
- Hooks del asistente (archivo local, no se sube): la misma puerta antes de `git commit` y `git push`, y al terminar la sesión borran las capturas temporales de Playwright.

Los datos que faltan no se inventan ni se publican: se anotan como "Falta" en un comentario.
