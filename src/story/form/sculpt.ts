import {BufferAttribute, BufferGeometry, DynamicDrawUsage} from 'three';
import {cross, dot, sub, unit, type V} from './v';

/**
 * Sculpting with soft solids. A form is a list of simple shapes that melt into
 * each other, like clay, and is skinned again for every frame. Joints bend
 * without creases, and a body never looks assembled from parts.
 */
export type Solid = {
  /** A tapered limb from a to b, or a ball when they are the same */
  readonly a: V;
  readonly b: V;
  readonly ra: number;
  readonly rb: number;
  /** How far it melts into what came before, in metres */
  readonly melt: number;
  /** Thinner or thicker along one direction: 0.6 is flattened, 1 is round */
  readonly flat?: {readonly dir: V; readonly by: number};
  /** Everything beyond this plane is cut away: a hem, a cuff */
  readonly cut?: {readonly at: V; readonly out: V};
  /** Carved out of what came before instead of added */
  readonly carve?: boolean;
  /** An ellipsoid: three directions with their half-lengths. Uses `a` as its centre. */
  readonly egg?: readonly [readonly [V, number], readonly [V, number], readonly [V, number]];
};

export const limb = (a: V, b: V, ra: number, rb = ra, melt = 0.03, extra: Partial<Solid> = {}): Solid => ({a, b, ra, rb, melt, ...extra});
export const egg = (c: V, x: readonly [V, number], y: readonly [V, number], z: readonly [V, number], melt = 0.04, extra: Partial<Solid> = {}): Solid => ({a: c, b: c, ra: Math.max(x[1], y[1], z[1]), rb: 0, melt, egg: [x, y, z], ...extra});
/** A rounded path through several points, as limbs */
export const strand = (pts: readonly V[], r: number | readonly number[], melt = 0.01): Solid[] => pts.slice(1).map((p, i) => limb(pts[i]!, p, typeof r === 'number' ? r : r[i]!, typeof r === 'number' ? r : r[i + 1]!, melt));
/** The same form with every surface moved outwards, for clothes over a body */
export const swell = (s: Solid, by: number): Solid => ({...s, ra: s.ra + by, rb: s.rb + by, ...(s.egg ? {egg: [[s.egg[0][0], s.egg[0][1] + by], [s.egg[1][0], s.egg[1][1] + by], [s.egg[2][0], s.egg[2][1] + by]] as const} : {})});

type Fn = (x: number, y: number, z: number) => number;

export const fieldOf = (s: Solid): Fn => {
  let f: Fn;
  if (s.egg) {
    const [[ux, rx], [uy, ry], [uz, rz]] = s.egg;
    const [cx, cy, cz] = s.a;
    f = (x, y, z) => {
      const [dx, dy, dz] = [x - cx, y - cy, z - cz];
      const p = (dx * ux[0] + dy * ux[1] + dz * ux[2]) / rx;
      const q = (dx * uy[0] + dy * uy[1] + dz * uy[2]) / ry;
      const r = (dx * uz[0] + dy * uz[1] + dz * uz[2]) / rz;
      const k0 = Math.sqrt(p * p + q * q + r * r);
      const k1 = Math.sqrt((p * p) / (rx * rx) + (q * q) / (ry * ry) + (r * r) / (rz * rz));
      return k1 < 1e-9 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
    };
  } else {
    const [ax, ay, az] = s.a;
    const ba = sub(s.b, s.a);
    const l2 = dot(ba, ba);
    const rr = s.ra - s.rb;
    const a2 = l2 - rr * rr;
    const il2 = l2 > 0 ? 1 / l2 : 0;
    const {ra, rb} = s;
    const fl = s.flat;
    const grow = fl ? 1 / fl.by - 1 : 0;
    const least = fl ? Math.min(1, fl.by) : 1;
    f = (x, y, z) => {
      let [px, py, pz] = [x - ax, y - ay, z - az];
      if (fl) {
        // Squash across the limb only, so its length stays true
        const t = l2 > 0 ? (px * ba[0] + py * ba[1] + pz * ba[2]) * il2 : 0;
        const k = ((px - ba[0] * t) * fl.dir[0] + (py - ba[1] * t) * fl.dir[1] + (pz - ba[2] * t) * fl.dir[2]) * grow;
        px += fl.dir[0] * k;
        py += fl.dir[1] * k;
        pz += fl.dir[2] * k;
      }
      if (a2 <= 0) return (Math.sqrt(px * px + py * py + pz * pz) - Math.max(ra, rb)) * least;
      const yy = px * ba[0] + py * ba[1] + pz * ba[2];
      const zz = yy - l2;
      const [qx, qy, qz] = [px * l2 - ba[0] * yy, py * l2 - ba[1] * yy, pz * l2 - ba[2] * yy];
      const x2 = qx * qx + qy * qy + qz * qz;
      const y2 = yy * yy * l2;
      const z2 = zz * zz * l2;
      const k = Math.sign(rr) * rr * rr * x2;
      let d: number;
      if (Math.sign(zz) * a2 * z2 > k) d = Math.sqrt(x2 + z2) * il2 - rb;
      else if (Math.sign(yy) * a2 * y2 < k) d = Math.sqrt(x2 + y2) * il2 - ra;
      else d = (Math.sqrt(x2 * a2 * il2) + yy * rr) * il2 - ra;
      return d * least;
    };
  }
  if (!s.cut) return f;
  const {at, out} = s.cut;
  const o = dot(at, out);
  const inner = f;
  return (x, y, z) => Math.max(inner(x, y, z), x * out[0] + y * out[1] + z * out[2] - o);
};

const reach = (s: Solid) => Math.max(s.ra, s.rb) * Math.max(1, s.flat?.by ?? 1);

export class Sculpture {
  readonly geometry = new BufferGeometry();
  private room = 0;
  private field = new Float32Array(0);
  private seat = new Int32Array(0);

  /** Skins the solids again. `cell` is the detail in metres; `cuts` are planes through the whole form. */
  shape(solids: readonly Solid[], cell: number, cuts: readonly {readonly at: V; readonly out: V}[] = []): this {
    const lo = [Infinity, Infinity, Infinity];
    const hi = [-Infinity, -Infinity, -Infinity];
    for (const s of solids) {
      if (s.carve) continue;
      const r = reach(s) + s.melt * 0.3;
      for (let i = 0; i < 3; i++) {
        lo[i] = Math.min(lo[i]!, s.a[i]! - r, s.b[i]! - r);
        hi[i] = Math.max(hi[i]!, s.a[i]! + r, s.b[i]! + r);
      }
    }
    const B = 4;
    const n = [0, 1, 2].map((i) => (Math.ceil((hi[i]! - lo[i]!) / cell / B) + 1) * B + 1);
    const [nx, ny, nz] = n as [number, number, number];
    const [ox, oy, oz] = lo.map((v) => v - cell * 2) as [number, number, number];
    const size = nx * ny * nz;
    if (this.field.length < size) [this.field, this.seat] = [new Float32Array(size), new Int32Array(size)];
    const {field, seat} = this;
    field.fill(1, 0, size);
    const fns = solids.map(fieldOf);
    const melts = solids.map((s) => s.melt);
    const carve = solids.map((s) => s.carve === true);
    const planes = cuts.map((c) => [...c.out, dot(c.at, c.out)] as const);
    const near = new Int32Array(solids.length);
    const live: [number, number, number][] = [];
    const radius = (B * cell * Math.sqrt(3)) / 2;
    const first = new Float32Array(solids.length);

    for (let bz = 0; bz < nz - 1; bz += B)
      for (let by = 0; by < ny - 1; by += B)
        for (let bx = 0; bx < nx - 1; bx += B) {
          const [cx, cy, cz] = [ox + (bx + B / 2) * cell, oy + (by + B / 2) * cell, oz + (bz + B / 2) * cell];
          let least = Infinity;
          for (let i = 0; i < fns.length; i++) {
            first[i] = fns[i]!(cx, cy, cz);
            if (!carve[i]) least = Math.min(least, first[i]!);
          }
          if (least > radius * 1.5 + 0.02) continue;
          let count = 0;
          for (let i = 0; i < fns.length; i++) if (first[i]! < (carve[i] ? 0 : Math.max(least, 0)) + radius * 3 + melts[i]! + 0.03) near[count++] = i;
          live.push([bx, by, bz]);
          for (let z = bz; z <= bz + B; z++)
            for (let y = by; y <= by + B; y++) {
              const row = (z * ny + y) * nx;
              for (let x = bx; x <= bx + B; x++) {
                const [px, py, pz] = [ox + x * cell, oy + y * cell, oz + z * cell];
                let d = 1;
                for (let j = 0; j < count; j++) {
                  const i = near[j]!;
                  const e = fns[i]!(px, py, pz);
                  const k = melts[i]!;
                  if (carve[i]) {
                    const h = Math.max(k - Math.abs(-e - d), 0) / (k || 1);
                    d = Math.max(-e, d) + h * h * k * 0.25;
                  } else {
                    const h = Math.max(k - Math.abs(e - d), 0) / (k || 1);
                    d = Math.min(e, d) - h * h * k * 0.25;
                  }
                }
                for (const p of planes) d = Math.max(d, px * p[0] + py * p[1] + pz * p[2] - p[3]);
                field[row + x] = d;
              }
            }
        }

    const at: number[] = [];
    const normal: number[] = [];
    const index: number[] = [];
    const [dy, dz] = [nx, nx * ny];
    // One point in every cell the surface passes through
    for (const [bx, by, bz] of live)
      for (let z = bz; z < bz + B; z++)
        for (let y = by; y < by + B; y++)
          for (let x = bx; x < bx + B; x++) {
            const o = (z * ny + y) * nx + x;
            const a = field[o]!;
            const b = field[o + 1]!;
            const c = field[o + dy]!;
            const d = field[o + dy + 1]!;
            const e = field[o + dz]!;
            const f = field[o + dz + 1]!;
            const g = field[o + dz + dy]!;
            const h = field[o + dz + dy + 1]!;
            const inside = (a < 0 ? 1 : 0) + (b < 0 ? 1 : 0) + (c < 0 ? 1 : 0) + (d < 0 ? 1 : 0) + (e < 0 ? 1 : 0) + (f < 0 ? 1 : 0) + (g < 0 ? 1 : 0) + (h < 0 ? 1 : 0);
            if (inside === 0 || inside === 8) continue;
            let [sx, sy, sz, m] = [0, 0, 0, 0];
            const edge = (p: number, q: number, x0: number, y0: number, z0: number, axis: number) => {
              if (p < 0 === q < 0) return;
              const t = p / (p - q);
              sx += x0 + (axis === 0 ? t : 0);
              sy += y0 + (axis === 1 ? t : 0);
              sz += z0 + (axis === 2 ? t : 0);
              m++;
            };
            edge(a, b, 0, 0, 0, 0); edge(c, d, 0, 1, 0, 0); edge(e, f, 0, 0, 1, 0); edge(g, h, 0, 1, 1, 0);
            edge(a, c, 0, 0, 0, 1); edge(b, d, 1, 0, 0, 1); edge(e, g, 0, 0, 1, 1); edge(f, h, 1, 0, 1, 1);
            edge(a, e, 0, 0, 0, 2); edge(b, f, 1, 0, 0, 2); edge(c, g, 0, 1, 0, 2); edge(d, h, 1, 1, 0, 2);
            seat[o] = at.length / 3;
            at.push(ox + (x + sx / m) * cell, oy + (y + sy / m) * cell, oz + (z + sz / m) * cell);
            const gx = b + d + f + h - a - c - e - g;
            const gy = c + d + g + h - a - b - e - f;
            const gz = e + f + g + h - a - b - c - d;
            const l = Math.hypot(gx, gy, gz) || 1;
            normal.push(gx / l, gy / l, gz / l);
          }
    // One face for every grid edge the surface crosses
    const quad = (a: number, b: number, c: number, d: number, turn: boolean) => (turn ? index.push(a, b, c, b, d, c) : index.push(a, c, b, b, c, d));
    for (const [bx, by, bz] of live)
      for (let z = bz; z < bz + B; z++)
        for (let y = by; y < by + B; y++)
          for (let x = bx; x < bx + B; x++) {
            const o = (z * ny + y) * nx + x;
            const a = field[o]! < 0;
            if (y > 0 && z > 0 && a !== field[o + 1]! < 0) quad(seat[o]!, seat[o - dy]!, seat[o - dz]!, seat[o - dy - dz]!, a);
            if (x > 0 && z > 0 && a !== field[o + dy]! < 0) quad(seat[o]!, seat[o - dz]!, seat[o - 1]!, seat[o - 1 - dz]!, a);
            if (x > 0 && y > 0 && a !== field[o + dz]! < 0) quad(seat[o]!, seat[o - 1]!, seat[o - dy]!, seat[o - 1 - dy]!, a);
          }

    const points = at.length / 3;
    const g = this.geometry;
    if (points > this.room || !g.index || index.length > g.index.count) {
      this.room = Math.ceil(points * 1.3) + 64;
      g.dispose();
      for (const name of ['position', 'normal']) g.setAttribute(name, new BufferAttribute(new Float32Array(this.room * 3), 3).setUsage(DynamicDrawUsage));
      g.setIndex(new BufferAttribute(new Uint32Array(Math.ceil(index.length * 1.3) + 64), 1).setUsage(DynamicDrawUsage));
    }
    for (const [name, list] of [['position', at], ['normal', normal]] as const) {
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

/** A sculpture that never moves */
export const sculpt = (solids: readonly Solid[], cell: number, cuts: readonly {readonly at: V; readonly out: V}[] = []) => new Sculpture().shape(solids, cell, cuts).geometry;

/** A right-handed set of directions from a forward and a rough up */
export const axes = (forward: V, up: V) => {
  const f = unit(forward);
  const side = unit(cross(f, up));
  return {f, side, up: cross(side, f)};
};
