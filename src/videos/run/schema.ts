import {z} from 'zod';
import {runWorkoutSchema} from '../../data/run';
import {followProblem, seriesSchema} from '../../data/series';
import {totalMinutes} from '../../data/workout';

/** One headline line. Words after a * are coral. Long lines shrink to fit. */
const line = (max: number) => z.string().min(1).max(max + 1);

/**
 * Everything in a narrated run that can change without touching code. Minutes,
 * rounds, effort and every graph are built from `workout`. Scene lengths are not
 * here on purpose: they follow the narration.
 */
export const runSchema = z
  .object({
    series: seriesSchema,
    workout: runWorkoutSchema,
    hookLines: z.array(line(13)).min(1).max(3),
    offerLines: z.array(line(13)).min(1).max(3),
    reassureLines: z.array(line(20)).min(1).max(2),
    reassureNote: z.string().max(30),
    warmUpTitle: z.array(line(18)).length(1),
    warmUpNote: z.string().max(28),
    mainTitle: z.array(line(20)).min(1).max(2),
    paceLines: z.array(line(18)).min(1).max(2),
    effortLines: z.array(line(18)).min(1).max(2),
    coolDownTitle: z.array(line(18)).length(1),
    coolDownNote: z.string().max(28),
    cardTitle: z.array(line(18)).length(2),
    cardLevel: z.string().max(12),
    cardKind: z.string().max(12),
    cardNote: z.array(z.string().max(44)).min(1).max(2),
    endAction: z.array(line(18)).min(1).max(2),
    endLine: z.array(z.string().max(26)).max(2),
    url: z.string().max(18),
    /** The narrated words that start each moment. Change these only if the narration changes. */
    cues: z.object({
      offer: z.string(),
      reassure: z.string(),
      whole: z.string(),
      warmUp: z.string(),
      brisk: z.string(),
      main: z.string(),
      rounds: z.string(),
      run: z.string(),
      walk: z.string(),
      pace: z.string(),
      effort: z.string(),
      talk: z.string(),
      coolDown: z.string(),
      relaxed: z.string(),
      total: z.string(),
      save: z.string(),
      follow: z.string(),
    }),
    audio: z.boolean(),
  })
  .superRefine((p, ctx) => {
    // The minutes promised in the hook must be the minutes in the workout
    const said = p.offerLines.join(' ').match(/(\d+)[- ]?min/i)?.[1];
    if (said && Number(said) !== totalMinutes(p.workout)) ctx.addIssue({code: 'custom', path: ['offerLines'], message: `says ${said} minutes, but the workout is ${totalMinutes(p.workout)}`});
    const follow = followProblem(p.series, p.endLine);
    if (follow) ctx.addIssue({code: 'custom', path: ['endLine'], message: follow});
  });
export type RunProps = z.infer<typeof runSchema>;
