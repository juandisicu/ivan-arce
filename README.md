# Ivan Arce

Portafolio de Ivan Arce, director de cine. Astro 7 (salida estática) + Netlify. Sin backend.
El plano (6 documentos) está en la carpeta compartida del proyecto: `ivan-arce/plano/`.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor local |
| `npm run build` | Build a `dist/` |
| `npm run check` | Revisión de tipos (`astro check`) |
| `npm run test:paso1 -- <url>` | Pruebas del paso 1; con URL, también prueba la vista previa en vivo |
| `npm run test:h1` | Un solo H1 por página y encabezados en orden |
| `npm run test:dashes` | Sin guiones largos en el texto |
| `npm run test:links` | Enlaces rotos en `dist/` |
| `npm run secretlint` | Busca secretos en el repo |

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
- `.claude/settings.json`: la puerta del ladrón bloquea `git commit` y `git push` sin un reporte limpio y más nuevo que los cambios en `docs/seguridad/ladron-*.md`; al terminar la sesión se borran las capturas temporales de Playwright.

Los textos marcados `TODO` no se publican.
