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

// URL de la página del video en la plataforma (enlace sin JavaScript y mensaje de error F2).
export function videoPageUrl(provider: 'vimeo' | 'youtube', id: string): string {
  return provider === 'vimeo' ? `https://vimeo.com/${id}` : `https://www.youtube.com/watch?v=${id}`;
}

// URL del reproductor: Vimeo con dnt=1 y YouTube sin cookies (TRD sección 2).
// Si se usa YouTube, agregar https://www.youtube-nocookie.com a frame-src en netlify.toml.
export function videoEmbedUrl(provider: 'vimeo' | 'youtube', id: string): string {
  return provider === 'vimeo'
    ? `https://player.vimeo.com/video/${id}?autoplay=1&dnt=1&title=0&byline=0&portrait=0`
    : `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
}
