import {clamp, lerp} from '../../motion/vec';

/** Story space is in metres: x and z lie on the ground, y is up. */
export type V = readonly [number, number, number];

export const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: V): V => mul(a, 1 / (len(a) || 1));
export const mix = (a: V, b: V, t: number): V => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** `p` plus any number of steps along directions: along(p, [dir, 0.1], [other, -0.02]) */
export const along = (p: V, ...steps: readonly (readonly [V, number])[]): V => steps.reduce((at, [d, n]) => add(at, mul(d, n)), p);
/** The part of `v` square to a unit direction */
export const square = (v: V, to: V): V => unit(sub(v, mul(to, dot(v, to))));
/** Turned about the upright axis, in degrees: positive turns x towards -z */
export const yaw = (p: V, deg: number): V => {
  const [c, s] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
  return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
};
/** Soft start and stop between two times */
export const ease = (t: number, from = 0, to = 1) => {
  const k = clamp((t - from) / (to - from || 1), 0, 1);
  return k * k * (3 - 2 * k);
};
