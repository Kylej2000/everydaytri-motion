import {DEG, add, clamp, lerp, polar, type Vec} from './vec';
import {curve, type Key} from './curves';

/**
 * Turns a two-bone limb into a body shape. A limb is measured from 0 (hip or
 * shoulder) through 1 (knee or elbow) to 2 (ankle or wrist), and across from
 * -1 (back edge) to 1 (front edge). Skin, shorts, shading and muscles are all
 * bands of the same limb, so they always bend together.
 */
export type LimbShape = {front: readonly Key[]; back: readonly Key[]};
export type Limb = {a: Vec; b: Vec; c: Vec; shape: LimbShape; scale?: number};
export type Band = {from: number; to: number; inner: number; outer: number; cap?: boolean};

export const LEG: LimbShape = {
  front: [[0, 74], [0.15, 80], [0.35, 79], [0.55, 71], [0.75, 58], [0.9, 50], [1, 50], [1.1, 45], [1.25, 40], [1.5, 34], [1.75, 27], [1.9, 26], [2, 29]],
  back: [[0, 88], [0.15, 86], [0.35, 77], [0.55, 63], [0.75, 51], [0.9, 45], [1, 42], [1.12, 47], [1.27, 58], [1.42, 55], [1.6, 39], [1.8, 28], [1.92, 27], [2, 31]],
};

export const ARM: LimbShape = {
  front: [[0, 48], [0.2, 50], [0.45, 45], [0.7, 36], [0.9, 32], [1, 31], [1.12, 36], [1.3, 36], [1.6, 28], [1.85, 22], [2, 21]],
  back: [[0, 48], [0.2, 48], [0.45, 42], [0.7, 36], [0.9, 32], [1, 33], [1.12, 36], [1.3, 34], [1.6, 26], [1.85, 21], [2, 20]],
};

const heading = (from: Vec, to: Vec) => Math.atan2(to.y - from.y, to.x - from.x) / DEG;
const FAN = 0.07;

/** One long edge of a band, as points from `from` to `to`. */
export const limbEdge = (limb: Limb, across: number, from: number, to: number, steps = 34): Vec[] => {
  const {a, b, c, shape, scale = 1} = limb;
  const side = across >= 0 ? 1 : -1;
  const h1 = heading(a, b);
  const turn = ((heading(b, c) - h1 + 540) % 360) - 180;
  const width = (s: number) =>
    Math.abs(across) * scale * curve(side === 1 ? shape.front : shape.back, s);
  const len1 = Math.hypot(b.x - a.x, b.y - a.y);
  const len2 = Math.hypot(c.x - b.x, c.y - b.y);
  // Inside of the bend the two halves meet in a crease; outside they fan round the joint.
  const inside = side * turn < 0;
  const halfInterior = Math.max(8, (180 - Math.abs(turn)) / 2) * DEG;
  const reach = inside ? width(1) / Math.tan(halfInterior) : 0;
  const stop1 = clamp(1 - reach / len1, 0.35, 1);
  const stop2 = clamp(1 + reach / len2, 1, 1.65);

  const points: Vec[] = [];
  for (let i = 0; i <= steps; i++) {
    const s = lerp(from, to, i / steps);
    let angle: number;
    let centre: Vec;
    let w = width(s);
    if (inside) {
      const upper = s < 1;
      const t = upper ? Math.min(s, stop1) : Math.max(s, stop2);
      if (t !== s) w = width(1);
      else {
        // Ease into the crease so there is no step where the clamp starts
        const near = upper ? (stop1 - s) / 0.18 : (s - stop2) / 0.18;
        w = lerp(width(1), w, clamp(near, 0, 1));
      }
      angle = upper ? h1 : h1 + turn;
      centre = upper
        ? {x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t)}
        : {x: lerp(b.x, c.x, t - 1), y: lerp(b.y, c.y, t - 1)};
    } else {
      const t1 = clamp(s / (1 - FAN), 0, 1);
      const t2 = clamp((s - 1 - FAN) / (1 - FAN), 0, 1);
      centre = s < 1 ? {x: lerp(a.x, b.x, t1), y: lerp(a.y, b.y, t1)} : {x: lerp(b.x, c.x, t2), y: lerp(b.y, c.y, t2)};
      angle = h1 + turn * clamp((s - (1 - FAN)) / (2 * FAN), 0, 1);
    }
    const p = add(centre, polar(angle - 90 * side, w));
    const prev = points[points.length - 1];
    if (!prev || Math.hypot(prev.x - p.x, prev.y - p.y) > 1.2) points.push(p);
  }
  return points;
};

const n = (v: number) => v.toFixed(1);

/** Smooth path through points (Catmull-Rom converted to Bezier curves). */
export const smoothPath = (pts: readonly Vec[], closed = true): string => {
  const len = pts.length;
  const at = (i: number) => (closed ? pts[(i + len) % len]! : pts[clamp(i, 0, len - 1)]!);
  let d = `M${n(pts[0]!.x)} ${n(pts[0]!.y)}`;
  for (let i = 0; i < (closed ? len : len - 1); i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${n(p1.x + (p2.x - p0.x) / 6)} ${n(p1.y + (p2.y - p0.y) / 6)} ${n(p2.x - (p3.x - p1.x) / 6)} ${n(p2.y - (p3.y - p1.y) / 6)} ${n(p2.x)} ${n(p2.y)}`;
  }
  return closed ? `${d}Z` : d;
};

const line = (pts: readonly Vec[], start = 'M') =>
  pts.map((p, i) => `${i === 0 ? start : 'L'}${n(p.x)} ${n(p.y)}`).join('');

/** Closed shape covering part of a limb. */
export const bandPath = (limb: Limb, band: Band): string => {
  const outer = limbEdge(limb, band.outer, band.from, band.to);
  const inner = limbEdge(limb, band.inner, band.from, band.to).reverse();
  if (band.cap && band.from === 0) {
    const first = outer[0]!;
    const last = inner[inner.length - 1]!;
    const r = Math.hypot(first.x - last.x, first.y - last.y) / 2;
    return `${line(outer)}${line(inner, 'L')}A${n(r)} ${n(r)} 0 0 1 ${n(first.x)} ${n(first.y)}Z`;
  }
  return `${line(outer)}${line(inner, 'L')}Z`;
};

/** A muscle: a belly that swells in the middle and tapers to tendons at both ends. */
export const musclePath = (limb: Limb, band: Band): string => {
  const mid = (band.inner + band.outer) / 2;
  const outer: Vec[] = [];
  const inner: Vec[] = [];
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const s = lerp(band.from, band.to, i / steps);
    const swell = Math.sin((i / steps) * Math.PI) ** 0.6;
    outer.push(limbEdge(limb, lerp(mid, band.outer, swell), s, s, 1)[0]!);
    inner.push(limbEdge(limb, lerp(mid, band.inner, swell), s, s, 1)[0]!);
  }
  return smoothPath([...outer, ...inner.slice(1, -1).reverse()]);
};

/** Fibre lines that follow a muscle belly. */
export const fibrePaths = (limb: Limb, band: Band, count: number): string[] => {
  const mid = (band.inner + band.outer) / 2;
  return Array.from({length: count}, (_, k) => {
    const lane = lerp(band.inner, band.outer, (k + 1) / (count + 1));
    const pts = Array.from({length: 13}, (_unused, i) => {
      const swell = Math.sin((i / 12) * Math.PI) ** 0.6;
      const s = lerp(band.from, band.to, 0.06 + 0.88 * (i / 12));
      return limbEdge(limb, lerp(mid, lane, swell), s, s, 1)[0]!;
    });
    return smoothPath(pts, false);
  });
};
