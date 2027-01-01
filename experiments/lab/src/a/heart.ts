import {Group, Mesh} from 'three';
import {color} from '../../../../src/brand/tokens';
import {clay} from './clay';
import {ball, cone, mesh, pipe, type P} from './solid';

/**
 * A simplified heart in metres, seen from the front: x is the athlete's left,
 * y is up and z is out of the chest. Coral carries oxygen-rich blood and teal
 * carries blood on its way to the lungs, the usual red and blue in brand colours.
 */
const mm = (...v: [number, number, number]): P => [v[0] / 1000, v[1] / 1000, v[2] / 1000];
const arch = (points: readonly [number, number, number][], n = 26): P[] => {
  // Catmull-Rom through the points
  const at = (i: number) => points[Math.min(points.length - 1, Math.max(0, i))]!;
  return Array.from({length: n + 1}, (_, k) => {
    const x = (k / n) * (points.length - 1);
    const i = Math.min(points.length - 2, Math.floor(x));
    const t = x - i;
    return mm(...([0, 1, 2].map((a) => {
      const [p0, p1, p2, p3] = [at(i - 1)[a]!, at(i)[a]!, at(i + 1)[a]!, at(i + 2)[a]!];
      return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3);
    }) as [number, number, number]));
  });
};

const MUSCLE = [
  cone(mm(16, 14, -4), mm(36, -50, 12), 0.036, 0.015),
  cone(mm(6, 20, 0), mm(30, -30, 8), 0.034, 0.024),
  cone(mm(-22, 14, 12), mm(12, -40, 22), 0.033, 0.017),
  cone(mm(-10, 20, 16), mm(4, 34, 16), 0.024, 0.018),
];
const ATRIA = [ball(mm(-34, 32, 2), 0.023), ball(mm(-26, 42, 8), 0.016), ball(mm(24, 44, -18), 0.022), cone(mm(30, 42, -4), mm(36, 34, 8), 0.013, 0.008)];
export const AORTA: P[] = arch([[-2, 30, 4], [-10, 62, 6], [-2, 92, 0], [18, 98, -14], [30, 78, -30], [30, 30, -42], [26, -40, -48]], 40);

export type Heart = {readonly group: Group; /** `beat` is 0 to 1 through one heartbeat */ readonly beat: (t: number) => void; readonly materials: readonly ReturnType<typeof clay>[]};
export const makeHeart = (): Heart => {
  const group = new Group();
  const body = [...MUSCLE, ...ATRIA];
  const field = (p: P) => Math.min(...body.map((b) => b.at(...p)));
  /** Walks a point out of the muscle until it lies on the surface */
  const onSurface = ([x, y, z]: P): P => {
    let p: [number, number, number] = [x, y, z];
    for (let i = 0; i < 30; i++) {
      const d = field(p) - 0.0035;
      const e = 0.0015;
      const g = [field([p[0] + e, p[1], p[2]]) - field([p[0] - e, p[1], p[2]]), field([p[0], p[1] + e, p[2]]) - field([p[0], p[1] - e, p[2]]), field([p[0], p[1], p[2] + e]) - field([p[0], p[1], p[2] - e])];
      const l = Math.hypot(...g) || 1;
      p = [p[0] - (g[0]! / l) * d * 0.7, p[1] - (g[1]! / l) * d * 0.7, p[2] - (g[2]! / l) * d * 0.7];
    }
    return p;
  };
  const thread = (points: readonly [number, number, number][], a: number, b: number) => pipe(arch(points, 30).map(onSurface), a, b);
  const layers = {
    muscle: {parts: body, cell: 0.0019, melt: 0.007, material: clay({tint: color.coral, shade: color.coralDeep, rim: color.coralLight, edge: 0.55, gloss: 0.4, pattern: 'base = mix(base, uShade, 0.1 * smoothstep(0.1, 0.9, sin(vPlace.y * 620.0 + vPlace.x * 420.0 + sin(vPlace.x * 180.0) * 1.2) * 0.5 + 0.5));'})},
    arteries: {parts: [...pipe(AORTA, 0.0118, 0.0088), ...pipe(arch([[-7, 88, 2], [-16, 116, 0], [-34, 190, -8]], 12), 0.0048, 0.0036), ...pipe(arch([[3, 96, -6], [6, 120, -8], [4, 194, -14]], 12), 0.0042, 0.0034), ...pipe(arch([[14, 96, -14], [24, 118, -18], [44, 186, -22]], 12), 0.0042, 0.0034)], cell: 0.0018, melt: 0.003, material: clay({tint: color.coralLight, shade: color.coral, rim: color.chalk, edge: 0.3, gloss: 0.3})},
    veins: {parts: [...pipe(arch([[-6, 36, 20], [4, 58, 18], [18, 74, 4], [44, 78, -8]], 16), 0.0125, 0.0085), ...pipe(arch([[12, 70, 8], [-8, 76, -12], [-40, 72, -18]], 12), 0.0095, 0.007), ...pipe([mm(-36, 40, -4), mm(-38, 84, -4), mm(-38, 190, -8)], 0.0095, 0.009), ...pipe([mm(-34, 24, -6), mm(-28, -110, -30)], 0.0095, 0.0095)], cell: 0.0018, melt: 0.006, material: clay({tint: color.teal, shade: color.tealDeep, rim: color.tealLight, edge: 0.45, gloss: 0.3})},
    threads: {parts: [...thread([[10, 30, 34], [14, 6, 38], [24, -22, 34], [34, -50, 24]], 0.0019, 0.001), ...thread([[14, 6, 38], [30, -6, 30], [44, -18, 14]], 0.0014, 0.0008), ...thread([[20, -14, 36], [8, -26, 36], [2, -38, 32]], 0.0013, 0.0007), ...thread([[-12, 34, 30], [-32, 14, 30], [-28, -8, 30], [-6, -28, 34]], 0.0018, 0.0009), ...thread([[18, 24, 34], [40, 16, 20], [50, 0, 4]], 0.0015, 0.0008)], cell: 0.0007, melt: 0.0003, material: clay({tint: color.coralLight, shade: color.coral, rim: color.chalk, edge: 0.3, gloss: 0.2})},
  };
  const meshes = Object.values(layers).map((l) => {
    const m = new Mesh(mesh(l.parts, l.cell, l.melt), l.material);
    group.add(m);
    return m;
  });
  return {
    group,
    materials: meshes.map((m) => m.material),
    beat: (t) => {
      // The ventricles squeeze quickly and relax slowly
      const squeeze = Math.exp(-(((t - 0.22) / 0.1) ** 2)) + 0.25 * Math.exp(-(((t - 0.06) / 0.05) ** 2));
      const k = 1 - 0.075 * squeeze;
      for (const i of [0, 3]) {
        meshes[i]!.scale.set(k, 1 - 0.05 * squeeze, k);
        meshes[i]!.rotation.y = 0.07 * squeeze;
      }
      layers.arteries.material.uniforms.uSwell!.value = 0.0011 * Math.exp(-(((t - 0.34) / 0.11) ** 2));
    },
  };
};

/** Lungs: two quiet, lobed forms either side, with a hollow where the heart sits */
export const makeLungs = () => {
  const side = (s: 1 | -1) => [
    cone(mm(s * 58, 96, -22), mm(s * 78, 44, -18), 0.026, 0.046),
    cone(mm(s * 78, 40, -14), mm(s * 90, -4, -8), 0.046, 0.05),
    cone(mm(s * 74, 4, -40), mm(s * 96, -72, -36), 0.05, 0.05),
    cone(mm(s * 86, -30, -4), mm(s * 104, -74, -2), 0.042, 0.034),
  ];
  const material = clay({tint: color.suit, shade: color.tealInk, rim: color.teal, edge: 0.55, gloss: 0.1});
  const group = new Group();
  const hollow = cone(mm(8, 30, 10), mm(30, -60, 20), 0.056, 0.05);
  for (const s of [1, -1] as const) group.add(new Mesh(mesh(side(s), 0.0032, 0.007, (d, x, y, z) => Math.max(d, -hollow.at(x, y, z))), material));
  return {group, material};
};
