import {curve} from '../motion/curves';
import type {LimbShape} from '../motion/skin';
import {lerp} from '../motion/vec';
import {smoothRows, type Loft, type Section} from './loft';
import {add3, cross3, dot3, lerp3, mul3, sub3, unit3, type Vec3} from './space';

/** The building blocks every EverydayTri athlete is made from, so they all share one body. */
export const away = (p: Vec3, by: Vec3, n: number) => add3(p, mul3(by, n));
/** The part of `v` square to a direction */
export const square = (v: Vec3, to: Vec3) => unit3(sub3(v, mul3(to, dot3(v, to))));

/** One bone of a limb, in any direction, thickened with the same widths for every athlete. */
export const bone = (a: Vec3, b: Vec3, front: Vec3, shape: LimbShape, from: number, scale: number, overrun = 0): Loft => {
  const dir = unit3(sub3(b, a));
  const f0 = square(front, dir);
  const side = cross3(f0, dir);
  return Array.from({length: 13}, (_, i): Section => {
    const t = lerp(0, 1 + overrun, i / 12);
    const s = from + Math.min(1, t);
    const f = curve(shape.front, s) * scale;
    const k = curve(shape.back, s) * scale;
    return {c: lerp3(a, b, t), front: f0, side, f, b: k, w: ((f + k) / 2) * 1.02};
  });
};

export type Rows = readonly (readonly [number, number, number, number])[];

/** A form that runs from one point along a direction: [along, front, back, half-width] */
export const form = (at: Vec3, dir: Vec3, front: Vec3, side: Vec3, rows: Rows, per = 3): Loft =>
  smoothRows(rows, per).map(([x = 0, f = 0, b = 0, w = 0]) => ({c: away(at, dir, x), front, side, f, b, w}));

/** Distance along a table of rows as a share of it, which is how patches are placed */
export const alongRows = (rows: Rows, u: number) => {
  const i = rows.findIndex((t) => t[0] > u);
  const [a, b] = [rows[i - 1]![0], rows[i]![0]];
  return (i - 1 + (u - a) / (b - a)) / (rows.length - 1);
};
