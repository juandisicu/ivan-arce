// Números romanos para numerar proyectos (documento 3: "numeración romana en los proyectos").
export function roman(n: number): string {
  const map: [number, string][] = [
    [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
    [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
  ];
  let out = '';
  for (const [value, sym] of map) {
    while (n >= value) {
      out += sym;
      n -= value;
    }
  }
  return out;
}

// Solo Vimeo por ahora (decisión de Juan, 16-10-2026). Si Ivan usa YouTube, agregar aquí
// youtube-nocookie, en el esquema y en frame-src de netlify.toml.

// Página del video en Vimeo: enlace sin JavaScript y salida del mensaje de error (F2).
export function videoPageUrl(id: string): string {
  return `https://vimeo.com/${id}`;
}

// Reproductor de Vimeo con dnt=1 (sin rastreo; TRD sección 2).
export function videoEmbedUrl(id: string): string {
  return `https://player.vimeo.com/video/${id}?autoplay=1&dnt=1&title=0&byline=0&portrait=0`;
}
