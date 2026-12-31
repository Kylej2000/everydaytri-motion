/** 2D helpers. Units are millimetres; x points forward, y points down (as in SVG). */
export type Vec = {readonly x: number; readonly y: number};

export const DEG = Math.PI / 180;

export const add = (a: Vec, b: Vec): Vec => ({x: a.x + b.x, y: a.y + b.y});
export const sub = (a: Vec, b: Vec): Vec => ({x: a.x - b.x, y: a.y - b.y});
export const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const mod = (v: number, n: number) => ((v % n) + n) % n;

/** Angles run clockwise from "forward", because y points down. */
export const polar = (deg: number, length: number): Vec => ({
  x: Math.cos(deg * DEG) * length,
  y: Math.sin(deg * DEG) * length,
});

export const rotate = (v: Vec, deg: number): Vec => {
  const c = Math.cos(deg * DEG);
  const s = Math.sin(deg * DEG);
  return {x: v.x * c - v.y * s, y: v.x * s + v.y * c};
};

/**
 * Two-bone inverse kinematics: given a hip and an ankle, find the knee.
 * `side` picks which way the joint points (1 = forward for a downward limb).
 */
export const solveJoint = (root: Vec, end: Vec, upper: number, lower: number, side: 1 | -1): Vec => {
  const d = clamp(dist(root, end), Math.abs(upper - lower) + 0.01, upper + lower - 0.01);
  const along = (upper * upper - lower * lower + d * d) / (2 * d);
  const out = Math.sqrt(Math.max(0, upper * upper - along * along));
  const len = dist(root, end) || 1;
  const u = {x: (end.x - root.x) / len, y: (end.y - root.y) / len};
  return {x: root.x + u.x * along + u.y * out * side, y: root.y + u.y * along - u.x * out * side};
};

/** Flexion in degrees: 0 is a straight limb. */
export const flexion = (a: Vec, b: Vec, c: Vec) => {
  const u = sub(a, b);
  const v = sub(c, b);
  const cos = (u.x * v.x + u.y * v.y) / (Math.hypot(u.x, u.y) * Math.hypot(v.x, v.y));
  return 180 - Math.acos(clamp(cos, -1, 1)) / DEG;
};
