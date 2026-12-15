import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { PROJECT_TYPES } from './config';

// Esquema de un proyecto (documento 5 del plano). El build falla si falta un campo obligatorio o un alt.
const alt = z.string().trim().min(1, 'alt is required');

const work = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/work' }),
  schema: ({ image }) =>
    z.object({
      title: z.string().min(1),
      slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'slug: lowercase words joined by hyphens'),
      type: z.enum(Object.keys(PROJECT_TYPES) as [keyof typeof PROJECT_TYPES, ...(keyof typeof PROJECT_TYPES)[]]),
      // Opcional (2026-12-14): los pósters no traen el año; si falta, no se muestra.
      year: z.number().int().min(1990).max(2100).optional(),
      role: z.string().min(1),
      logline: z.string().min(1).max(160),
      cover: image(),
      coverAlt: alt,
      // YouTube o Vimeo (CSP: frame-src de netlify.toml). El id solo admite letras, números, - y _ (CN-002).
      video: z.object({ provider: z.enum(['youtube', 'vimeo']), id: z.string().regex(/^[A-Za-z0-9_-]+$/) }).optional(),
      runtime: z.string().optional(),
      client: z.string().optional(),
      production: z.string().optional(),
      credits: z.array(z.object({ role: z.string(), name: z.string() })).optional(),
      stills: z.array(z.object({ src: image(), alt })).optional(),
      // year opcional (2026-12-14): la nominación al Donny Award llegó sin año.
      laurels: z.array(z.object({ festival: z.string(), year: z.number().int().optional(), award: z.string().optional() })).optional(),
      press: z.array(z.object({ outlet: z.string(), url: z.url({ protocol: /^https?$/ }), quote: z.string().optional() })).optional(),
      featured: z.boolean().default(false),
      order: z.number().optional(),
      draft: z.boolean().default(false),
    }),
});

export const collections = { work };
