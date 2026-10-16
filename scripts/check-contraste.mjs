// Contraste de los pares de tokens en Night y Parchment (documento 3: 4.5:1 mínimo, 7:1 en texto principal).
import { readFileSync } from 'node:fs';
import { crearSalida } from './lib/salida.mjs';

const css = readFileSync('src/styles/tokens.css', 'utf8');
const bloque = (sel) => css.slice(css.indexOf(sel), css.indexOf('}', css.indexOf(sel)));
const leer = (b) => Object.fromEntries([...b.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
const night = leer(bloque(':root {'));
const parchment = { ...night, ...leer(bloque(":root[data-theme='light']")) };

const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

// [texto, fondo, mínimo, para qué]
const PARES = [
  ['ink', 'bg', 7, 'texto principal'],
  ['ink', 'bg-2', 7, 'texto principal en secciones alternas'],
  ['ink-soft', 'bg', 4.5, 'texto secundario'],
  ['ink-soft', 'bg-2', 4.5, 'texto secundario en secciones alternas'],
  ['gold', 'bg', 4.5, 'enlaces y números'],
  ['gold', 'bg-2', 4.5, 'enlaces en secciones alternas'],
  ['on-gold', 'gold', 4.5, 'texto del botón'],
  ['on-gold', 'gold-hover', 4.5, 'texto del botón en hover'],
  ['ember', 'bg', 4.5, 'estados de error'],
];

const s = crearSalida('Contraste');
for (const [nombre, t] of [
  ['Night', night],
  ['Parchment', parchment],
]) {
  s.titulo(nombre);
  for (const [a, b, min, uso] of PARES) {
    const r = ratio(t[a], t[b]);
    const linea = `--${a} sobre --${b}: ${r.toFixed(2)}:1 (mínimo ${min}, ${uso})`;
    r >= min ? s.ok(linea) : s.mal(linea);
  }
  // Ícono de reproducir: siempre #EDE4D3 sobre el círculo oscuro (N4).
  const play = ratio('#ede4d3', '#0f0e0c');
  play >= 3 ? s.ok(`ícono de reproducir: ${play.toFixed(2)}:1 (mínimo 3)`) : s.mal(`ícono de reproducir: ${play.toFixed(2)}:1`);
}
s.fin();
