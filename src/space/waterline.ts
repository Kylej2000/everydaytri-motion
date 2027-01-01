import {outline, facing, normal, wound, type Loft} from './loft';
import {dot3, lerp3, pathOf, type Vec3, type View} from './space';

/**
 * Cuts solids where they meet still water, in space and not on screen, so a
 * shoulder breaks the surface correctly from any angle. `level` is the height
 * of the water (0, or lower in the hollow beside a breathing swimmer's head).
 */
export type Side = 'wet' | 'dry';

const ROUND = 48;
const rings = (loft: Loft) => loft.map((s) => Array.from({length: ROUND}, (_, i) => facing(s, (i * 360) / ROUND)));

/** Highest and lowest point, to skip work for solids that never reach the surface */
export const reachOf = (lofts: readonly Loft[]): readonly [number, number] => {
  let [top, bottom] = [Infinity, -Infinity];
  for (const loft of lofts) {
    for (const s of loft) {
      const swell = Math.hypot(Math.max(s.f, s.b) * s.front.y, s.w * s.side.y);
      top = Math.min(top, s.c.y - swell);
      bottom = Math.max(bottom, s.c.y + swell);
    }
  }
  return [top, bottom];
};

/** The parts of these solids on one side of the surface, as one shape to clip with, and the line where they meet it. */
export const cutAtWater = (view: View, lofts: readonly Loft[], level: number, side: Side): {shape: string; line: string} => {
  const keep = side === 'dry' ? 1 : -1;
  const height = (p: Vec3) => (level - p.y) * keep;
  const shape: string[] = [];
  const line: string[] = [];
  for (const loft of lofts) {
    const [top, bottom] = reachOf([loft]);
    if (keep === 1 ? bottom <= level : top >= level) {
      shape.push(outline(view, loft));
      continue;
    }
    if (keep === 1 ? top >= level : bottom <= level) continue;
    const r = rings(loft);
    const cut = (quad: readonly Vec3[], seen: boolean) => {
      const out: Vec3[] = [];
      const edge: Vec3[] = [];
      quad.forEach((p, i) => {
        const q = quad[(i + 1) % quad.length]!;
        const [a, b] = [height(p), height(q)];
        if (a >= 0) out.push(p);
        if (a * b < 0) {
          const x = lerp3(p, q, a / (a - b));
          out.push(x);
          edge.push(x);
        }
      });
      if (out.length > 2) shape.push(wound(out.map(view.project)));
      if (seen && edge.length === 2) line.push(pathOf(edge.map(view.project), false));
    };
    r.forEach((ring, i) => {
      const next = r[i + 1];
      if (next) ring.forEach((p, j) => {
        const k = (j + 1) % ROUND;
        const s = loft[i]!;
        cut([p, next[j]!, next[k]!, ring[k]!], dot3(normal(s, ((j + 0.5) * 360) / ROUND), view.toEye(p)) > 0);
      });
      // The cut face itself closes the shape when it is seen end-on
      if (i === 0 || i === r.length - 1) cut(ring, false);
    });
  }
  return {shape: shape.join(''), line: line.join('')};
};
