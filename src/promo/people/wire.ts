import {BufferAttribute, BufferGeometry, DynamicDrawUsage} from 'three';
import {fieldOf, type Solid} from '../../story/form/sculpt';
import {add, along, cross, len, mix, mul, square, sub, unit, type V} from '../../story/form/v';

/**
 * Wireframe skin. Rings of lines run round every part of a body and are pulled
 * onto one smooth form, so the lines follow shoulders and calves the way a
 * modeller would draw them. Parts share the same surface and each draws only the
 * area nearest to it, so an arm meets a shoulder without a seam.
 */
export type Strand = {
  /** The middle of the part, from one end to the other */
  readonly path: readonly V[];
  /** Where the first column of lines runs: the front of the body, the back of a hand */
  readonly front: readonly V[];
  /** The shapes this part is made of */
  readonly solids: readonly Solid[];
  /** Metres between rings, and how many points and lines go round */
  readonly step: number;
  readonly round: number;
  readonly lines: number;
  /** Rounded ends */
  readonly capStart?: boolean;
  readonly capEnd?: boolean;
  /** Further than this from the path is not part of it, in metres */
  readonly reach?: number;
};

type Ring = {readonly at: V; readonly way: V; readonly front: V; readonly side: V; readonly lift: number};
const CAP = 6;

/** Rings along a path. They turn evenly through a bend, so an elbow fans instead of folding. */
const ringsOf = (s: Strand): Ring[] => {
  const {path, front} = s;
  const ways = path.slice(1).map((p, i) => unit(sub(p, path[i]!)));
  const lengths = path.slice(1).map((p, i) => len(sub(p, path[i]!)));
  const out: Ring[] = [];
  const ring = (i: number, t: number, lift: number): Ring => {
    const here = ways[i]!;
    const [before, after] = [ways[i - 1] ?? here, ways[i + 1] ?? here];
    // The plane leans towards the next bone near a joint
    const way = t < 0.5 ? unit(mix(unit(mix(before, here, 0.5)), here, Math.min(1, t * 2.4))) : unit(mix(unit(mix(here, after, 0.5)), here, Math.min(1, (1 - t) * 2.4)));
    const f = square(mix(front[i] ?? front.at(-1)!, front[i + 1] ?? front.at(-1)!, t), way);
    return {at: mix(path[i]!, path[i + 1]!, t), way, front: f, side: cross(way, f), lift};
  };
  if (s.capStart) for (let c = 0; c < CAP; c++) out.push(ring(0, 0, -(Math.PI / 2) * (1 - c / CAP) * 0.999));
  ways.forEach((_, i) => {
    const n = Math.max(1, Math.round(lengths[i]! / s.step));
    for (let k = 0; k < n; k++) out.push(ring(i, k / n, 0));
  });
  out.push(ring(ways.length - 1, 1, 0));
  if (s.capEnd) for (let c = 1; c <= CAP; c++) out.push(ring(ways.length - 1, 1, (Math.PI / 2) * (c / CAP) * 0.999));
  return out;
};

type Fn = (x: number, y: number, z: number) => number;

/** How far a shape can be from a path and still matter to it */
const near = (s: Solid, path: readonly V[], reach: number) => {
  const r = Math.max(s.ra, s.rb) * Math.max(1, s.flat?.by ?? 1) + s.melt;
  const mid = mix(s.a, s.b, 0.5);
  const half = len(sub(s.b, s.a)) / 2;
  return path.some((p, i) => {
    const q = path[i + 1];
    if (!q) return len(sub(p, mid)) < r + half + reach;
    const d = sub(q, p);
    const t = Math.min(1, Math.max(0, ((mid[0] - p[0]) * d[0] + (mid[1] - p[1]) * d[1] + (mid[2] - p[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1)));
    return len(sub(add(p, mul(d, t)), mid)) < r + half + reach;
  });
};

const blend = (fns: readonly Fn[], melts: readonly number[]): Fn => (x, y, z) => {
  let d = 1;
  for (let i = 0; i < fns.length; i++) {
    const e = fns[i]!(x, y, z);
    const k = melts[i]!;
    const h = Math.max(k - Math.abs(e - d), 0) / (k || 1);
    d = Math.min(e, d) - h * h * k * 0.25;
  }
  return d;
};
const closest = (fns: readonly Fn[]): Fn => (x, y, z) => {
  let d = 1;
  for (const f of fns) d = Math.min(d, f(x, y, z));
  return d;
};

/** One mesh that is pulled over a new pose for every frame. The number of lines never changes, so nothing flickers. */
export class WireSkin {
  readonly geometry = new BufferGeometry();
  private room = 0;

  shape(strands: readonly Strand[]): this {
    const at: number[] = [];
    const normal: number[] = [];
    const grid: number[] = [];
    const own: number[] = [];
    const index: number[] = [];
    const fields = strands.map((s) => s.solids.map(fieldOf));

    strands.forEach((s, n) => {
      const reach = s.reach ?? 0.12;
      const all: Fn[] = [];
      const melts: number[] = [];
      const others: Fn[] = [];
      strands.forEach((o, m) =>
        o.solids.forEach((solid, j) => {
          if (m !== n && !near(solid, s.path, reach)) return;
          all.push(fields[m]![j]!);
          melts.push(solid.melt);
          if (m !== n) others.push(fields[m]![j]!);
        }),
      );
      const body = blend(all, melts);
      const mine = closest(fields[n]!);
      const theirs = closest(others);
      const rings = ringsOf(s);
      const first = at.length / 3;
      const row = s.round + 1;
      rings.forEach((r, j) => {
        const [cl, sl] = [Math.cos(r.lift), Math.sin(r.lift)];
        for (let i = 0; i < row; i++) {
          const a = ((i % s.round) / s.round) * Math.PI * 2;
          const d = unit(along([0, 0, 0], [r.front, Math.cos(a) * cl], [r.side, Math.sin(a) * cl], [r.way, sl]));
          // Walk outwards until the surface
          let t = 0;
          let f = body(...r.at);
          for (let k = 0; k < 18 && f < -0.0004 && t < 0.5; k++) {
            t += Math.max(-f * 0.96, 0.0008);
            f = body(r.at[0] + d[0] * t, r.at[1] + d[1] * t, r.at[2] + d[2] * t);
          }
          const p = along(r.at, [d, t - Math.max(0, f)]);
          const e = 0.0025;
          const o = body(...p);
          const g: V = unit([body(p[0] + e, p[1], p[2]) - o, body(p[0], p[1] + e, p[2]) - o, body(p[0], p[1], p[2] + e) - o]);
          at.push(...p);
          normal.push(...g);
          grid.push((i * s.lines) / s.round, j);
          own.push(theirs(...p) - mine(...p));
        }
      });
      for (let j = 0; j < rings.length - 1; j++)
        for (let i = 0; i < s.round; i++) {
          const a = first + j * row + i;
          index.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
        }
    });

    const points = at.length / 3;
    const g = this.geometry;
    if (points > this.room || !g.index || index.length > g.index.count) {
      this.room = Math.ceil(points * 1.15) + 64;
      g.dispose();
      for (const [name, size] of [['position', 3], ['normal', 3], ['aGrid', 2], ['aOwn', 1]] as const) g.setAttribute(name, new BufferAttribute(new Float32Array(this.room * size), size).setUsage(DynamicDrawUsage));
      g.setIndex(new BufferAttribute(new Uint32Array(Math.ceil(index.length * 1.15) + 64), 1).setUsage(DynamicDrawUsage));
    }
    for (const [name, list] of [['position', at], ['normal', normal], ['aGrid', grid], ['aOwn', own]] as const) {
      const attr = g.getAttribute(name) as BufferAttribute;
      (attr.array as Float32Array).set(list);
      attr.needsUpdate = true;
    }
    (g.index!.array as Uint32Array).set(index);
    g.index!.needsUpdate = true;
    g.setDrawRange(0, index.length);
    return this;
  }
}
