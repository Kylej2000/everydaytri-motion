import {clamp, lerp} from '../motion/vec';
import {dot, ease, sub, type V} from '../story/form/v';
import {between, plan, type Plan, type Pose} from '../story/people/pose';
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

// ---- Livelier acting, for episodes with `lively` on. The same beats, played by someone with more going on.

/** Slow, uneven drift between -1 and 1 that never repeats in a shot */
const drift = (t: number, seed: number) => (Math.sin(t * 1.13 + seed * 2.1) + Math.sin(t * 1.91 + seed * 4.7) * 0.6 + Math.sin(t * 3.07 + seed * 1.3) * 0.25) / 1.85;
const chance = (n: number, seed: number) => { const v = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453; return v - Math.floor(v); };
/** A head arrives a little past where it is going, then settles. 0 to 1, at its furthest (about 1.06) when `k` is 0.85. */
const arrive = (k: number) => { const x = Math.max(0, k) * 0.62; return 1 - Math.exp(-5.4 * x) * (Math.cos(6 * x) + 0.9 * Math.sin(6 * x)); };

/**
 * What her body does. Her head sets off before her shoulders and arms and settles after them,
 * her shoulders rise and fall as she breathes, and she is never quite still.
 */
export const livelyActs = (t: number, keys: readonly Beat<Plan>[], over = 0.8, much = 1, seed = 0): Pose => {
  const i = last(keys, t);
  const [at, now] = keys[i]!;
  const was = i === 0 ? now : keys[i - 1]![1];
  const body = i === 0 ? now : between(was, now, ease(t, at + 0.06, at + 0.06 + over));
  const k = i === 0 ? 1 : arrive((t - at) / (over * 0.9));
  const head = (x: 'nod' | 'look' | 'cock', d = 0) => lerp(was[x] ?? d, now[x] ?? d, k);
  const breath = Math.sin(t * 1.9 + seed);
  return plan({
    ...body,
    lean: (body.lean ?? 3) + (breath * 0.5 + drift(t * 0.5, seed + 3) * 1.1) * much,
    tip: (body.tip ?? 0) + drift(t * 0.55, seed + 5) * 1.1 * much,
    shrug: (body.shrug ?? 0) + breath * 0.005 * much,
    nod: head('nod', 4) + (drift(t, seed) * 1.7 + breath * 0.5) * much,
    look: head('look') + drift(t * 0.8, seed + 9) * 2.6 * much,
    cock: head('cock') + drift(t * 0.7, seed + 6) * 2 * much,
  });
};

/** Eyes never rest on one point: they hop a little every half second or so, and hold. */
const hop = (t: number, seed: number): readonly [number, number] => {
  let [n, from] = [0, 0];
  const hold = (k: number) => 0.35 + chance(k, seed) * 0.75;
  while (from + hold(n) < t) { from += hold(n); n++; }
  const spot = (k: number) => [(chance(k, seed + 1) - 0.5) * 0.3, (chance(k, seed + 2) - 0.5) * 0.16] as const;
  const [a, b] = [spot(n - 1), spot(n)];
  const k = ease(t, from, from + 0.07);
  return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
};

/** What her face does. Eyes go first, then brows, then the mouth, as they do in people, with a blink when her eyes travel. */
export const livelyFeels = (t: number, keys: readonly Beat<Look>[], seed = 0, over = 0.34): Expression => {
  const i = last(keys, t);
  const at = keys[i]![0];
  const now = face(keys[i]![1]);
  const was = i === 0 ? now : face(keys[i - 1]![1]);
  const k = (wait: number, takes: number) => (i === 0 ? 1 : ease(t, at + wait, at + wait + takes));
  const [eyes, brows, mouth] = [blend(was, now, k(-0.06, 0.14)), blend(was, now, k(0, over * 0.8)), blend(was, now, k(0.06, over * 1.25))];
  const [x, y] = hop(t, seed);
  const travel = i > 0 && Math.hypot(now.gaze[0] - was.gaze[0], now.gaze[1] - was.gaze[1]) > 0.35 ? 1 - Math.max(0, 1 - Math.abs(t - at - 0.05) / 0.11) : 1;
  const side = seed % 2 ? 1 : -1;
  return {
    ...mouth,
    gaze: [eyes.gaze[0] + x, eyes.gaze[1] + y],
    lids: brows.lids * Math.min(blink(t, seed), travel) + 0.03 * drift(t * 1.4, seed + 2),
    squint: brows.squint,
    browIn: brows.browIn + 0.09 * drift(t * 1.2, seed + 7),
    browOut: brows.browOut + 0.06 * drift(t * 1.1, seed + 8),
    // Nobody's face is the same on both sides
    browLeft: brows.browLeft + side * 0.06 + 0.05 * drift(t, seed + 4),
    skew: clamp(mouth.skew + side * 0.16, -1, 1),
    smile: mouth.smile + 0.035 * drift(t * 1.3, seed + 1),
  };
};

/** Loose hair follows her head a moment late: what it does now, from where her head was just before */
export const trailing = (now: Pose, before: Pose, much = 0.16): V => {
  const turn = sub(now.head.face, before.head.face);
  const roll = sub(now.head.right, before.head.right);
  const limit = (v: number) => clamp(v * much, -0.026, 0.026);
  return [limit(dot(turn, now.head.crown)), 0, limit(-dot(turn, now.head.right) + dot(roll, now.head.crown) * 0.5)];
};
