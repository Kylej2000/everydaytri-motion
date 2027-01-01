import {BufferAttribute, BufferGeometry} from 'three';

/**
 * Sculpting with distance fields. A body is a list of rounded parts that melt
 * into each other, and `mesh` turns the result into a smooth surface. Joints
 * therefore have no seams, which is what makes the figure read as one solid
 * object and not as a jointed doll.
 */
export type P = readonly [number, number, number];
export type Part = {readonly min: P; readonly max: P; /** Signed distance: negative inside */ readonly at: (x: number, y: number, z: number) => number};

const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: P, b: P) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const box = (points: readonly P[], r: number) => ({
  min: [0, 1, 2].map((i) => Math.min(...points.map((p) => p[i]!)) - r) as unknown as P,
  max: [0, 1, 2].map((i) => Math.max(...points.map((p) => p[i]!)) + r) as unknown as P,
});

/** A limb that tapers from one radius to another */
export const cone = (a: P, b: P, ra: number, rb: number): Part => {
  const d = sub(b, a);
  const l2 = dot(d, d) || 1;
  return {
    ...box([a, b], Math.max(ra, rb)),
    at: (x, y, z) => {
      const [px, py, pz] = [x - a[0], y - a[1], z - a[2]];
      const t = Math.min(1, Math.max(0, (px * d[0] + py * d[1] + pz * d[2]) / l2));
      return Math.hypot(px - d[0] * t, py - d[1] * t, pz - d[2] * t) - (ra + (rb - ra) * t);
    },
  };
};
export const ball = (c: P, r: number) => cone(c, c, r, r);

/** A tube through a list of points */
export const pipe = (points: readonly P[], ra: number, rb = ra): Part[] => points.slice(1).map((p, i) => cone(points[i]!, p, ra + ((rb - ra) * i) / (points.length - 1), ra + ((rb - ra) * (i + 1)) / (points.length - 1)));

/** A form with an oval section that changes along a straight axis. Rows are [along, front, back, half-width]. */
export const oval = (o: P, dir: P, front: P, side: P, rows: readonly (readonly [number, number, number, number])[]): Part => {
  const first = rows[0]![0];
  const last = rows[rows.length - 1]![0];
  const widest = Math.max(...rows.map((r) => Math.max(r[1], r[2], r[3])));
  const end = (u: number): P => [o[0] + dir[0] * u, o[1] + dir[1] * u, o[2] + dir[2] * u];
  return {
    ...box([end(first), end(last)], widest),
    at: (x, y, z) => {
      const [px, py, pz] = [x - o[0], y - o[1], z - o[2]];
      const u = px * dir[0] + py * dir[1] + pz * dir[2];
      const c = Math.min(last, Math.max(first, u));
      let i = 0;
      while (i < rows.length - 2 && rows[i + 1]![0] < c) i++;
      const [a, b] = [rows[i]!, rows[i + 1]!];
      const t = (c - a[0]) / (b[0] - a[0]);
      // A curve through the rows, so the surface has no ripples where they meet
      const [p0, p3] = [rows[i - 1] ?? a, rows[i + 2] ?? b];
      const [t2, t3] = [t * t, t * t * t];
      const [c0, c1, c2, c3] = [(-t3 + 2 * t2 - t) / 2, (3 * t3 - 5 * t2 + 2) / 2, (-3 * t3 + 4 * t2 + t) / 2, (t3 - t2) / 2];
      const [f, r, w] = [1, 2, 3].map((n) => Math.max(0.004, c0 * p0[n]! + c1 * a[n]! + c2 * b[n]! + c3 * p3[n]!)) as [number, number, number];
      const h = (f + r) / 2;
      const q = px * front[0] + py * front[1] + pz * front[2] - (f - r) / 2;
      const s = px * side[0] + py * side[1] + pz * side[2];
      const k0 = Math.hypot(q / h, s / w);
      const k1 = Math.hypot(q / (h * h), s / (w * w)) || 1e-6;
      const d = k0 < 1e-4 ? -Math.min(h, w) : (k0 * (k0 - 1)) / k1;
      const over = Math.abs(u - c);
      return over > 0 ? Math.hypot(Math.max(d, 0), over) + Math.min(d, 0) * 0.2 : d;
    },
  };
};

const FAR = 1e6;
/** Turns parts into a surface. `cell` is the detail and `melt` is how far parts flow into each other. */
export const mesh = (parts: readonly Part[], cell: number, melt: number, /** Cuts or shapes the finished field */ carve?: (d: number, x: number, y: number, z: number) => number): BufferGeometry => {
  const reach = Math.max(melt, cell * 5);
  const lo = [0, 1, 2].map((i) => Math.min(...parts.map((p) => p.min[i]!)) - reach - cell);
  const size = [0, 1, 2].map((i) => Math.ceil((Math.max(...parts.map((p) => p.max[i]!)) + reach + cell - lo[i]!) / cell) + 1);
  const [nx, ny, nz] = size as [number, number, number];
  const [lx, ly, lz] = lo as [number, number, number];
  const field = new Float32Array(nx * ny * nz).fill(FAR);
  const id = (x: number, y: number, z: number) => x + nx * (y + ny * z);
  for (const part of parts) {
    const from = [0, 1, 2].map((i) => Math.max(0, Math.floor((part.min[i]! - reach - lo[i]!) / cell)));
    const to = [0, 1, 2].map((i) => Math.min(size[i]! - 1, Math.ceil((part.max[i]! + reach - lo[i]!) / cell)));
    for (let z = from[2]!; z <= to[2]!; z++)
      for (let y = from[1]!; y <= to[1]!; y++)
        for (let x = from[0]!; x <= to[0]!; x++) {
          const d = part.at(lx + x * cell, ly + y * cell, lz + z * cell);
          const i = id(x, y, z);
          const e = field[i]!;
          const h = Math.max(0, melt - Math.abs(d - e)) / (melt || 1);
          field[i] = Math.min(d, e) - h * h * melt * 0.25;
        }
  }
  if (carve) for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) field[id(x, y, z)] = carve(field[id(x, y, z)]!, lx + x * cell, ly + y * cell, lz + z * cell);

  const read = (x: number, y: number, z: number) => {
    const [cx, cy, cz] = [Math.min(nx - 1.001, Math.max(0, x)), Math.min(ny - 1.001, Math.max(0, y)), Math.min(nz - 1.001, Math.max(0, z))];
    const [i, j, k] = [Math.floor(cx), Math.floor(cy), Math.floor(cz)];
    const [a, b, c] = [cx - i, cy - j, cz - k];
    const v = (p: number, q: number, r: number) => Math.min(reach, field[id(i + p, j + q, k + r)]!);
    const row = (q: number, r: number) => v(0, q, r) * (1 - a) + v(1, q, r) * a;
    return (row(0, 0) * (1 - b) + row(1, 0) * b) * (1 - c) + (row(0, 1) * (1 - b) + row(1, 1) * b) * c;
  };

  // Surface nets: one point in every cell the surface passes through
  const where = new Int32Array(nx * ny * nz).fill(-1);
  const position: number[] = [];
  const normal: number[] = [];
  const light: number[] = [];
  const index: number[] = [];
  for (let z = 0; z < nz - 1; z++)
    for (let y = 0; y < ny - 1; y++)
      for (let x = 0; x < nx - 1; x++) {
        const at = id(x, y, z);
        const v = [field[at]!, field[at + 1]!, field[at + nx]!, field[at + nx + 1]!, field[at + nx * ny]!, field[at + nx * ny + 1]!, field[at + nx * ny + nx]!, field[at + nx * ny + nx + 1]!];
        let inside = 0;
        for (const d of v) if (d < 0) inside++;
        if (inside === 0 || inside === 8) continue;
        let [sx, sy, sz, n] = [0, 0, 0, 0];
        for (let c = 0; c < 8; c++)
          for (const bit of [1, 2, 4]) {
            const e = c | bit;
            if (e === c || v[c]! < 0 === v[e]! < 0) continue;
            const t = v[c]! / (v[c]! - v[e]!);
            sx += (c & 1) + (bit === 1 ? t : 0);
            sy += ((c >> 1) & 1) + (bit === 2 ? t : 0);
            sz += ((c >> 2) & 1) + (bit === 4 ? t : 0);
            n++;
          }
        const [gx, gy, gz] = [x + sx / n, y + sy / n, z + sz / n];
        const g = [read(gx + 0.7, gy, gz) - read(gx - 0.7, gy, gz), read(gx, gy + 0.7, gz) - read(gx, gy - 0.7, gz), read(gx, gy, gz + 0.7) - read(gx, gy, gz - 0.7)];
        const l = Math.hypot(g[0]!, g[1]!, g[2]!) || 1;
        const [ux, uy, uz] = [g[0]! / l, g[1]! / l, g[2]! / l];
        where[at] = position.length / 3;
        position.push(lx + gx * cell, ly + gy * cell, lz + gz * cell);
        normal.push(ux, uy, uz);
        // How open the space above the surface is: soft shade in folds and joints
        let open = 0;
        for (const s of [1.5, 3, 4.6]) open += Math.min(1, Math.max(0, read(gx + ux * s, gy + uy * s, gz + uz * s) / (s * cell)));
        light.push(open / 3);
      }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) index.push(a, c, b, b, c, d);
    else index.push(a, b, c, b, d, c);
  };
  for (let z = 1; z < nz - 1; z++)
    for (let y = 1; y < ny - 1; y++)
      for (let x = 1; x < nx - 1; x++) {
        const at = id(x, y, z);
        const here = field[at]! < 0;
        if (here !== field[at + 1]! < 0) quad(where[at - nx - nx * ny]!, where[at - nx * ny]!, where[at - nx]!, where[at]!, !here);
        if (here !== field[at + nx]! < 0) quad(where[at - 1 - nx * ny]!, where[at - nx * ny]!, where[at - 1]!, where[at]!, here);
        if (here !== field[at + nx * ny]! < 0) quad(where[at - 1 - nx]!, where[at - nx]!, where[at - 1]!, where[at]!, !here);
      }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  geometry.setAttribute('open', new BufferAttribute(new Float32Array(light), 1));
  geometry.setIndex(index);
  return geometry;
};
