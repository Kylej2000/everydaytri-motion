import {useId} from 'react';
import {interpolateColors} from 'remotion';
import {color, scenery, video} from '../brand/tokens';
import {clamp, lerp} from '../motion/vec';
import {RUNNER} from '../space/runnerPose';
import {dot3, face, lerp3, pathOf, sub3, v3, type Vec3, type View} from '../space/space';
import {GroundLight, Hills, Horizon, bank, toBase, type Mood} from './OpenRoad';
import {downs, hash} from './noise';

const GROUND = RUNNER.ground;
const M = 1000;
export type Surface = 'road' | 'trail';
/** A quiet lane, one car wide, and a narrower earth path. The runner keeps to x = 0. */
export const PATHS: Record<Surface, {readonly left: number; readonly right: number}> = {road: {left: -1350, right: 1850}, trail: {left: -1050, right: 1250}};

export type PathPlace = {
  readonly view: View;
  /** How far the runner has come, in metres */
  readonly metres: number;
  readonly surface: Surface;
  readonly mood?: Mood;
  /** Trees close along both sides, 0 (open country) to 1 (an avenue) */
  readonly trees?: number;
  /** Post and rail fence on the far side */
  readonly fence?: boolean;
};

/** Things that stand at regular gaps along the path, as [number, millimetres ahead of the runner] */
const along = (metres: number, gap: number, from: number, to: number) => {
  const first = Math.ceil((metres * M + from) / gap);
  return Array.from({length: Math.max(0, Math.floor((to - from) / gap))}, (_, n) => ({i: first + n, x: (first + n) * gap - metres * M}));
};
const depthOf = (view: View, p: Vec3) => (p.x - view.eye.x) * view.forward.x + (p.y - view.eye.y) * view.forward.y + (p.z - view.eye.z) * view.forward.z;
/** Nothing that stands up may pass between the camera and the runner */
const beyond = (view: View, p: Vec3) => depthOf(view, p) > view.camera.distance * 1.06;
/** Cuts a shape to what the lens can see and a little more. Corners kilometres off screen make a renderer drop the whole shape. */
export const inSight = (view: View, pts: readonly Vec3[]): Vec3[] => {
  const planes = [(p: Vec3) => depthOf(view, p) - 400, ...[1, -1].map((side) => (p: Vec3) => 0.9 * depthOf(view, p) + side * dot3(sub3(p, view.eye), view.right))];
  return planes.reduce<Vec3[]>(
    (now, inside) =>
      now.flatMap((p, i) => {
        const q = now[(i + 1) % now.length]!;
        const [a, b] = [inside(p), inside(q)];
        return [...(a >= 0 ? [p] : []), ...(a * b < 0 ? [lerp3(p, q, a / (a - b))] : [])];
      }),
    [...pts],
  );
};
/** A strip of ground that runs the whole length of the view */
const flat = (view: View, x0: number, x1: number, z0: number, z1: number) => pathOf(inSight(view, [v3(x0, GROUND, z0), v3(x1, GROUND, z0), v3(x1, GROUND, z1), v3(x0, GROUND, z1)]).map(view.project));
/** A leafy mass: a rounded shape with an uneven, scalloped edge that is different for every seed */
const foliage = (x: number, y: number, rx: number, ry: number, seed: number) => {
  const lobes = 13;
  const at = (i: number, out: number) => {
    const a = ((i + 0.5 * (hash(seed + (i % lobes), 71) - 0.5)) / lobes) * 2 * Math.PI;
    const r = out * (0.9 + 0.2 * hash(seed + (i % lobes), 72));
    return `${(x + Math.cos(a) * rx * r).toFixed(1)} ${(y + Math.sin(a) * ry * r).toFixed(1)}`;
  };
  return `M${at(0, 0.94)}${Array.from({length: lobes}, (_, i) => `Q${at(i + 0.5, 1.13)} ${at(i + 1, 0.94)}`).join('')}Z`;
};

/** [across, up, half-width, half-height] as shares of the tree's height */
const BROADLEAF = [[-0.19, 0.47, 0.15, 0.1], [0.2, 0.5, 0.15, 0.1], [0.01, 0.52, 0.19, 0.13], [-0.14, 0.64, 0.17, 0.12], [0.14, 0.68, 0.16, 0.12], [-0.03, 0.8, 0.17, 0.13], [0.05, 0.9, 0.1, 0.08]] as const;
const POPLAR = [[0, 0.3, 0.065, 0.13], [-0.012, 0.47, 0.085, 0.16], [0.012, 0.64, 0.08, 0.16], [0, 0.8, 0.058, 0.13], [0.004, 0.92, 0.03, 0.08]] as const;

/** One tree, broad or tall and narrow: trunk, boughs, and a crown in three quiet tones. */
const Tree: React.FC<{readonly view: View; readonly foot: Vec3; readonly seed: number; readonly light: number}> = ({view, foot, seed, light}) => {
  const p = view.project(foot);
  const d = depthOf(view, foot);
  const far = clamp((d - 7 * M) / (70 * M), 0, 1) ** 0.6;
  const poplar = hash(seed, 23) > 0.66;
  const h = (poplar ? 8.6 + 2.2 * hash(seed, 21) : 6.4 + 2.2 * hash(seed, 21)) * M * p.k;
  const lean = (hash(seed, 22) - 0.5) * 0.06 * h;
  if (p.x < -h * 0.5 || p.x > video.width + h * 0.5) return null;
  const flip = hash(seed, 24) > 0.5 ? 1 : -1;
  const masses = (poplar ? POPLAR : BROADLEAF).map(([x, y, rx, ry], n) => ({
    x: p.x + lean * y + (flip * x + 0.03 * (hash(seed, 30 + n) - 0.5)) * h,
    y: p.y - (y + 0.03 * (hash(seed, 40 + n) - 0.5)) * h,
    rx: rx * h * (0.92 + 0.2 * hash(seed, 50 + n)),
    ry: ry * h,
    n,
  }));
  const crown = (dx: number, dy: number, size: number, list = masses) => list.map((m) => foliage(m.x + light * dx * m.rx, m.y - dy * m.ry, m.rx * size, m.ry * size, seed * 9 + m.n + Math.round(size * 50))).join('');
  const w = h * (poplar ? 0.014 : 0.019);
  const at = (x: number, y: number) => `${(p.x + lean * y + x * h).toFixed(1)} ${(p.y - y * h).toFixed(1)}`;
  const trunk = interpolateColors(far, [0, 1], [scenery.trunk, scenery.hillFar]);
  const leaf = interpolateColors(far, [0, 1], [scenery.leaf, scenery.leafFar]);
  return (
    <g>
      <path d={`M${(p.x - w * 1.6).toFixed(1)} ${p.y.toFixed(1)}Q${at(-0.013, 0.08)} ${at(-0.01, 0.5)}L${at(0.009, 0.5)}Q${at(0.013, 0.08)} ${(p.x + w * 1.7).toFixed(1)} ${p.y.toFixed(1)}Z`} fill={trunk} />
      {poplar ? null : <path d={`M${at(0, 0.27)}Q${at(-0.05, 0.38)} ${at(-0.15, 0.47)}M${at(0, 0.32)}Q${at(0.04, 0.42)} ${at(0.14, 0.5)}`} stroke={trunk} strokeWidth={w * 0.7} fill="none" />}
      <path d={crown(0, 0, 1)} fill={leaf} />
      {/* The side the sun reaches, then a breath of its colour along the top */}
      <path d={crown(0.2, 0.22, 0.72, masses.slice(1))} fill={scenery.leafLit} opacity={lerp(0.34, 0.14, far)} />
      <path d={crown(0.4, 0.42, 0.4, masses.slice(3))} fill={scenery.leafLit} opacity={lerp(0.4, 0.12, far)} />
    </g>
  );
};

/** Grass at the edge of the path, with a few flowers. Close to the camera it stands in front of the picture. */
const Verge: React.FC<{readonly view: View; readonly metres: number; readonly z: number; readonly side: 1 | -1; readonly part: 'back' | 'front'}> = ({view, metres, z, side, part}) => {
  const blades: string[] = [];
  const pale: string[] = [];
  const flowers: {x: number; y: number; r: number; warm: boolean}[] = [];
  const reach = view.camera.distance + 9 * M;
  for (const {i, x} of along(metres, 74, -reach, reach)) {
    for (const row of [0, 1]) {
      const n = i * 2 + row;
      const out = z + side * (40 + row * 260 + 260 * hash(n, 8));
      const foot = v3(x + 60 * hash(n, 3), GROUND, out);
      const d = depthOf(view, foot);
      if (d < 500 || d > 19 * M || d < view.camera.distance !== (part === 'front')) continue;
      const q = view.project(foot);
      if (q.x < -80 || q.x > video.width + 80 || q.y > video.height + 200) continue;
      const h = (70 + 150 * hash(n, 6) * downs(x / 2400 + metres * 0.42, 1)) * (row ? 1.35 : 1);
      const bend = (hash(n, 9) - 0.42) * 90;
      const w = 13;
      const up = [v3(foot.x - w, GROUND, out), v3(foot.x + bend, GROUND - h, out), v3(foot.x + w, GROUND, out), v3(foot.x + 30 - bend * 0.6, GROUND - h * 0.72, out + 8), v3(foot.x - 24, GROUND, out)].map(view.project);
      (hash(n, 12) > 0.72 ? pale : blades).push(pathOf(up));
      if (hash(n, 14) > 0.965) flowers.push({...view.project(v3(foot.x + bend, GROUND - h - 12, out)), r: 15 * q.k, warm: hash(n, 15) > 0.45});
    }
  }
  return (
    <g>
      <path d={blades.join('')} fill={part === 'front' ? scenery.leaf : scenery.grass} opacity={0.95} />
      <path d={pale.join('')} fill={part === 'front' ? scenery.grass : scenery.leafLit} opacity={0.75} />
      {flowers.map((f, n) => (
        <circle key={n} cx={f.x} cy={f.y} r={f.r} fill={f.warm ? color.coral : color.mist} opacity={0.8} />
      ))}
    </g>
  );
};

/** Tufts scattered over the fields beside the path, so the ground there has depth and speed too */
const Meadow: React.FC<{readonly view: View; readonly metres: number; readonly from: number; readonly side: 1 | -1; readonly part: 'back' | 'front'}> = ({view, metres, from, side, part}) => {
  const tufts: string[] = [];
  for (const {i, x} of along(metres, 330, -16 * M, 26 * M)) {
    for (let row = 0; row < 5; row++) {
      const n = i * 5 + row;
      const foot = v3(x + 320 * hash(n, 3), GROUND, from + side * (row + hash(n, 8)) * 1150);
      const d = depthOf(view, foot);
      if (d < 700 || d > 26 * M || d < view.camera.distance !== (part === 'front')) continue;
      const q = view.project(foot);
      if (q.x < -60 || q.x > video.width + 60 || q.y > video.height + 120) continue;
      const h = 90 + 120 * hash(n, 6);
      tufts.push(...[-1, 0, 1].map((b) => pathOf([v3(foot.x - 12 + b * 26, GROUND, foot.z), v3(foot.x + b * 74, GROUND - h * (b ? 0.72 : 1), foot.z), v3(foot.x + 12 + b * 26, GROUND, foot.z)].map(view.project))));
    }
  }
  return <path d={tufts.join('')} fill={scenery.grass} opacity={0.62} />;
};

const Fence: React.FC<{readonly view: View; readonly metres: number; readonly z: number}> = ({view, metres, z}) => {
  const gap = 2600;
  const posts = along(metres, gap, -46 * M, 60 * M).filter(({x}) => beyond(view, v3(x, GROUND, z)));
  const rail = (x: number, up: number) => face(view, [v3(x, GROUND - up, z), v3(x + gap, GROUND - up, z), v3(x + gap, GROUND - up - 95, z), v3(x, GROUND - up - 95, z)], 400);
  return (
    <g>
      <path d={posts.flatMap(({x}) => [rail(x, 320), rail(x, 620), rail(x, 920)]).join('')} fill={scenery.rail} opacity={0.75} />
      <path d={posts.map(({x}) => face(view, [v3(x - 60, GROUND, z + 20), v3(x + 60, GROUND, z + 20), v3(x + 60, GROUND - 1130, z + 20), v3(x - 60, GROUND - 1130, z + 20)], 400)).join('')} fill={scenery.sill} opacity={0.9} />
    </g>
  );
};

const Ground: React.FC<PathPlace & {readonly id: string}> = ({view, metres, surface, trees = 1, id}) => {
  const {left, right} = PATHS[surface];
  const far = 700 * M;
  const trail = surface === 'trail';
  // A worn edge, never a ruled line
  const edge = (z: number, side: 1 | -1) =>
    along(metres, 420, -24 * M, 34 * M)
      .map(({i, x}) => face(view, [v3(x, GROUND, z), v3(x + 130, GROUND, z - side * (40 + 110 * hash(i, 61))), v3(x + 300, GROUND, z - side * (20 + 90 * hash(i, 62))), v3(x + 470, GROUND, z), v3(x + 230, GROUND, z + side * 60)], 400))
      .join('');
  const specks = (gap: number, seed: number, long: number, wide: number, share = 1) =>
    along(metres, gap, -9 * M, 20 * M)
      .flatMap(({i, x}) => [0, 1, 2, 3].map((n) => ({n: i * 4 + n, x})))
      .filter(({n}) => hash(n, seed + 5) < share)
      .map(({n, x}) => {
        const z = left + 150 + hash(n, seed) * (right - left - 300);
        const at = x + gap * hash(n, seed + 1);
        const l = long * (0.4 + hash(n, seed + 2));
        return face(view, [v3(at, GROUND, z), v3(at + l / 2, GROUND, z - wide), v3(at + l, GROUND, z), v3(at + l / 2, GROUND, z + wide)], 300);
      })
      .join('');
  return (
    <g>
      <path d={flat(view, -far, far, left, right)} fill={`url(#${id}-path)`} />
      <g fill={trail ? scenery.trailFar : color.carbon} opacity={trail ? 0.3 : 0.22}>
        <path d={trail ? flat(view, -far, far, -260, 300) : flat(view, -far, far, -700, -260) + flat(view, -far, far, 760, 1200)} />
      </g>
      <path d={edge(left, -1) + edge(right, 1)} fill={scenery.field} />
      {/* Grain and small stones make speed visible */}
      <path d={specks(520, 70, trail ? 130 : 420, trail ? 22 : 6)} fill={color.mist} opacity={trail ? 0.12 : 0.13} />
      <path d={specks(760, 80, trail ? 90 : 60, trail ? 26 : 18, 0.7)} fill={color.carbon} opacity={0.28} />
      {/* Fallen leaves */}
      {trees > 0.3 ? <path d={specks(1100, 90, 90, 30, 0.45)} fill={color.coral} opacity={0.5} /> : null}
      {/* Shade of the trees, lying across the way */}
      {trees > 0
        ? along(metres, 6400, -24 * M, 52 * M).map(({i, x}) => (
            <path
              key={i}
              opacity={0.2 * trees}
              fill={color.carbon}
              d={[0, 1, 2, 3, 4]
                .map((n) => {
                  const [cx, cz, r] = [x + 2600 * hash(i * 5 + n, 101), lerp(left - 500, right + 500, hash(i * 5 + n, 102)), 420 + 620 * hash(i * 5 + n, 103)];
                  return face(view, Array.from({length: 18}, (_, k) => v3(cx + Math.cos((k / 9) * Math.PI) * r * 1.25, GROUND, cz + Math.sin((k / 9) * Math.PI) * r * (0.72 + 0.16 * Math.sin(k * 2.1 + n)))), 300);
                })
                .join('')}
            />
          ))
        : null}
    </g>
  );
};

/** Trees on both sides, furthest first. Open country has them in ones and twos, well back. */
const Trees: React.FC<PathPlace> = ({view, metres, surface, trees = 1, mood}) => {
  const {left, right} = PATHS[surface];
  const gap = 6400;
  const sunward = (mood?.sun ?? 0) >= view.camera.azimuth * -1 ? 1 : -1;
  const list = along(metres, gap, -95 * M, 170 * M).flatMap(({i, x}) =>
    ([-1, 1] as const).flatMap((side) => {
      const n = i * 2 + (side === 1 ? 1 : 0);
      if (hash(n, 17) > 0.16 + 0.84 * trees) return [];
      const z = (side === -1 ? left : right) + side * lerp(9500 + 9000 * hash(n, 19), 2700 + 1500 * hash(n, 19), trees);
      const foot = v3(x + 2600 * (hash(n, 18) - 0.5), GROUND, z);
      return beyond(view, foot) ? [{n, foot, d: depthOf(view, foot)}] : [];
    }),
  );
  return (
    <g>
      {list
        .sort((a, b) => b.d - a.d)
        .map(({n, foot}) => (
          <Tree key={n} view={view} foot={foot} seed={n} light={sunward} />
        ))}
    </g>
  );
};

/** A country lane or an earth path at first light, for a camera in real space. Draw the runner after it, then <PathFront>. */
export const RunningPath: React.FC<PathPlace> = (place) => {
  const {view, metres, surface, mood = {sun: 14, warmth: 1}, trees = 1, fence = false} = place;
  const id = useId();
  const h = view.horizon;
  const {left, right} = PATHS[surface];
  const tones = surface === 'trail' ? [scenery.trailFar, scenery.trail, scenery.trailNear] : [scenery.roadFar, scenery.road, scenery.roadNear];
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-path`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={h} y2={1920}>
          {tones.map((t, i) => (
            <stop key={t} offset={[0, 0.4, 1][i]} stopColor={t} />
          ))}
        </linearGradient>
      </defs>
      <Horizon view={view} mood={mood} id={id} />
      <Hills view={view} metres={metres} id={id} />
      <path d={toBase(bank(view, metres, 95, (x) => 3.4 + 2.4 * downs(x / 7, 5)), h + 30)} fill={scenery.bankFar} />
      <path d={toBase(bank(view, metres, 46, (x) => 1.7 + 1 * downs(x / 4, 3)), h + 60)} fill={scenery.bank} />
      <Ground {...place} id={id} />
      <GroundLight id={id} strength={mood.warmth} />
      {fence ? <Fence view={view} metres={metres} z={left - 1900} /> : null}
      <Trees {...place} trees={trees} mood={mood} />
      <Meadow view={view} metres={metres} from={left - 500} side={-1} part="back" />
      <Meadow view={view} metres={metres} from={right + 500} side={1} part="back" />
      <Verge view={view} metres={metres} z={left} side={-1} part="back" />
      <Verge view={view} metres={metres} z={right} side={1} part="back" />
    </g>
  );
};

/** Grass between the camera and the path. Goes over the runner, and never reaches above their feet in the cameras provided. */
export const PathFront: React.FC<PathPlace> = ({view, metres, surface}) => (
  <g>
    <Meadow view={view} metres={metres} from={PATHS[surface].left - 500} side={-1} part="front" />
    <Meadow view={view} metres={metres} from={PATHS[surface].right + 500} side={1} part="front" />
    <Verge view={view} metres={metres} z={PATHS[surface].left} side={-1} part="front" />
    <Verge view={view} metres={metres} z={PATHS[surface].right} side={1} part="front" />
  </g>
);

