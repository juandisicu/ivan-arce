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

import type { VideoProvider } from '../config';

// Página del video: enlace sin JavaScript y salida del mensaje de error (F2).
export function videoPageUrl(provider: VideoProvider, id: string): string {
  return provider === 'youtube' ? `https://www.youtube.com/watch?v=${id}` : `https://vimeo.com/${id}`;
}

// Reproductor al clic. YouTube por youtube-nocookie (sin cookies hasta reproducir) con enablejsapi para
// que avise cuando está listo; Vimeo con dnt=1 (sin rastreo; TRD sección 2).
export function videoEmbedUrl(provider: VideoProvider, id: string): string {
  return provider === 'youtube'
    ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1&enablejsapi=1`
    : `https://player.vimeo.com/video/${id}?autoplay=1&dnt=1&title=0&byline=0&portrait=0`;
}

// Video de fondo: silenciado, en bucle, sin controles ni teclado. enablejsapi para saber cuándo reproduce
// y poder pausarlo con el botón de la portada (WCAG 2.2.2).
export function backgroundEmbedUrl(provider: VideoProvider, id: string): string {
  return provider === 'youtube'
    ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&controls=0&playsinline=1&rel=0&disablekb=1&iv_load_policy=3&fs=0&enablejsapi=1`
    : `https://player.vimeo.com/video/${id}?background=1&dnt=1`;
}

export const providerName = (provider: VideoProvider) => (provider === 'youtube' ? 'YouTube' : 'Vimeo');
