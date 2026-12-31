import {z} from 'zod';
import {workoutSchema} from '../../data/workout';

/** One headline line. Words after a * are coral. Long lines shrink to fit. */
const line = (max: number) => z.string().min(1).max(max + 1);

/**
 * Everything in a workout video that can change without touching code.
 * Times, rounds and effort on screen are all built from `workout`, so they
 * cannot disagree with the graph.
 */
export const workoutVideoSchema = z.object({
  workout: workoutSchema,
  hookLines: z.array(line(14)).min(1).max(3),
  promise: z.array(z.string().max(24)).max(2),
  warmUpTitle: z.array(line(14)).length(1),
  warmUpNote: z.string().max(46),
  mainTitle: z.array(line(14)).min(1).max(2),
  mainNote: z.string().max(46),
  coolDownTitle: z.array(line(14)).length(1),
  coolDownNote: z.string().max(50),
  summaryTitle: z.array(line(21)).length(2),
  cardLabel: z.string().max(34),
  endAction: z.array(line(18)).min(1).max(2),
  endLine: z.array(z.string().max(26)).max(2),
  url: z.string().max(18),
  audio: z.boolean(),
});
export type WorkoutVideoProps = z.infer<typeof workoutVideoSchema>;
