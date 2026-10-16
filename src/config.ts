// Datos del sitio en un solo lugar (documento 5 del plano).
// TODO: reemplazar con los datos reales de Ivan antes de publicar.

import reelPoster from './assets/todo/todo-reel.jpg';

export const SITE_NAME = 'Ivan Arce';

// URL definitiva. Mientras no haya dominio, la dirección de Netlify.
export const SITE_URL = 'https://ivan-arce.netlify.app';

// TODO correo real de Ivan. Se escribe en partes para que los robots no lo lean fácil.
export const CONTACT_EMAIL = { user: 'hello', domain: 'example.com' };

export const CONTACT_SUBJECT = 'Project inquiry';

// TODO una línea real sobre lo que hace Ivan (pasa por humanizer y por Juan).
export const TAGLINE = 'TODO Director of short films, commercials and music videos.';

// Reel de la portada. TODO id real de Vimeo y fotograma del reel desde el Dropbox de Ivan.
export const REEL = {
  provider: 'vimeo' as const,
  id: '76979871',
  title: 'Ivan Arce reel',
  poster: reelPoster,
  posterAlt: 'TODO still from the reel',
};

// Solo se muestran las redes que tengan URL.
export const SOCIALS: { label: string; url: string }[] = [
  // { label: 'Vimeo', url: 'https://vimeo.com/...' },
  // { label: 'Instagram', url: 'https://instagram.com/...' },
  // { label: 'IMDb', url: 'https://www.imdb.com/name/...' },
];

export const PROJECT_TYPES = {
  'short-film': 'Short film',
  commercial: 'Commercial',
  'music-video': 'Music video',
  documentary: 'Documentary',
  other: 'Other',
} as const;

export type ProjectType = keyof typeof PROJECT_TYPES;
