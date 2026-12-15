// Datos del sitio en un solo lugar (documento 5 del plano).
// Datos reales de Ivan desde el 2026-12-13 (fotograma del reel y foto, 2026-12-14).

// Portada del reel: miniatura del propio video en YouTube (maxresdefault, 2026-12-14).
import reelPoster from './assets/reel-poster.jpg';

export const SITE_NAME = 'Middlefilm';

// Persona detrás del estudio (schema, About, créditos).
export const PERSON_NAME = 'Ivan Perea Arce';

// URL definitiva. Mientras no haya dominio, la dirección de Netlify.
export const SITE_URL = 'https://middlefilm.netlify.app';

// Correo del estudio (enviado por Ivan, 2026-12-13). Se escribe en partes para que los robots no lo lean fácil.
export const CONTACT_EMAIL = { user: 'middlefilm.flm', domain: 'gmail.com' };

export const CONTACT_SUBJECT = 'Project inquiry';

// Frase de la portada (texto de Ivan, corregido; Juan lo revisa).
export const TAGLINE = 'We create stories where no one else can.';
export const SUBLINE = 'Mexican filmmakers working in Canada and Mexico.';

// Plataformas de video permitidas. Cada una tiene que estar también en frame-src de netlify.toml.
export type VideoProvider = 'youtube' | 'vimeo';

// Demo reel de la portada (YouTube, enviado por Ivan).
export const REEL = {
  provider: 'youtube' as VideoProvider,
  id: 'XsbeoTu6CYA',
  title: 'Middlefilm demo reel',
  poster: reelPoster,
  posterAlt: 'A man crouches to tend a campfire in a forest at dusk',
};

// Solo se muestran las redes que tengan URL.
export const SOCIALS: { label: string; url: string }[] = [
  { label: 'Instagram', url: 'https://www.instagram.com/middlephotho/' },
  { label: 'LinkedIn', url: 'https://www.linkedin.com/in/ivan-perea-arce-533a44358' },
];

// Lo que hace el estudio (texto de Ivan, corregido; Juan lo revisa). El orden es el de los filtros de Work.
export const PROJECT_TYPES = {
  'short-film': 'Short film',
  documentary: 'Documentary',
  experimental: 'Experimental film',
  'music-video': 'Music video',
  'live-event': 'Live event',
  other: 'Other',
} as const;

export type ProjectType = keyof typeof PROJECT_TYPES;

// Tipos con página y filtro propios ("other" no tiene).
export const TYPE_ORDER: ProjectType[] = ['short-film', 'documentary', 'experimental', 'music-video', 'live-event'];

export const SERVICES: { type: ProjectType; title: string; text: string }[] = [
  { type: 'short-film', title: 'Short films', text: 'We can work with your story, or create one from our own vision.' },
  { type: 'documentary', title: 'Documentaries', text: 'Real stories that want to be told to the world, for people who don\'t know how to tell them yet.' },
  { type: 'experimental', title: 'Experimental films', text: 'Pieces that play with sound and image in unconventional ways, beyond common narrative.' },
  { type: 'music-video', title: 'Music videos', text: 'We help turn your song into something more.' },
  { type: 'live-event', title: 'Live events', text: 'We film concerts and live events so they can be shared with the world.' },
];
