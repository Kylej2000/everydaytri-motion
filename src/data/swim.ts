import {z} from 'zod';
import {formatRpe} from './workout';

const range = (min: number, max: number) =>
  z.tuple([z.number().min(min).max(max), z.number().min(min).max(max)]).refine(([a, b]) => b >= a, {message: 'write the lower number first'});

/** One part of a swim session: a number of swims of the same distance, with rest between them. */
const swimSet = z.object({
  name: z.string().min(1).max(12),
  reps: z.number().int().min(1).max(16),
  metres: z.number().int().positive().max(400),
  effort: z.string().min(1).max(10),
  /** A plainer word for the card, if the scene uses a softer one */
  cardEffort: z.string().min(1).max(10).optional(),
  rpe: range(1, 10),
  /** Seconds between swims, or null for "as needed" */
  rest: range(5, 120).nullable(),
});
export type SwimSet = z.infer<typeof swimSet>;

/** A structured pool session. Every distance, count and total on screen is worked out from this. */
export const swimWorkoutSchema = z
  .object({
    /** Length of the pool in metres */
    pool: z.union([z.literal(25), z.literal(50)]),
    level: z.string().min(1).max(12),
    stroke: z.string().min(1).max(12),
    warmUp: swimSet,
    main: swimSet,
    coolDown: swimSet,
  })
  .superRefine((w, ctx) => {
    for (const key of ['warmUp', 'main', 'coolDown'] as const) {
      if (w[key].metres % w.pool !== 0) ctx.addIssue({code: 'custom', path: [key, 'metres'], message: `${w[key].metres} m does not end at a wall in a ${w.pool} m pool`});
    }
    if (swimLengths(w) > 40) ctx.addIssue({code: 'custom', path: ['main', 'reps'], message: 'more than 40 lengths is too many to read on a phone'});
  });
export type SwimWorkout = z.infer<typeof swimWorkoutSchema>;
export type SwimPart = 'warmUp' | 'main' | 'coolDown';
export const SWIM_PARTS: readonly SwimPart[] = ['warmUp', 'main', 'coolDown'];

type Sets = Pick<SwimWorkout, 'pool' | SwimPart>;
export const setMetres = (s: SwimSet) => s.reps * s.metres;
export const setLengths = (s: SwimSet, pool: number) => setMetres(s) / pool;
export const swimMetres = (w: Sets) => SWIM_PARTS.reduce((n, p) => n + setMetres(w[p]), 0);
export const swimLengths = (w: Sets) => swimMetres(w) / w.pool;
/** Lengths swum before this part begins */
export const lengthsBefore = (w: Sets, part: SwimPart) => SWIM_PARTS.slice(0, SWIM_PARTS.indexOf(part)).reduce((n, p) => n + setLengths(w[p], w.pool), 0);

/** One entry per length, in order */
export const lengthList = (w: SwimWorkout) => SWIM_PARTS.flatMap((part) => Array.from({length: setLengths(w[part], w.pool)}, (_, i) => ({part, number: i + 1, effort: (w[part].rpe[0] + w[part].rpe[1]) / 2})));

/** "4 × 25m" */
export const formatSet = (s: SwimSet) => `${s.reps} × ${s.metres}m`;
export const formatRest = (s: SwimSet, unit = 'sec') => (s.rest ? `${formatRpe(s.rest)} ${unit} rest` : 'Rest as needed');
