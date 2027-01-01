import {z} from 'zod';
import {followProblem, seriesSchema} from '../../data/series';
import {swimMetres, swimWorkoutSchema} from '../../data/swim';

/** One headline line. Words after a * are coral. Long lines shrink to fit. */
const line = (max: number) => z.string().min(1).max(max + 1);

/**
 * Everything in a narrated swim that can change without touching code. Distances,
 * counts, rest and effort on screen are built from `workout`. Scene lengths are
 * not here on purpose: they follow the narration.
 */
export const swimSchema = z
  .object({
    series: seriesSchema,
    workout: swimWorkoutSchema,
    hookLines: z.array(line(12)).min(1).max(3),
    offerLines: z.array(line(14)).min(1).max(3),
    reassureLines: z.array(line(20)).min(1).max(2),
    reassureNote: z.string().max(24),
    warmUpTitle: z.array(line(18)).length(1),
    mainTitle: z.array(line(18)).min(1).max(2),
    techniqueLines: z.tuple([z.array(line(14)).min(1).max(2), z.array(line(14)).min(1).max(2)]),
    coolDownTitle: z.array(line(18)).length(1),
    cardTitle: z.array(line(18)).length(2),
    cardNote: z.string().max(44),
    endAction: z.array(line(18)).min(1).max(2),
    endLine: z.array(z.string().max(26)).max(2),
    url: z.string().max(18),
    /** The narrated words that start each moment. Change these only if the narration changes. */
    cues: z.object({
      offer: z.string(),
      distance: z.string(),
      reassure: z.string(),
      oneLength: z.string(),
      warmUp: z.string(),
      warmRest: z.string(),
      main: z.string(),
      count: z.string(),
      steady: z.string(),
      mainRest: z.string(),
      focus: z.string(),
      breathing: z.string(),
      strokes: z.string(),
      coolDown: z.string(),
      coolRest: z.string(),
      total: z.string(),
      save: z.string(),
      follow: z.string(),
    }),
    audio: z.boolean(),
  })
  .superRefine((p, ctx) => {
    // The distance promised in the hook must be the distance in the workout
    const said = p.offerLines.join(' ').match(/(\d+) ?m\b/i)?.[1];
    if (said && Number(said) !== swimMetres(p.workout)) ctx.addIssue({code: 'custom', path: ['offerLines'], message: `says ${said}m, but the workout is ${swimMetres(p.workout)}m`});
    const follow = followProblem(p.series, p.endLine);
    if (follow) ctx.addIssue({code: 'custom', path: ['endLine'], message: follow});
  });
export type SwimProps = z.infer<typeof swimSchema>;
