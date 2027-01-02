import {lerp} from '../motion/vec';
import {ease} from '../story/form/v';
import {between, type Plan, type Pose} from '../story/people/pose';
import {blend, blink, FEELING, type Expression, type Feeling} from './face';
import {alive} from './poses';

/**
 * Acting. A shot says what she does and feels at a few moments, in seconds,
 * and everything between is worked out: bodies ease, faces change a little
 * quicker than bodies, and she blinks.
 */
export type Beat<T> = readonly [at: number, to: T];
const last = <T,>(keys: readonly Beat<T>[], t: number) => Math.max(0, keys.findLastIndex(([at]) => t >= at));

/** What her body does. Each change takes `over` seconds. */
export const acts = (t: number, keys: readonly Beat<Plan>[], over = 0.8, much = 1): Pose => {
  const i = last(keys, t);
  const k = i === 0 ? 1 : ease(t, keys[i]![0], keys[i]![0] + over);
  const now = keys[i]![1];
  // A change that starts before the last one finished carries on from the pose it was going to
  return alive(k >= 1 ? now : between(keys[i - 1]![1], now, k), t, much);
};

export type Look = Feeling | readonly [Feeling, Partial<Expression>];
const face = (l: Look): Expression => (typeof l === 'string' ? FEELING[l] : {...FEELING[l[0]], ...l[1]});
/** What her face does, with blinking. `seed` keeps her blinks different from shot to shot. */
export const feels = (t: number, keys: readonly Beat<Look>[], seed = 0, over = 0.38): Expression => {
  const i = last(keys, t);
  const e = i === 0 ? face(keys[0]![1]) : blend(face(keys[i - 1]![1]), face(keys[i]![1]), ease(t, keys[i]![0], keys[i]![0] + over));
  return {...e, lids: e.lids * blink(t, seed)};
};
/** A slow move between two values across a shot */
export const glide = (t: number, seconds: number, a: number, b: number) => lerp(a, b, ease(t, -0.5, seconds + 0.5));
