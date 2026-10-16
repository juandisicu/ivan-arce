// Revisión automática de los 20 rasgos "vibecoded" (documento 3, sección 8) que se pueden buscar en el código.
// Los que dependen del ojo (composición, textos genéricos, espaciado) se revisan en las capturas del paso 3.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { crearSalida } from './lib/salida.mjs';

function files(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? files(p) : /\.(astro|css|ts|md)$/.test(p) ? [p] : [];
  });
}
const fuentes = files('src').map((f) => [f, readFileSync(f, 'utf8')]);
const pkg = readFileSync('package.json', 'utf8');

const REGLAS = [
  ['D1/D20 degradados', /(linear|radial|conic)-gradient\(/],
  ['D2 texto con degradado', /background-clip:\s*text/],
  ['D4/D19 Inter, Space Grotesk o Instrument Serif', /\b(Inter|Space Grotesk|Instrument Serif)\b/],
  ['D6 glassmorphism', /backdrop-filter/],
  ['D10 iconos Lucide', /lucide/i],
  ['D11 shadcn, React Bits, Aceternity, Magic UI', /shadcn|react-bits|aceternity|magicui/i],
  ['D12 aparición al hacer scroll', /IntersectionObserver|data-aos|scroll-trigger|ScrollTrigger/],
  ['D13 efectos que siguen al cursor', /mousemove|pointermove/],
  ['D14 botones que se desvanecen en hover', /:hover[^{]*\{[^}]*opacity\s*:/],
  ['D16 guiones largos', /—/],
  ['D20 grano o ruido', /feTurbulence|noise\.(png|svg)|grain/i],
];

const s = crearSalida('Rasgos');
for (const [nombre, re] of REGLAS) {
  const hits = fuentes.filter(([, txt]) => re.test(txt)).map(([f]) => f);
  hits.length === 0 ? s.ok(nombre) : s.mal(`${nombre}: ${hits.join(', ')}`);
}
// D3 emojis en títulos y botones.
const emoji = /\p{Extended_Pictographic}/u;
const conEmoji = fuentes.filter(([, t]) => [...t.matchAll(/<(h[1-6]|button|a)[^>]*>([^<]*)</g)].some((m) => emoji.test(m[2])));
conEmoji.length === 0 ? s.ok('D3 sin emojis en títulos ni botones') : s.mal(`D3 emojis: ${conEmoji.map(([f]) => f).join(', ')}`);
// D11 sin dependencias de librerías de componentes.
!/"(react|@radix-ui|lucide|tailwindcss)/.test(pkg) ? s.ok('D10/D11 sin React, Radix, Lucide ni Tailwind') : s.mal('package.json trae librerías de componentes');
s.fin();
