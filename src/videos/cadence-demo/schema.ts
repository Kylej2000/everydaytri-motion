import {z} from 'zod';

/** Everything in this video that can change without touching code. Edit content/CadenceDemo.json. */
export const cadenceDemoSchema = z
  .object({
    hookLines: z.array(z.string().max(12)).min(1).max(4),
    promise: z.string().max(60),
    watts: z.number().min(50).max(500),
    crankMm: z.number().min(140).max(185),
    slowRpm: z.number().int().min(50).max(110),
    fastRpm: z.number().int().min(50).max(110),
    compareTitle: z.array(z.string().max(18)).max(2),
    graphTitle: z.array(z.string().max(18)).max(2),
    takeaway: z.string().max(90),
    endLine: z.string().max(60),
    url: z.string().max(30),
    audio: z.boolean(),
  })
  .refine((c) => c.fastRpm > c.slowRpm, {message: 'fastRpm must be higher than slowRpm'});

export type CadenceDemoProps = z.infer<typeof cadenceDemoSchema>;
