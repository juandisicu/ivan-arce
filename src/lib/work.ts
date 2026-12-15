import { getCollection } from 'astro:content';

// Proyectos publicados, en el orden del sitio: `order` primero, luego los más recientes.
export async function getProjects() {
  const projects = await getCollection('work', ({ data }) => !data.draft);
  return projects.sort((a, b) => (a.data.order ?? 99) - (b.data.order ?? 99) || (b.data.year ?? 0) - (a.data.year ?? 0));
}
