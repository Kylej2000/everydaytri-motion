import {burst, curve, loop, type Key} from './curves';
import {clamp, lerp, mod, rotate, type Vec} from './vec';

/**
 * Walking and running, in millimetres. Each gait is described the way a coach
 * would film it: how long a foot stays down, how the heel lands and lifts, how
 * the free leg travels, how the arms hang. Walking is its own gait, not a slow
 * run: one foot is always down, the heel lands first, and the body is highest
 * as it passes over the standing leg. In a run both feet leave the ground and
 * the body is lowest at that same moment.
 *
 * While a foot is down it is fixed to the ground and the ankle rolls over it,
 * so feet cannot skate. Every gait has the same list of numbers, so any two can
 * be mixed, which is how a walk becomes a run.
 *
 * Phase 0 is the right foot landing. The left leg is half a cycle later.
 */
export type Gait = {
  /** Steps a minute, both feet counted */
  readonly cadence: number;
  /** From one landing to the next of the same foot */
  readonly stride: number;
  /** Share of the cycle a foot is down. Above 0.5 is a walk, below it a run. */
  readonly duty: number;
  /** How far ahead of the hips the foot lands, measured at the ankle with the foot flat */
  readonly reach: number;
  /** Hip height: average, how far it rises and falls, and the phase where it is highest */
  readonly hip: readonly [mean: number, swing: number, top: number];
  /** Shift of the hips over the standing foot, and how far each foot lands from the centre line */
  readonly sway: number;
  readonly track: number;
  /** Foot on the ground. Degrees, toes down is positive; times are shares of contact. */
  readonly foot: {readonly land: number; readonly flat: number; readonly lift: number; readonly late: number; readonly off: number};
  /** The free leg at four moments (SWING): ankle ahead of the hips, its height, and foot angle */
  readonly swing: readonly [Moment, Moment, Moment, Moment];
  /** Shoulder swing and elbow bend, each [average, swing], then how far the forearm turns in and the elbow out */
  readonly arm: {readonly shoulder: readonly [number, number]; readonly elbow: readonly [number, number]; readonly inward: number; readonly out: number};
  /** Forward lean, turn of the hips, counter-turn of the shoulders, and drop of the free hip. Degrees. */
  readonly trunk: {readonly lean: number; readonly hips: number; readonly chest: number; readonly drop: number};
};
type Moment = readonly [ahead: number, height: number, pitch: number];
/** When the four moments of the swing happen, as shares of it */
const SWING = [0.18, 0.38, 0.6, 0.82] as const;

export const GAITS = {
  /** An easy stroll: cool-downs and recoveries */
  relaxedWalk: {
    cadence: 104, stride: 1330, duty: 0.62, reach: 292, hip: [915, 14, 0.31], sway: 19, track: 50,
    foot: {land: -19, flat: 0.16, lift: 0.45, late: 25, off: 60},
    swing: [[-335, 226, 54], [-135, 190, 25], [92, 138, 0], [252, 116, -15]],
    arm: {shoulder: [1, 15], elbow: [17, 7], inward: 8, out: 9},
    trunk: {lean: 1.5, hips: 4, chest: 4, drop: 2.5},
  },
  /** Purposeful, arms bent and swinging: warm-ups */
  briskWalk: {
    cadence: 124, stride: 1550, duty: 0.6, reach: 335, hip: [906, 17, 0.305], sway: 16, track: 42,
    foot: {land: -24, flat: 0.15, lift: 0.45, late: 28, off: 65},
    swing: [[-368, 242, 60], [-150, 204, 29], [104, 146, 2], [285, 124, -19]],
    arm: {shoulder: [3, 25], elbow: [52, 16], inward: 14, out: 10},
    trunk: {lean: 3.5, hips: 7, chest: 7, drop: 3},
  },
  /** Short, light steps at a pace for talking */
  easyJog: {
    cadence: 160, stride: 1660, duty: 0.375, reach: 172, hip: [901, 26, 0.4375], sway: 9, track: 30,
    foot: {land: -7, flat: 0.14, lift: 0.44, late: 24, off: 58},
    swing: [[-402, 268, 74], [-262, 318, 70], [-10, 232, 36], [178, 152, 1]],
    arm: {shoulder: [-7, 25], elbow: [88, 9], inward: 24, out: 13},
    trunk: {lean: 5, hips: 6, chest: 8, drop: 3},
  },
  /** Settled endurance running */
  steadyRun: {
    cadence: 168, stride: 2120, duty: 0.335, reach: 198, hip: [896, 30, 0.4175], sway: 8, track: 24,
    foot: {land: -6, flat: 0.13, lift: 0.42, late: 25, off: 62},
    swing: [[-498, 335, 84], [-322, 412, 84], [6, 300, 46], [214, 174, 3]],
    arm: {shoulder: [-7, 32], elbow: [90, 12], inward: 24, out: 13},
    trunk: {lean: 6.5, hips: 7, chest: 10, drop: 3.5},
  },
  /** Quick but still relaxed, for later episodes */
  fastRun: {
    cadence: 180, stride: 2780, duty: 0.27, reach: 212, hip: [893, 30, 0.385], sway: 6, track: 18,
    foot: {land: -3, flat: 0.12, lift: 0.4, late: 26, off: 66},
    swing: [[-570, 392, 94], [-352, 520, 98], [42, 398, 56], [262, 210, 6]],
    arm: {shoulder: [-7, 42], elbow: [92, 16], inward: 22, out: 13},
    trunk: {lean: 8.5, hips: 8, chest: 12, drop: 4},
  },
} as const satisfies Record<string, Gait>;
export type GaitName = keyof typeof GAITS;

const mixAny = (a: unknown, b: unknown, t: number): unknown => {
  if (typeof a === 'number') return lerp(a, b as number, t);
  if (Array.isArray(a)) return a.map((v, i) => mixAny(v, (b as unknown[])[i], t));
  return Object.fromEntries(Object.entries(a as object).map(([k, v]) => [k, mixAny(v, (b as Record<string, unknown>)[k], t)]));
};
/** A gait part of the way between two others */
export const mixGait = (a: Gait, b: Gait, t: number): Gait => (t <= 0 ? a : t >= 1 ? b : (mixAny(a, b, t) as Gait));

/** Metres a second. A share of a stride covered every step. */
export const gaitSpeed = (g: Gait) => ((g.stride / 1000) * g.cadence) / 120;

/** The shoe, seen from the ankle with the foot flat: where it can touch the ground */
export const SHOE = {height: 78, heel: -48, ball: 115, toe: 190, /** How far the toes bend back before they lift, in degrees */ bend: 36} as const;

/** Foot angle through the whole cycle. 0 is flat, toes down is positive. */
export const footPitch = (g: Gait, phase: number) => {
  const {land, flat, lift, late, off} = g.foot;
  const keys: Key[] = [
    [0, land],
    [flat * g.duty, 0, 0],
    [lift * g.duty, 0, 0],
    [lerp(lift, 1, 0.56) * g.duty, late],
    [g.duty, off],
    ...SWING.map((s, i): Key => [lerp(g.duty, 1, s), g.swing[i]![2]]),
  ];
  return loop(keys, phase);
};

/** How far the toes bend: all the way while the forefoot is on the ground, letting go once it leaves. */
export const toeBend = (g: Gait, phase: number) => {
  const p = mod(phase, 1);
  const held = clamp(footPitch(g, p), 0, SHOE.bend);
  return held * (p <= g.duty ? 1 : 1 - clamp((p - g.duty) / 0.1, 0, 1));
};

/** Where the flat foot is, relative to the hips. It moves back at exactly the speed of the ground. */
export const groundX = (g: Gait, p: number) => g.reach - g.stride * p;

/** The ankle while the foot is down: it turns about the heel, then the ball, then the toes. Height is up from the ground. */
const planted = (g: Gait, p: number): Vec => {
  const pitch = footPitch(g, p);
  const x = groundX(g, p);
  if (pitch <= 0) {
    const arm = rotate({x: SHOE.heel, y: SHOE.height}, pitch);
    return {x: x + SHOE.heel - arm.x, y: arm.y};
  }
  const toes = Math.max(0, pitch - SHOE.bend);
  const fore = rotate({x: SHOE.toe - SHOE.ball, y: 0}, toes);
  const arm = rotate({x: SHOE.ball, y: SHOE.height}, pitch);
  return {x: x + SHOE.toe - fore.x - arm.x, y: fore.y + arm.y};
};

const E = 1e-4;
/** The ankle at any moment: x ahead of the hips, y above the ground */
export const ankleAt = (g: Gait, phase: number): Vec => {
  const p = mod(phase, 1);
  if (p <= g.duty) return planted(g, p);
  const [off, offBefore, land, landAfter] = [planted(g, g.duty), planted(g, g.duty - E), planted(g, 0), planted(g, E)];
  const axis = (k: 'x' | 'y', i: 0 | 1): number =>
    curve(
      [[g.duty, off[k], (off[k] - offBefore[k]) / E], ...SWING.map((s, n): Key => [lerp(g.duty, 1, s), g.swing[n]![i]]), [1, land[k], (landAfter[k] - land[k]) / E]],
      p,
    );
  return {x: axis('x', 0), y: axis('y', 1)};
};

/** Height of the hips above the ground: twice up and down in every cycle */
export const hipRise = (g: Gait, phase: number) => g.hip[0] + g.hip[1] * Math.cos(4 * Math.PI * (phase - g.hip[2]));

/** 0 to 1: how hard each leg muscle works at this point of its own cycle */
export const legEffort = (g: Gait, phase: number) => ({
  glute: burst(phase, g.duty * 0.18, 0.12),
  quad: burst(phase, g.duty * 0.3, 0.13),
  hamstring: burst(phase, 0.95, 0.13),
  calf: burst(phase, g.duty * 0.72, 0.12),
});

/** A plan for a stretch of road: which gait, from when. Changes ease in over `over` seconds. */
export type Leg = {readonly at: number; readonly gait: GaitName; readonly over?: number};
const ease = (t: number) => t * t * (3 - 2 * t);

/** The gait at a moment of a plan */
export const gaitAt = (plan: readonly Leg[], seconds: number): Gait =>
  plan.slice(1).reduce<Gait>((now, leg) => {
    const over = leg.over ?? 1.3;
    return seconds <= leg.at - over / 2 ? now : mixGait(now, GAITS[leg.gait], ease(clamp((seconds - leg.at) / over + 0.5, 0, 1)));
  }, GAITS[plan[0]!.gait]);

/** 0 walking to 1 running, for pictures and sound that follow the movement */
export const runShare = (g: Gait) => clamp((0.56 - g.duty) / 0.14, 0, 1);

const STEP = 1 / 120;
export type Journey = {
  /** Cycles done. 0 is the right foot landing. */
  readonly phase: (seconds: number) => number;
  /** Millimetres travelled */
  readonly travel: (seconds: number) => number;
  readonly gait: (seconds: number) => Gait;
  /** Every landing between two times: when, which foot, and the gait */
  readonly landings: (from: number, to: number) => readonly {readonly at: number; readonly side: 1 | -1; readonly run: number}[];
};

/**
 * Plays a plan from `from` to `to`. The ground is moved by whichever foot is
 * standing on it, so the foot and the road stay together even while the gait
 * is changing.
 */
export const journey = (plan: readonly Leg[], from: number, to: number, start = 0): Journey => {
  const count = Math.ceil((to - from) / STEP) + 2;
  const phases = [start];
  const travels = [0];
  for (let i = 1; i < count; i++) {
    const [a, b] = [gaitAt(plan, from + (i - 1) * STEP), gaitAt(plan, from + i * STEP)];
    const p = phases[i - 1]!;
    const q = p + (((a.cadence + b.cadence) / 2) * STEP) / 120;
    // The most recently landed foot carries the weight
    const foot = mod(p, 0.5);
    const gone = foot <= b.duty && foot + q - p <= 0.5 ? groundX(a, foot) - groundX(b, foot + q - p) : ((a.stride + b.stride) / 2) * (q - p);
    phases.push(q);
    travels.push(travels[i - 1]! + gone);
  }
  const read = (list: readonly number[]) => (seconds: number) => {
    const x = clamp((seconds - from) / STEP, 0, count - 1.001);
    const i = Math.floor(x);
    return lerp(list[i]!, list[i + 1]!, x - i);
  };
  const phase = read(phases);
  return {
    phase,
    travel: read(travels),
    gait: (seconds) => gaitAt(plan, seconds),
    landings: (a, b) => {
      const first = Math.ceil(phase(a) * 2 - 1e-6);
      const last = Math.floor(phase(b) * 2 - 1e-6);
      return Array.from({length: Math.max(0, last - first + 1)}, (_, n) => {
        const half = first + n;
        let [lo, hi] = [a, b];
        for (let k = 0; k < 30; k++) {
          const mid = (lo + hi) / 2;
          if (phase(mid) * 2 < half) lo = mid;
          else hi = mid;
        }
        return {at: hi, side: mod(half, 2) === 0 ? 1 : -1, run: runShare(gaitAt(plan, hi))} as const;
      });
    },
  };
};
