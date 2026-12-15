// Fotos de Ivan para la portada (pedido de Juan, 2026-12-14), en el orden en que las mandó.
// Originales en material/ivan/; aquí van reducidas a 2400 px y sin EXIF. Astro genera AVIF/WebP.
import type { ImageMetadata } from 'astro';

const archivos = import.meta.glob<{ default: ImageMetadata }>('../assets/fotos/*.jpg', { eager: true });

const ALT: Record<string, string> = {
  '01-arboles-ciudad-bn': 'Black and white double exposure of trees and the Toronto skyline by the water',
  '02-moto-bn': "Black and white close-up of a motorcycle's handlebar, mirror and speedometer",
  '03-tunel-bn': 'Black and white path leading into a tunnel covered in vines',
  '04-tulipanes-vestido': 'A woman in a white dress in a field of red tulips under a cloudy sky',
  '05-tulipanes': 'Red tulips in a tulip field, with visitors and a wooden pergola behind',
  '06-frisbee-lanzamiento': 'Ultimate frisbee player in a red Toronto jersey lunging to throw the disc in a stadium',
  '07-sendero-bosque': 'Dirt trail through a dense green forest',
  '08-frisbee-atrapada': 'Player in a white tank top catching a frisbee',
  '09-frisbee-salto': 'Ultimate frisbee players from two teams jumping for the disc',
  '10-perro-frisbee': 'Border collie leaping over a woman holding up a frisbee',
  '11-luna': 'Orange full moon over the lights of a city at night',
  '12-caballos-tunel': 'Silhouettes of horses seen from inside a dark tunnel',
  '13-garza': 'Great blue heron on a fallen branch, reflected in the water',
  '14-pato': 'Close-up of a mallard duck on green water',
  '15-carbonero': 'Black-capped chickadee in flight with its wings spread',
  '16-ganso': 'Canada goose resting with a gosling tucked under its wing',
  '17-paraguas': 'Person with a red umbrella at the end of a rocky pier on a grey lake',
  '18-bisonte': "Close-up of a bison's eye",
  '19-frisbee-equipo': 'Toronto ultimate frisbee players in red running onto the field',
};

export const FOTOS = Object.entries(archivos)
  .map(([ruta, mod]) => {
    const nombre = ruta.split('/').pop()!.replace(/\.jpg$/, '');
    const alt = ALT[nombre];
    if (!alt) throw new Error(`Falta el texto alternativo de la foto ${nombre}`);
    return { nombre, src: mod.default, alt };
  })
  .sort((a, b) => a.nombre.localeCompare(b.nombre));
