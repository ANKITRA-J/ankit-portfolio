import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    order: z.number(),
    slot: z.string(),
    title: z.string(),
    shortTitle: z.string(),
    codename: z.string(),
    area: z.enum(['FPGA', 'CPU', 'GPU', 'AI', 'SYS']),
    type: z.enum(['wasm', 'sim', 'video', 'web', 'info']),
    demoId: z
      .enum([
        'pyrocore',
        'shrikefly',
        'quantum-shrike',
        'shrikenigma',
        'shrike-scope',
        'shrike-print',
        'dancing-crab',
        'stack16',
        'freedoom',
      ])
      .optional(),
    mediaUrl: z.string().optional(),
    posterUrl: z.string().optional(),
    mediaCaption: z.string().optional(),
    mediaIsVideo: z.boolean().default(false),
    oneLineResult: z.string(),
    tags: z.array(z.string()),
    shellColor: z.string(),
    labelAccent: z.string(),
    labelInk: z.string().default('#1f1e1c'),
    artVariant: z.enum([
      'neurons',
      'quantum',
      'fireworks',
      'rotors',
      'scope',
      'bridge',
      'crab',
      'blocks',
      'doom',
    ]),
    repoUrl: z.string().url().optional(),
    liveUrl: z.string().url().optional(),
    updatedAt: z.string(),
    problem: z.string(),
    role: z.string(),
    design: z.string(),
    results: z.array(z.object({ label: z.string(), value: z.string() })),
    wouldChange: z.string(),
    hidden: z.boolean().default(false),
    featuredChip: z.enum(['AI', 'FPGA', 'GPU', 'CPU']).optional(),
  }),
});

export const collections = { projects };
