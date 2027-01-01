import {scaleLinear, scalePoint} from 'd3-scale';
import {random} from 'remotion';
import {ARM, LEG} from '../../../../src/motion/skin';
import {DEG, lerp} from '../../../../src/motion/vec';
import {bone} from '../../../../src/space/figure';
import type {Loft} from '../../../../src/space/loft';
import {RUNNER, type RunnerPose} from '../../../../src/space/runnerPose';
import {add3, mul3, sub3, unit3, v3, type Vec3} from '../../../../src/space/space';

/** The example plan. Every dot on screen is one of these minutes, so the count is never a decoration. */
export const PLAN = {weeks: 8, runs: [30, 30, 45]} as const;
export const PER_WEEK = PLAN.runs.reduce((a, b) => a + b, 0);
export const MINUTES = PLAN.weeks * PER_WEEK;

export type Dot = {readonly week: number; /** Counting runs across all weeks */ readonly run: number; /** Minute within its run */ readonly minute: number; /** 0-1 along its week */ readonly along: number; readonly jitter: readonly [number, number]};
export const DOTS: readonly Dot[] = Array.from({length: PLAN.weeks}, (_, week) =>
  PLAN.runs.flatMap((length, r) =>
    Array.from({length}, (_m, minute): Omit<Dot, 'along'> => ({week, run: week * PLAN.runs.length + r, minute, jitter: [random(`x${week}-${r}-${minute}`) * 2 - 1, random(`y${week}-${r}-${minute}`) * 2 - 1]})),
  ),
)
  .map((list) => list.map((d, i) => ({...d, along: i / (list.length - 1)})))
  .flat();

export type Point = {readonly x: number; readonly y: number};

// ---- Columns: one a run, two dots wide, a gap after each week
const RUNS = PLAN.weeks * PLAN.runs.length;
const columns = scalePoint<number>().domain(Array.from({length: RUNS}, (_, i) => i)).range([110, 930]);
export const FLOOR = 1120;
export const ROW = 21;
export const columnX = (run: number) => columns(run)! + (Math.floor(run / 3) - 3.5) * 7;
export const inColumn = (d: Dot): Point => ({x: columnX(d.run) + (d.minute % 2 ? 8 : -8), y: FLOOR - Math.floor(d.minute / 2) * ROW});

// ---- Heart rate against pace
export const PLOT = {left: 130, right: 930, top: 470, bottom: 1130} as const;
export const paceX = scaleLinear().domain([0, 1]).range([PLOT.left, PLOT.right]);
export const heartY = scaleLinear().domain([0, 1]).range([PLOT.bottom, PLOT.top]);
/** Gains come quickly at first, then slow down */
export const gained = (week: number) => 0.33 * (1 - Math.exp(-week / 3.2));
/** Share of the axis. At any one pace the heart works less as the weeks go by; the shape of the line stays the same. */
export const heart = (pace: number, week: number) => {
  const u = pace - gained(week);
  return 0.3 + 0.62 * u + 0.16 * u * u;
};
/** The pace at which a given week reaches a given heart rate: the line above, solved for pace */
export const paceAt = (level: number, week: number) => gained(week) + (-0.62 + Math.sqrt(0.62 ** 2 - 4 * 0.16 * (0.3 - level))) / (2 * 0.16);
export const onLine = (d: Dot): Point => {
  const pace = lerp(gained(d.week) * 0.72 + 0.02, 0.72 + gained(d.week) * 0.8, d.along);
  return {x: paceX(pace), y: heartY(heart(pace, d.week)) + d.jitter[1] * 2.5};
};

// ---- The runner
type Seat = {readonly part: number; readonly t: number; readonly s: number};
const along = (loft: Loft, t: number, s: number): Vec3 => {
  const x = t * (loft.length - 1);
  const i = Math.min(loft.length - 2, Math.floor(x));
  const [a, b, k] = [loft[i]!, loft[i + 1]!, x - i];
  const f = lerp(a.f, b.f, k);
  const back = lerp(a.b, b.b, k);
  const c = v3(lerp(a.c.x, b.c.x, k), lerp(a.c.y, b.c.y, k), lerp(a.c.z, b.c.z, k));
  return add3(c, mul3(a.front, s >= 0 ? s * f : s * back));
};
const TORSO: readonly (readonly [number, number, number])[] = [[-95, 62, 74], [-50, 82, 100], [0, 88, 102], [80, 86, 88], [160, 92, 90], [250, 104, 104], [340, 102, 112], [420, 84, 98], [490, 56, 62], [560, 48, 50]];
const HEAD: readonly (readonly [number, number, number])[] = [[-96, 46, 30], [-60, 84, 62], [-20, 92, 92], [20, 96, 100], [60, 92, 100], [96, 72, 82], [122, 34, 40]];
/** Body parts seen from the side: lofts to fill with dots, far side first. */
const partsOf = (pose: RunnerPose): readonly {readonly loft: Loft; readonly far: boolean}[] => {
  const spine: Loft = TORSO.map(([u, f, b]) => ({c: add3(pose.hips, mul3(pose.axis, u)), front: pose.frame(0.5).belly, side: pose.frame(0.5).right, f, b, w: 1}));
  const head: Loft = HEAD.map(([u, f, b]) => ({c: add3(pose.head.ear, mul3(pose.head.crown, u)), front: pose.head.face, side: pose.head.right, f, b, w: 1}));
  const limbs = ([1, 0] as const).flatMap((i) => {
    const leg = pose.legs[i];
    const arm = pose.arms[i];
    const inner = mul3(arm.bow, -1);
    const ahead = v3(Math.cos(leg.pitch * DEG), Math.sin(leg.pitch * DEG), 0);
    const up = v3(ahead.y, -ahead.x, 0);
    const foot: Loft = [[-58, 20, 62], [-10, 30, 74], [60, 8, 74], [130, -18, 72], [186, -40, 68]].map(([x, f, b]) => ({c: add3(leg.ankle, mul3(ahead, x)), front: up, side: v3(0, 0, 1), f, b, w: 1}));
    const hand = unit3(sub3(arm.wrist, arm.elbow));
    const far = i === 1;
    return [
      {loft: bone(leg.hip, leg.knee, leg.front, LEG, 0, 1.06), far},
      {loft: bone(leg.knee, leg.ankle, leg.front, LEG, 1, 1.06), far},
      {loft: foot, far},
      {loft: bone(arm.shoulder, arm.elbow, inner, ARM, 0, 1.15), far},
      {loft: [...bone(arm.elbow, arm.wrist, inner, ARM, 1, 1.1), {c: add3(arm.wrist, mul3(hand, 90)), front: unit3(inner), side: v3(0, 0, 1), f: 30, b: 30, w: 1}], far},
    ];
  });
  return [...limbs.slice(0, 5), {loft: spine, far: false}, {loft: head, far: false}, ...limbs.slice(5)];
};

/** [length, width] of each part in millimetres, in the order of `partsOf` */
const SIZES = [[430, 150], [430, 95], [240, 95], [290, 85], [330, 65], [655, 185], [218, 180], [430, 150], [430, 95], [240, 95], [290, 85], [330, 65]] as const;
/** Scattered the way a pointillist would: each new dot takes the emptiest of a few random places, so there are no clumps and no rows */
const SEATS: readonly Seat[] = (() => {
  const total = SIZES.reduce((sum, [l, w]) => sum + l * w, 0);
  const seats: Seat[] = [];
  SIZES.forEach(([l, w], part) => {
    const count = part === SIZES.length - 1 ? MINUTES - seats.length : Math.round(((l * w) / total) * MINUTES);
    const own: Seat[] = [];
    for (let i = 0; i < count; i++) {
      let [best, room] = [{part, t: 0.5, s: 0}, -1];
      for (let k = 0; k < 24; k++) {
        const seat = {part, t: random(`t${part}-${i}-${k}`), s: random(`s${part}-${i}-${k}`) * 2 - 1};
        const near = Math.min(1e9, ...own.map((o) => Math.hypot((o.t - seat.t) * l, ((o.s - seat.s) * w) / 2)));
        if (near > room) [best, room] = [seat, near];
      }
      own.push(best);
    }
    seats.push(...own);
  });
  // Shuffled, so a week's minutes end up all over the body
  return seats.map((s, i) => [random(`seat${i}`), s] as const).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
})();

export const FIGURE = { ground: 1180, scale: 0.5} as const;
/** `dim` lets the near arm and leg stand out from the body, and the body from the far side */
export const inRunner = (pose: RunnerPose, x: number): readonly (Point & {readonly dim: number})[] => {
  const parts = partsOf(pose);
  return SEATS.map(({part, t, s}) => {
    const {loft, far} = parts[part]!;
    const p = along(loft, t, s * 0.93);
    return {x: x + p.x * FIGURE.scale, y: FIGURE.ground + (p.y - RUNNER.ground) * FIGURE.scale, dim: far ? 0.62 : part === 5 ? 0.34 : 0};
  });
};
