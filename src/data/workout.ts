import {z} from 'zod';

/** RPE: how hard it feels, 1 to 10. Written as [low, high]. */
const rpe = z.tuple([z.number().min(1).max(10), z.number().min(1).max(10)]).refine(([a, b]) => b >= a, {message: 'write the lower number first'});
const minutes = z.number().positive().max(120);
const block = z.object({minutes, effort: z.string().min(1).max(10), rpe});

/** One structured session: a warm-up, repeated rounds and a cool-down. Works for swim, bike and run. */
export const workoutSchema = z.object({
  sport: z.enum(['swim', 'bike', 'run']),
  warmUp: block,
  rounds: z.number().int().min(1).max(8),
  work: block,
  recover: block,
  coolDown: block,
});
export type Workout = z.infer<typeof workoutSchema>;

export type Phase = 'warmUp' | 'work' | 'recover' | 'coolDown';
export type Segment = {
  readonly phase: Phase;
  /** 1-based, only inside the main set */
  readonly round?: number;
  readonly start: number;
  readonly minutes: number;
  /** Effort at the start and end of the segment. Warm-ups build and cool-downs ease off. */
  readonly from: number;
  readonly to: number;
};

const middle = ([a, b]: readonly [number, number]) => (a + b) / 2;

export const segments = (w: Workout): Segment[] => {
  const list: Omit<Segment, 'start'>[] = [{phase: 'warmUp', minutes: w.warmUp.minutes, from: w.warmUp.rpe[0], to: w.warmUp.rpe[1]}];
  for (let round = 1; round <= w.rounds; round++) {
    list.push({phase: 'work', round, minutes: w.work.minutes, from: middle(w.work.rpe), to: middle(w.work.rpe)});
    list.push({phase: 'recover', round, minutes: w.recover.minutes, from: middle(w.recover.rpe), to: middle(w.recover.rpe)});
  }
  list.push({phase: 'coolDown', minutes: w.coolDown.minutes, from: w.coolDown.rpe[1], to: w.coolDown.rpe[0]});
  let start = 0;
  return list.map((s) => {
    const out = {...s, start};
    start += s.minutes;
    return out;
  });
};

export const mainSetMinutes = (w: Workout) => w.rounds * (w.work.minutes + w.recover.minutes);
export const totalMinutes = (w: Workout) => w.warmUp.minutes + mainSetMinutes(w) + w.coolDown.minutes;

/** "2–3", or "5" when both ends match. */
export const formatRpe = ([a, b]: readonly [number, number]) => (a === b ? String(a) : `${a}–${b}`);

export const ACTIVITY = {swim: 'swimming', bike: 'cycling', run: 'running'} as const satisfies Record<Workout['sport'], string>;
