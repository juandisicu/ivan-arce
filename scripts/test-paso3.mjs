// Pruebas del paso 3 (plan, sección 4): todo lo del paso 2, contraste de tokens, rasgos a evitar,
// F4 con video abierto, capturas en los dos temas y Lighthouse 90+ en móvil y escritorio.
import { correr, crearSalida } from './lib/salida.mjs';

const s = crearSalida('Paso 3');
correr(s, 'Pruebas del paso 2', 'node scripts/test-paso2.mjs', { mostrar: true });
correr(s, 'Contraste de tokens (4.5:1 y 7:1, los dos temas)', 'node scripts/check-contraste.mjs', { mostrar: true });
correr(s, 'Rasgos a evitar (documento 3, sección 8)', 'node scripts/check-rasgos.mjs', { mostrar: true });
correr(s, 'F4 y capturas a 360 y 1440 px', 'node scripts/e2e-paso3.mjs', { mostrar: true });
// SEO se mide en el paso 5, sobre un build de producción (aquí el build lleva noindex a propósito).
correr(s, 'Lighthouse 90+ móvil y escritorio (sin SEO)', 'node scripts/lighthouse.mjs --min 90 --seo 0', { mostrar: true });
console.log('\nFalta a mano: aprobación visual de Juan sobre docs/capturas/paso3/.');
s.fin();
