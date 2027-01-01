import {color} from '../brand/tokens';
import {workoutSchema, type Workout} from './workout';

/** A run-walk session: the same structure as every workout, where each block says whether it is run or walked. */
export const runWorkoutSchema = workoutSchema.superRefine((w, ctx) => {
  if (w.sport !== 'run') ctx.addIssue({code: 'custom', path: ['sport'], message: 'must be "run"'});
  for (const part of ['warmUp', 'work', 'recover', 'coolDown'] as const) {
    if (!/(walk|jog|run)$/.test(w[part].effort)) ctx.addIssue({code: 'custom', path: [part, 'effort'], message: 'must end in walk, jog or run, such as "easy run"'});
  }
});

export const isRunning = (effort: string) => /(jog|run)$/.test(effort);
/** Coral is running, teal is walking, everywhere */
export const moveColor = (effort: string) => (isRunning(effort) ? color.coral : color.teal);
/** "brisk walk" becomes "brisk walking", "easy run" becomes "easy running" */
export const doing = (effort: string) => effort.replace(/run$/, 'runn').replace(/jog$/, 'jogg') + 'ing';
export const formatMinutes = (n: number) => `${n} ${n === 1 ? 'minute' : 'minutes'}`;
/** Seconds as a watch shows them: 42 is "0:42" */
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** Where a moment of the main set falls: which round, and whether it is the work or the recovery */
export const roundAt = (w: Workout, minute: number) => {
  const length = w.work.minutes + w.recover.minutes;
  const index = Math.min(w.rounds - 1, Math.max(0, Math.floor(minute / length + 1e-9)));
  return {round: index + 1, part: minute - index * length < w.work.minutes - 1e-9 ? ('work' as const) : ('recover' as const)};
};
