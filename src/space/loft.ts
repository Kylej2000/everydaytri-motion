import {DEG, clamp, lerp, mod} from '../motion/vec';
import {add3, dot3, mul3, pathOf, unit3, v3, type Dot, type Vec3, type View} from './space';

/**
 * A solid described by cross-sections along a line: a limb, a tube, a helmet.
 * Each section is an oval with its own depth in front, behind and to the side.
 * Drawn from any angle it becomes the same flat planes as our printed figures:
 * an outline, a shadow plane and coloured bands.
 *
 * Positions round a section are given as the angle the surface faces:
 * 0 is front, 90 is the rider's right, 180 is back, -90 is left.
 */
export type Section = {
  readonly c: Vec3;
  readonly front: Vec3;
  readonly side: Vec3;
  readonly f: number;
  readonly b: number;
  readonly w: number;
};
export type Loft = readonly Section[];

export const facing = (s: Section, deg: number): Vec3 => {
  const c = Math.cos(deg * DEG);
  const d = Math.sin(deg * DEG);
  const p = c >= 0 ? s.f : s.b;
  const len = Math.hypot(p * c, s.w * d) || 1;
  return add3(s.c, add3(mul3(s.front, (p * p * c) / len), mul3(s.side, (s.w * s.w * d) / len)));
};
export const normal = (s: Section, deg: number) => add3(mul3(s.front, Math.cos(deg * DEG)), mul3(s.side, Math.sin(deg * DEG)));

/** The angle on this section that points straight at the camera */
const towards = (view: View, s: Section) => {
  const e = view.toEye(s.c);
  return Math.atan2(dot3(e, s.side), dot3(e, s.front)) / DEG;
};

const area = (pts: readonly Dot[]) => pts.reduce((sum, p, i) => sum + p.x * pts[(i + 1) % pts.length]!.y - pts[(i + 1) % pts.length]!.x * p.y, 0);
/** Same winding for every piece, so overlapping pieces always merge */
export const wound = (pts: readonly Dot[]) => pathOf(area(pts) < 0 ? [...pts].reverse() : pts);

/** The outline of the whole solid, including both ends. */
export const outline = (view: View, loft: Loft): string => {
  const left: Dot[] = [];
  const right: Dot[] = [];
  const rings: string[] = [];
  loft.forEach((s, i) => {
    const mid = towards(view, s);
    left.push(view.project(facing(s, mid - 90)));
    right.push(view.project(facing(s, mid + 90)));
    if (i === 0 || i === loft.length - 1 || i % 2 === 0) rings.push(wound(Array.from({length: 28}, (_, j) => view.project(facing(s, (j * 360) / 28)))));
  });
  const quads = loft.slice(1).map((_, i) => wound([left[i]!, left[i + 1]!, right[i + 1]!, right[i]!]));
  return quads.join('') + rings.join('');
};

/** Where the light comes from: high, in front and from the camera side of the road */
export const SUN = unit3(v3(0.5, -0.85, 0.32));

/** The plane that faces away from the light. `cut` lower means a thinner shadow. */
export const shadow = (view: View, loft: Loft, cut = 0.05, sun = SUN): string => {
  const mids = loft.map((s) => towards(view, s));
  const lit = (i: number, rel: number) => dot3(normal(loft[i]!, mids[i]! + rel), sun);
  const total = (rel: number) => loft.reduce((sum, _, i) => sum + lit(i, rel), 0);
  const dark = total(-90) < total(90) ? -1 : 1;
  const edge: Dot[] = [];
  const line: Dot[] = [];
  loft.forEach((s, i) => {
    let stop = 90;
    while (stop > -90 && lit(i, dark * stop) < cut) stop -= 6;
    edge.push(view.project(facing(s, mids[i]! + dark * 90)));
    line.push(view.project(facing(s, mids[i]! + dark * Math.min(90, stop))));
  });
  return pathOf([...edge, ...line.reverse()]);
};

const at = (loft: Loft, t: number): Section => {
  const x = clamp(t, 0, 1) * (loft.length - 1);
  const i = Math.min(loft.length - 2, Math.floor(x));
  const [a, b] = [loft[i]!, loft[i + 1]!];
  const k = x - i;
  const mix = (p: Vec3, q: Vec3) => v3(lerp(p.x, q.x, k), lerp(p.y, q.y, k), lerp(p.z, q.z, k));
  return {c: mix(a.c, b.c), front: unit3(mix(a.front, b.front)), side: unit3(mix(a.side, b.side)), f: lerp(a.f, b.f, k), b: lerp(a.b, b.b, k), w: lerp(a.w, b.w, k)};
};

export type Patch = {
  /** Start and end along the solid, 0 to 1 */
  readonly from: number;
  readonly to: number;
  /** Centre and half-width round it, in degrees */
  readonly mid: number;
  readonly half: number;
  /** Tapers to a point at both ends, like a muscle */
  readonly belly?: boolean;
};

const swell = (t: number, belly?: boolean) => (belly ? Math.sin(t * Math.PI) ** 0.6 : 1);

/** Part of the surface, trimmed to what the camera can see. Empty when it faces away. */
export const patch = (view: View, loft: Loft, p: Patch, steps = 14): string => {
  const a: Dot[] = [];
  const b: Dot[] = [];
  let seen = 0;
  for (let i = 0; i <= steps; i++) {
    const s = at(loft, lerp(p.from, p.to, i / steps));
    const mid = towards(view, s);
    const half = p.half * swell(i / steps, p.belly);
    const rel = mod(p.mid - mid + 180, 360) - 180;
    const lo = clamp(rel - half, -90, 90);
    const hi = clamp(rel + half, -90, 90);
    seen = Math.max(seen, hi - lo);
    a.push(view.project(facing(s, mid + lo)));
    // Points between the edges keep wide bands curved round the form
    b.push(view.project(facing(s, mid + hi)));
  }
  if (seen < 2) return '';
  const cap = (t: number, reverse: boolean) => {
    const s = at(loft, t);
    const mid = towards(view, s);
    const half = p.half * swell(t === p.from ? 0 : 1, p.belly);
    const rel = mod(p.mid - mid + 180, 360) - 180;
    const lo = clamp(rel - half, -90, 90);
    const hi = clamp(rel + half, -90, 90);
    return Array.from({length: 7}, (_, j) => view.project(facing(s, mid + lerp(lo, hi, (reverse ? 7 - j : j + 1) / 8))));
  };
  return pathOf([...[...a].reverse(), ...cap(p.from, false), ...b, ...cap(p.to, true)]);
};

/** Lines that follow a patch, such as muscle fibres. */
export const grain = (view: View, loft: Loft, p: Patch, count: number): string =>
  Array.from({length: count}, (_, k) => {
    const lane = lerp(-1, 1, (k + 1) / (count + 1));
    const pts: Dot[] = [];
    for (let i = 0; i <= 12; i++) {
      const s = at(loft, lerp(p.from, p.to, 0.06 + 0.88 * (i / 12)));
      const deg = p.mid + lane * p.half * swell(0.06 + 0.88 * (i / 12), p.belly);
      if (dot3(normal(s, deg), view.toEye(s.c)) > 0.1) pts.push(view.project(facing(s, deg)));
    }
    return pts.length > 5 ? pathOf(pts, false) : '';
  }).join('');

/** A round or oval tube between two points. `width` is across the bike, `size` is in side view. */
export const tube = (a: Vec3, b: Vec3, size: readonly [number, number], width: readonly [number, number] = size, steps = 4): Loft => {
  const dir = unit3(v3(b.x - a.x, b.y - a.y, b.z - a.z));
  const flat = Math.abs(dir.z) > 0.92;
  const side = unit3(flat ? v3(1, 0, 0) : v3(-dir.x * dir.z, -dir.y * dir.z, 1 - dir.z * dir.z));
  // Square to both, pointing up or forward
  const front = unit3(v3(dir.y * side.z - dir.z * side.y, dir.z * side.x - dir.x * side.z, dir.x * side.y - dir.y * side.x));
  return Array.from({length: steps + 1}, (_, i) => {
    const t = i / steps;
    const s = lerp(size[0], size[1], t);
    return {c: v3(lerp(a.x, b.x, t), lerp(a.y, b.y, t), lerp(a.z, b.z, t)), front, side, f: s, b: s, w: lerp(width[0], width[1], t)};
  });
};

/** A ball on screen: joints, hubs, caps. */
export const ball = (view: View, c: Vec3, r: number) => {
  const p = view.project(c);
  return wound(Array.from({length: 36}, (_, i) => ({...p, x: p.x + Math.cos((i / 18) * Math.PI) * r * p.k, y: p.y + Math.sin((i / 18) * Math.PI) * r * p.k})));
};

/** Rounds off a table of cross-sections, so close-ups show curves rather than corners. */
export const smoothRows = <T extends readonly number[]>(rows: readonly T[], per = 4): number[][] =>
  rows.slice(1).flatMap((_, i) => {
    const at = (j: number) => rows[clamp(j, 0, rows.length - 1)]!;
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const steps = Array.from({length: per}, (_unused, j) => j / per);
    if (i === rows.length - 2) steps.push(1);
    return steps.map((t) => b.map((v, n) => v + 0.5 * t * (c[n]! - a[n]! + t * (2 * a[n]! - 5 * v + 4 * c[n]! - d[n]! + t * (3 * (v - c[n]!) + d[n]! - a[n]!)))));
  });
