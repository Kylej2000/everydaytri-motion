import {z} from 'zod';
import {workoutSchema} from '../../data/workout';

/** One headline line. Words after a * are coral. Long lines shrink to fit. */
const line = (max: number) => z.string().min(1).max(max + 1);

/**
 * Everything in a narrated ride that can change without touching code. Minutes,
 * rounds and effort on screen are built from `workout`. Scene lengths are not
 * here on purpose: they follow the narration.
 */
export const rideSchema = z.object({
  workout: workoutSchema,
  hookLines: z.array(line(14)).min(1).max(3),
  promise: z.string().max(18),
  warmUpTitle: z.array(line(18)).length(1),
  mainTitle: z.array(line(18)).length(1),
  feelTitle: z.tuple([line(18), line(18)]),
  coolDownTitle: z.array(line(18)).length(1),
  simpleTitle: z.tuple([z.array(line(16)).min(1).max(2), z.array(line(16)).min(1).max(2)]),
  indoorNote: z.string().max(30),
  summaryTitle: z.array(line(21)).length(2),
  cardLabel: z.string().max(34),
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
});
export type RideProps = z.infer<typeof rideSchema>;
