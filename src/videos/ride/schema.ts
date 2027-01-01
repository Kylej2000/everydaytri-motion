import {z} from 'zod';
import {followProblem, seriesSchema} from '../../data/series';
import {mainSetMinutes, totalMinutes, workoutSchema} from '../../data/workout';

/** One headline line. Words after a * are coral. Long lines shrink to fit. */
const line = (max: number) => z.string().min(1).max(max + 1);

const NUMBERS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
/** The first whole number in a line, as digits or a word. */
const numberIn = (text: string) => {
  const found = text.toLowerCase().match(new RegExp(`\\b(\\d+|${NUMBERS.join('|')})\\b`))?.[1];
  return found === undefined ? null : /\d/.test(found) ? Number(found) : NUMBERS.indexOf(found) + 1;
};

/** Sessions the camera and the workout landscape have been checked with. */
const rideWorkout = workoutSchema
  .refine((w) => w.sport === 'bike', {message: 'this template draws a cyclist, so sport must be "bike"'})
  .refine((w) => w.rounds >= 2 && w.rounds <= 5, {message: 'this template shows 2 to 5 rounds'})
  .refine((w) => w.warmUp.minutes >= 5, {message: 'the warm-up must be 5 minutes or more'})
  .refine((w) => w.work.minutes >= 2 && w.recover.minutes >= 1, {message: 'rounds need 2 minutes or more of work and 1 or more of recovery'})
  .refine((w) => mainSetMinutes(w) <= 30, {message: 'the main set must be 30 minutes or less, or the rounds become too small to read'});

/**
 * Everything in a narrated ride that can change without touching code. Minutes,
 * rounds and effort on screen are built from `workout`. Scene lengths are not
 * here on purpose: they follow the narration.
 */
export const rideSchema = z.object({
  series: seriesSchema,
  workout: rideWorkout,
  hookLines: z.array(line(14)).min(1).max(3),
  promise: z.string().max(18),
  warmUpTitle: z.array(line(18)).length(1),
  mainTitle: z.array(line(18)).length(1),
  feelTitle: z.tuple([line(18), line(18)]),
  coolDownTitle: z.array(line(18)).length(1),
  simpleTitle: z.tuple([z.array(line(16)).min(1).max(2), z.array(line(16)).min(1).max(2)]),
  indoorNote: z.string().max(30),
  cardTitle: z.array(line(18)).length(2),
  cardLevel: z.string().min(1).max(12),
  cardPlace: z.string().min(1).max(14),
  cardNote: z.string().max(44),
  endAction: z.array(line(18)).min(1).max(2),
  endLine: z.array(z.string().max(26)).max(2),
  url: z.string().max(18),
  /** The narrated words that start each moment. Change these only if the narration changes. */
  cues: z.object({
    sweep: z.string(),
    promise: z.string(),
    warmUp: z.string(),
    main: z.string(),
    rounds: z.string(),
    work: z.string(),
    recover: z.string(),
    feel: z.string(),
    harder: z.string(),
    control: z.string(),
    coolDown: z.string(),
    simple: z.string(),
    simpleToo: z.string(),
    summary: z.string(),
    save: z.string(),
  }),
  audio: z.boolean(),
}).superRefine((p, ctx) => {
  // Words must agree with the workout they describe
  const total = numberIn(p.promise);
  if (total !== null && total !== totalMinutes(p.workout)) ctx.addIssue({code: 'custom', path: ['promise'], message: `says ${total}, but the workout is ${totalMinutes(p.workout)} minutes`});
  const rounds = numberIn(p.mainTitle[0]!.replace(/^\d+\. */, ''));
  if (rounds !== null && rounds !== p.workout.rounds) ctx.addIssue({code: 'custom', path: ['mainTitle'], message: `says ${rounds}, but the workout has ${p.workout.rounds} rounds`});
  const follow = followProblem(p.series, p.endLine);
  if (follow) ctx.addIssue({code: 'custom', path: ['endLine'], message: follow});
});
export type RideProps = z.infer<typeof rideSchema>;
