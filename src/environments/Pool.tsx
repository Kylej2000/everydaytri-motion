import {useId} from 'react';
import {color, scenery, video} from '../brand/tokens';
import {clamp, lerp, mod} from '../motion/vec';
import {dot3, face, pathOf, sub3, v3, type Dot, type Vec3, type View} from '../space/space';
import {Horizon} from './OpenRoad';
import {hash} from './noise';

/**
 * A 25-metre, five-lane indoor pool, in millimetres. The swimmer stays at the
 * origin in the middle lane and the pool moves past: `at` is how far along the
 * length they are. The still surface is y = 0. Everything is real geometry, so
 * one pool serves every camera, over or under the water.
 */
export const POOL = {length: 25000, lane: 2500, lanes: 5, floor: 1400, deck: -70, ceiling: -6200} as const;
const SIDE = (POOL.lanes * POOL.lane) / 2;
const HALL = {back: -SIDE - 2600, front: SIDE + 2600, start: -5200, end: POOL.length + 5200} as const;
const FLAGS = [5000, POOL.length - 5000] as const;

export type PoolProps = {
  readonly view: View;
  /** Millimetres from the start wall to the swimmer */
  readonly at: number;
  readonly seconds: number;
};

const flat = (x0: number, x1: number, y: number, z0: number, z1: number): Vec3[] => [v3(x0, y, z0), v3(x1, y, z0), v3(x1, y, z1), v3(x0, y, z1)];
const side = (x0: number, x1: number, y0: number, y1: number, z: number): Vec3[] => [v3(x0, y0, z), v3(x1, y0, z), v3(x1, y1, z), v3(x0, y1, z)];
const across = (x: number, y0: number, y1: number, z0: number, z1: number): Vec3[] => [v3(x, y0, z0), v3(x, y0, z1), v3(x, y1, z1), v3(x, y1, z0)];

/** Distances worth drawing either side of the swimmer */
const span = (view: View, at: number, step: number, reach = 14000) => {
  const from = Math.max(0, at + view.eye.x - reach);
  const to = Math.min(POOL.length, at + view.eye.x + reach);
  return Array.from({length: Math.max(0, Math.floor(to / step) - Math.ceil(from / step) + 1)}, (_, i) => (Math.ceil(from / step) + i) * step - at);
};
const ACROSS = (step: number) => Array.from({length: Math.round((2 * SIDE) / step) + 1}, (_, i) => -SIDE + i * step);

/** A strip in the distance that fades up from nothing to full near the camera */
const visible = (view: View, p: Vec3, near: number, far: number) => clamp((far - dot3(sub3(p, view.eye), view.forward)) / (far - near), 0, 1);

/** Floor, walls, tiles and lane markings. Drawn first, whichever side of the surface the camera is on. */
export const PoolBasin: React.FC<PoolProps> = ({view, at}) => {
  const id = useId();
  const {floor, length} = POOL;
  const [x0, x1] = [-at, length - at];
  const lanes = Array.from({length: POOL.lanes}, (_, i) => -SIDE + POOL.lane * (i + 0.5));
  const seam = view.project(v3(0, floor, -SIDE)).y;
  const tiles = (step: number) =>
    [
      ...span(view, at, step).map((x) => face(view, flat(x - 5, x + 5, floor, -SIDE, SIDE))),
      ...ACROSS(step).map((z) => face(view, flat(x0, x1, floor, z - 5, z + 5))),
      ...span(view, at, step).flatMap((x) => [-SIDE, SIDE].map((z) => face(view, side(x - 4, x + 4, POOL.deck, floor, z)))),
      ...[0, 1, 2, 3].flatMap((i) => [-SIDE, SIDE].map((z) => face(view, side(x0, x1, i * 400 + 60, i * 400 + 68, z)))),
      ...[x0, x1].flatMap((x) => ACROSS(step).map((z) => face(view, across(x, POOL.deck, floor, z - 4, z + 4)))),
      ...[x0, x1].flatMap((x) => [0, 1, 2, 3].map((i) => face(view, across(x, i * 400 + 60, i * 400 + 68, -SIDE, SIDE)))),
    ].join('');
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-floor`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={clamp(seam, -200, 1700)} y2="1960">
          <stop offset="0" stopColor={scenery.poolFloor} />
          <stop offset="1" stopColor={scenery.poolFloorNear} />
        </linearGradient>
        <linearGradient id={`${id}-wall`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={view.project(v3(0, 0, -SIDE)).y} y2={seam}>
          <stop offset="0" stopColor={scenery.poolWall} />
          <stop offset="1" stopColor={scenery.poolWallFoot} />
        </linearGradient>
      </defs>
      {[-SIDE, SIDE].map((z) => (
        <path key={z} d={face(view, side(x0, x1, POOL.deck, floor, z))} fill={`url(#${id}-wall)`} />
      ))}
      {[x0, x1].map((x) => (
        <path key={x} d={face(view, across(x, POOL.deck, floor, -SIDE, SIDE))} fill={scenery.poolWall} />
      ))}
      <path d={face(view, flat(x0, x1, floor, -SIDE, SIDE))} fill={`url(#${id}-floor)`} />
      <path d={tiles(500)} fill={scenery.grout} opacity={0.42} />
      {/* Lane lines, each ending in a T two metres before the wall, and the target above it */}
      <g fill={scenery.laneMark}>
        {lanes.map((z) => (
          <path
            key={z}
            d={[
              face(view, flat(x0 + 2000, x1 - 2000, floor - 1, z - 125, z + 125)),
              ...[x0 + 2000, x1 - 2000].map((x) => face(view, flat(x - 125, x + 125, floor - 1, z - 500, z + 500))),
            ].join('')}
            opacity={0.8}
          />
        ))}
        {[x0, x1].map((x) =>
          lanes.map((z) => (
            <path key={`${x}${z}`} d={face(view, across(x + (x < 0 ? 4 : -4), 60, floor, z - 125, z + 125)) + face(view, across(x + (x < 0 ? 4 : -4), 300, 550, z - 250, z + 250))} opacity={0.72} />
          )),
        )}
      </g>
    </g>
  );
};

/** A net of light on the floor, drifting as the surface moves. */
export const Caustics: React.FC<PoolProps & {readonly strength?: number}> = ({view, at, seconds, strength = 1}) => {
  const CELL = 620;
  const y = POOL.floor - 2;
  const node = (i: number, j: number) => {
    const a = hash(i * 31 + j, 3) * 6.28;
    const b = hash(i * 17 + j * 5, 8) * 6.28;
    return v3((i + 0.5 * (j % 2) + 0.34 * Math.sin(a + seconds * 0.9) + 0.14 * Math.sin(b + seconds * 1.7)) * CELL - at, y, (j + 0.34 * Math.cos(b + seconds * 0.8) + 0.14 * Math.cos(a + seconds * 1.5)) * CELL * 0.8);
  };
  const i0 = Math.floor((at + view.eye.x + view.forward.x * 4200) / CELL);
  const middle = Math.round((view.eye.z + view.forward.z * 4200) / (CELL * 0.8));
  const bands: string[][] = [[], [], []];
  for (let i = i0 - 11; i <= i0 + 11; i++) {
    for (let j = middle - 8; j <= middle + 8; j++) {
      const [p, q, r] = [node(i, j), node(i + 1, j), node(i + (mod(j, 2) ? 1 : 0), j + 1)];
      if (Math.abs(p.z) > SIDE - 400 || p.x < -at || p.x > POOL.length - at) continue;
      const seen = visible(view, p, 2200, 9500);
      if (seen < 0.06 || [p, q, r].some((n) => dot3(sub3(n, view.eye), view.forward) < 700)) continue;
      const bend = (a: Vec3, b: Vec3, n: number) => {
        const [s, e] = [view.project(a), view.project(b)];
        const m = view.project(v3((a.x + b.x) / 2 + Math.sin(seconds * 1.1 + n) * 90, y, (a.z + b.z) / 2 + Math.cos(seconds * 0.9 + n * 2) * 90));
        return `M${s.x.toFixed(1)} ${s.y.toFixed(1)}Q${(2 * m.x - (s.x + e.x) / 2).toFixed(1)} ${(2 * m.y - (s.y + e.y) / 2).toFixed(1)} ${e.x.toFixed(1)} ${e.y.toFixed(1)}`;
      };
      bands[Math.min(2, Math.floor(seen * 3))]!.push(bend(p, q, i + j), bend(p, r, i * 2 + j), ...(hash(i, j) > 0.5 ? [bend(q, r, j)] : []));
    }
  }
  const k = view.camera.focal / 3600;
  return (
    <g fill="none" stroke={scenery.sheen} strokeLinecap="round">
      {bands.map((b, i) => (
        <g key={i}>
          <path d={b.join('')} strokeWidth={(5 + 8 * i) * k} opacity={(0.05 + 0.035 * i) * strength} />
          <path d={b.join('')} strokeWidth={(1.6 + 2 * i) * k} opacity={(0.1 + 0.07 * i) * strength} />
        </g>
      ))}
    </g>
  );
};

/** Short curved glints on the surface. The same water from above and below. */
const ripples = (view: View, at: number, seconds: number, size: number, edge: number): string[] => {
  const groups: string[][] = [[], [], []];
  const [cx, cz] = [size, size * 0.42];
  const i0 = Math.round((at + view.eye.x + view.forward.x * 5200) / cx);
  const j0 = Math.round((view.eye.z + view.forward.z * 5200) / cz);
  for (let i = i0 - 13; i <= i0 + 13; i++) {
    for (let j = j0 - 24; j <= j0 + 24; j++) {
      const n = i * 97 + j * 13;
      const life = 0.5 + 0.5 * Math.sin(seconds * (0.8 + hash(n, 1)) + hash(n, 2) * 6.28);
      if (life < 0.25 || hash(n, 9) < 0.35) continue;
      const x = (i + hash(n, 3)) * cx - at + 60 * Math.sin(seconds * 0.7 + n);
      const z = (j + hash(n, 4)) * cz;
      if (x < -at + edge || x > POOL.length - at - edge || Math.abs(z) > SIDE - edge) continue;
      const d = dot3(sub3(v3(x, 0, z), view.eye), view.forward);
      if (d < 500 || d > 15000) continue;
      const long = size * (0.25 + 0.5 * hash(n, 5)) * life;
      const thick = size * 0.032 * life;
      const pts = Array.from({length: 7}, (_, k) => (k / 6) * 2 - 1);
      const wave = (u: number) => size * 0.05 * Math.sin(u * 2.6 + n + seconds * 1.4);
      // Lens-shaped, lying across the lanes' direction of travel
      const top = pts.map((u) => view.project(v3(x + u * long, 0, z + wave(u) + thick * (1 - u * u))));
      const low = pts.map((u) => view.project(v3(x + u * long, 0, z + wave(u) - thick * (1 - u * u))));
      groups[Math.min(2, Math.floor(hash(n, 6) * 3))]!.push(pathOf([...top, ...low.reverse()]));
    }
  }
  return groups.map((g) => g.join(''));
};
const steepness = (view: View) => clamp(-dot3(view.forward, v3(0, -1, 0)), 0, 1);

/** The surface seen from underneath: a bright, moving ceiling. */
export const SurfaceBelow: React.FC<PoolProps & {readonly opacity?: number}> = ({view, at, seconds, opacity = 1}) => {
  const id = useId();
  const sheet = face(view, flat(-at, POOL.length - at, 0, -SIDE, SIDE));
  const [a, b, c] = ripples(view, at, seconds, 720, 0);
  const fine = ripples(view, at, seconds * 1.2 + 9, 300, 0).join('');
  const h = view.horizon;
  return (
    <g>
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2={Math.max(200, h)}>
          <stop offset="0" stopColor={scenery.water} />
          <stop offset="0.55" stopColor={scenery.waterMid} />
          <stop offset="1" stopColor={scenery.poolWall} />
        </linearGradient>
        <radialGradient id={`${id}-sun`} gradientUnits="userSpaceOnUse" cx={540 + 26 * Math.sin(seconds * 0.42)} cy={-40} r={900}>
          <stop offset="0" stopColor={scenery.sheen} stopOpacity={0.55} />
          <stop offset="0.5" stopColor={color.teal} stopOpacity={0.2} />
          <stop offset="1" stopColor={color.teal} stopOpacity={0} />
        </radialGradient>
        <clipPath id={`${id}-clip`}>
          <path d={sheet} />
        </clipPath>
      </defs>
      <path d={sheet} fill={`url(#${id})`} opacity={opacity} />
      <g clipPath={`url(#${id}-clip)`}>
        <rect width={video.width} height={video.height} fill={`url(#${id}-sun)`} />
        <g fill={scenery.sheen}>
          <path d={fine} opacity={0.1} />
          <path d={a} opacity={0.12} />
          <path d={b} opacity={0.2} />
          <path d={c} fill={color.chalk} opacity={0.2} />
        </g>
      </g>
    </g>
  );
};

/** Slanting light from the surface to the floor, swaying slowly. */
export const LightShafts: React.FC<PoolProps & {readonly strength?: number}> = ({view, at, seconds, strength = 1}) => {
  const id = useId();
  const pitch = 1900;
  const i0 = Math.round((at + view.forward.x * 3000) / pitch);
  const top = view.project(v3(0, 0, -600)).y;
  const foot = view.project(v3(0, POOL.floor, -600)).y;
  return (
    <g>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={top} y2={foot}>
        <stop offset="0" stopColor={scenery.sheen} stopOpacity={0.5} />
        <stop offset="0.6" stopColor={scenery.sheen} stopOpacity={0.16} />
        <stop offset="1" stopColor={scenery.sheen} stopOpacity={0} />
      </linearGradient>
      {Array.from({length: 11}, (_, n) => {
        const i = i0 - 5 + n;
        const x = (i + 0.7 * hash(i, 21)) * pitch - at;
        const z = -3800 + 3300 * hash(i, 22);
        const wide = 180 + 420 * hash(i, 23);
        const sway = 130 * Math.sin(seconds * 0.5 + i * 1.7);
        const glow = (0.55 + 0.45 * Math.sin(seconds * 0.8 + i * 2.3)) * strength;
        return [1, 0.66, 0.34].map((w) => <path key={`${i}${w}`} d={face(view, [v3(x - wide * w, 0, z), v3(x + wide * w, 0, z), v3(x + wide * w * 1.6 - 620 + sway, POOL.floor, z), v3(x - wide * w * 1.6 - 620 + sway, POOL.floor, z)])} fill={`url(#${id})`} opacity={0.15 * glow} />);
      })}
    </g>
  );
};

/** Water between the camera and the far end, which hides distance softly. */
export const Haze: React.FC<{readonly view: View; readonly strength?: number}> = ({view, strength = 1}) => {
  const id = useId();
  const h = view.horizon;
  return (
    <g>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={h - 420} y2={h + 460}>
        <stop offset="0" stopColor={scenery.waterMid} stopOpacity={0} />
        <stop offset="0.48" stopColor={scenery.waterMid} stopOpacity={0.9 * strength} />
        <stop offset="1" stopColor={scenery.waterMid} stopOpacity={0} />
      </linearGradient>
      <rect y={h - 420} width={video.width} height={880} fill={`url(#${id})`} />
    </g>
  );
};

const FLOAT = {pitch: 172, long: 136, radius: 52} as const;

/** Lane ropes as strings of floats: coral for the last five metres, as in a real pool. They ride the ripples. */
export const LaneRopes: React.FC<PoolProps & {readonly which: 'far' | 'near'; readonly under?: boolean}> = ({view, at, seconds, which, under = false}) => {
  const inks = {[color.coral]: [] as string[], [color.chalk]: [] as string[], [color.teal]: [] as string[]};
  const shade: string[] = [];
  const cable: string[] = [];
  const facing = view.eye.z >= 0 ? 1 : -1;
  const lines = Array.from({length: POOL.lanes - 1}, (_, i) => -SIDE + POOL.lane * (i + 1));
  // Seen along the lane, ropes on both sides are behind the swimmer
  const along = Math.abs(view.forward.z) < 0.25;
  const list = lines.filter((z) => (which === 'near') === (!along && z * facing > 0));
  for (const z of list) {
    for (const x of span(view, at, FLOAT.pitch, 13000)) {
      const d = dot3(sub3(v3(x, 0, z), view.eye), view.forward);
      // Floats right against the lens would only be blocks of colour
      if (d < (which === 'near' ? 1700 : 420) || d > 16000) continue;
      const dip = 9 * Math.sin(x / 640 + seconds * 2.1 + z) + 5 * Math.sin(x / 260 + seconds * 3.2);
      const a = view.project(v3(x, dip, z));
      const b = view.project(v3(x + FLOAT.long, dip + 2, z));
      if (Math.max(a.x, b.x) < -60 || Math.min(a.x, b.x) > video.width + 60 || a.y < -60 || a.y > video.height + 60) continue;
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const r = FLOAT.radius * a.k;
      // Width square to the rope, or a full disc when it is seen end-on
      const [nx, ny] = len > r * 0.5 ? [(-(b.y - a.y) / len) * r, ((b.x - a.x) / len) * r] : [r, 0];
      const quad = (from: number, to: number) => pathOf([[a, from], [b, from], [b, to], [a, to]].map(([p, n]) => ({x: (p as Dot).x + nx * (n as number), y: (p as Dot).y + ny * (n as number)})));
      const metre = x + at;
      const ink = metre < 5000 || metre > POOL.length - 5000 ? color.coral : Math.floor(metre / (FLOAT.pitch * 6)) % 2 ? color.chalk : color.teal;
      inks[ink]!.push(quad(-1, 1));
      const c = view.project(v3(x + FLOAT.pitch + 4, dip, z));
      cable.push(pathOf([b, c], false));
      const downSide = ny >= 0 ? 1 : -1;
      shade.push(quad(under ? -downSide : downSide * 0.1, under ? downSide * 0.2 : downSide));
    }
  }
  return (
    <g opacity={(under ? 0.78 : 0.95) * (which === 'near' ? clamp((view.camera.distance - 2400) / 900, 0, 1) : 1)}>
      <path d={cable.join('')} stroke={color.slate} strokeWidth={3} />
      {/* The matching stroke rounds the corners of each float */}
      {Object.entries(inks).map(([ink, d]) => (
        <path key={ink} d={d.join('')} fill={ink} stroke={ink} strokeWidth={4} strokeLinejoin="round" />
      ))}
      <path d={shade.join('')} fill={under ? scenery.sheen : scenery.waterDeep} opacity={under ? 0.16 : 0.55} />
    </g>
  );
};

/** The hall round the pool: deck, windows to the hills, starting blocks and the brand's three bars along the wall. */
export const PoolHall: React.FC<PoolProps & {readonly flags?: boolean; /** The three bars along the walls */ readonly stripe?: boolean}> = ({view, at, seconds, flags = true, stripe = true}) => {
  const id = useId();
  const X = (x: number) => x - at;
  const {ceiling, deck} = POOL;
  const windows = Array.from({length: 7}, (_, i) => -2600 + i * 4300);
  const glass = windows.map((x) => face(view, side(X(x), X(x + 3300), -4700, -1250, HALL.back))).join('');
  const foot = view.project(v3(0, deck, HALL.back)).y;
  const top = view.project(v3(0, ceiling, HALL.back)).y;
  const bars = (wall: (a: number, b: number, y0: number, y1: number) => Vec3[], from: number, to: number) =>
    [color.teal, color.coral, color.chalk].map((ink, i) => {
      const step = (to - from) / 3;
      return <path key={ink} d={face(view, wall(from + step * i + 60, from + step * (i + 1) - 60, -900, -780))} fill={ink} opacity={0.75} />;
    });
  return (
    <g>
      <defs>
        <clipPath id={`${id}-glass`}>
          <path d={glass} />
        </clipPath>
        <linearGradient id={`${id}-wall`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={Math.max(-400, top)} y2={foot}>
          <stop offset="0" stopColor={scenery.hallWall} />
          <stop offset="1" stopColor={scenery.hallFoot} />
        </linearGradient>
        <linearGradient id={`${id}-sky`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={view.horizon - 900} y2={view.horizon}>
          <stop offset="0" stopColor={color.tealDeep} />
          <stop offset="1" stopColor={scenery.dawn} />
        </linearGradient>
        <linearGradient id={`${id}-deck`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={foot} y2="1920">
          <stop offset="0" stopColor={scenery.poolDeck} />
          <stop offset="1" stopColor={scenery.poolDeckNear} />
        </linearGradient>
      </defs>
      <rect width={video.width} height={video.height} fill={scenery.hallFoot} />
      <path d={face(view, side(X(HALL.start), X(HALL.end), ceiling, deck, HALL.back))} fill={`url(#${id}-wall)`} />
      <path d={face(view, side(X(HALL.start), X(HALL.end), ceiling, deck, HALL.front))} fill={`url(#${id}-wall)`} />
      <path d={face(view, across(X(HALL.end), ceiling, deck, HALL.back, HALL.front))} fill={scenery.hallWall} />
      <path d={face(view, across(X(HALL.start), ceiling, deck, HALL.back, HALL.front))} fill={scenery.hallWall} />
      <path d={face(view, flat(X(HALL.start), X(HALL.end), deck, HALL.back, HALL.front))} fill={`url(#${id}-deck)`} />
      {/* Windows, with the same hills as the bike videos outside */}
      <g clipPath={`url(#${id}-glass)`}>
        <rect width={video.width} height={video.height} fill={`url(#${id}-sky)`} />
        <Horizon view={view} mood={{sun: 8, warmth: 1}} id={id} />
        <rect y={view.horizon} width={video.width} height={900} fill={scenery.plain} />
      </g>
      <path d={windows.map((x) => face(view, side(X(x + 1620), X(x + 1680), -4700, -1250, HALL.back + 8)) + face(view, side(X(x), X(x + 3300), -3060, -3010, HALL.back + 8))).join('')} fill={scenery.sash} />
      {stripe && bars((a, b, y0, y1) => side(X(a), X(b), y0, y1, HALL.back + 6), 800, 24200)}
      {stripe && bars((a, b, y0, y1) => across(X(HALL.end - 6), y0, y1, a, b), HALL.back + 700, HALL.front - 700)}
      {/* Starting blocks */}
      {[0, POOL.length].flatMap((end) =>
        Array.from({length: POOL.lanes}, (_, i) => {
          const z = -SIDE + POOL.lane * (i + 0.5);
          const out = end === 0 ? -1 : 1;
          const [a, b] = [X(end + out * 150), X(end + out * 720)];
          return (
            <g key={`${end}${i}`}>
              <path d={face(view, side(a, b, -560, deck, z + 250))} fill={color.slate} />
              <path d={face(view, across(a, -560, deck, z - 250, z + 250))} fill={color.frameLight} />
              <path d={face(view, [v3(a, -560, z - 250), v3(b, -720, z - 250), v3(b, -720, z + 250), v3(a, -560, z + 250)])} fill={color.coral} />
            </g>
          );
        }),
      )}
      {flags ? FLAGS.map((x) => <Flags key={x} view={view} x={X(x)} seconds={seconds} />) : null}
    </g>
  );
};

/** Backstroke flags in the brand's three colours */
const Flags: React.FC<{readonly view: View; readonly x: number; readonly seconds: number}> = ({view, x, seconds}) => {
  const n = 42;
  const pitch = (2 * SIDE + 1200) / n;
  const sag = (t: number) => -2350 + 190 * (1 - (2 * t - 1) ** 2);
  const at = (i: number) => v3(x, sag(i / n), -SIDE - 600 + i * pitch);
  if (dot3(sub3(v3(x, -2200, 0), view.eye), view.forward) < 900) return null;
  return (
    <g opacity={0.9}>
      <path d={pathOf(Array.from({length: n + 1}, (_, i) => view.project(at(i))), false)} fill="none" stroke={color.slate} strokeWidth={2} />
      {[color.teal, color.coral, color.chalk].map((ink, c) => (
        <path
          key={ink}
          fill={ink}
          d={Array.from({length: n}, (_, i) => i)
            .filter((i) => i % 3 === c)
            .map((i) => {
              const [a, b] = [at(i + 0.1), at(i + 0.9)];
              const tip = v3(x + 40 * Math.sin(seconds * 1.3 + i), a.y + 330, (a.z + b.z) / 2);
              return face(view, [a, b, tip]);
            })
            .join('')}
        />
      ))}
    </g>
  );
};

/** The surface seen from above: tinted near the camera, a mirror of the windows further away. */
export const SurfaceAbove: React.FC<PoolProps> = ({view, at, seconds}) => {
  const id = useId();
  const sheet = face(view, flat(-at, POOL.length - at, 0, -SIDE, SIDE));
  const [a, b, c] = ripples(view, at, seconds, 560, 60);
  const far = view.project(v3(view.forward.x * 9000, 0, view.forward.z * 9000)).y;
  // Looking straight down, water is clear. Towards the horizon it reflects.
  const steep = clamp(-view.eye.y / Math.hypot(view.eye.x, view.eye.y, view.eye.z), 0, 1);
  const grazing = lerp(0.82, 0.3, clamp(steep * 1.7, 0, 1));
  const glints = 1 - 0.62 * steepness(view);
  const windows = Array.from({length: 7}, (_, i) => -2600 + i * 4300).map((x) => face(view, side(x - at, x - at + 3300, 1250, 4700, HALL.back))).join('');
  return (
    <g>
      <defs>
        <clipPath id={`${id}-clip`}>
          <path d={sheet} />
        </clipPath>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={far} y2="1920">
          <stop offset="0" stopColor={scenery.water} stopOpacity={grazing} />
          <stop offset="0.5" stopColor={scenery.water} stopOpacity={lerp(grazing, 0.24, 0.8)} />
          <stop offset="1" stopColor={scenery.waterMid} stopOpacity={0.34} />
        </linearGradient>
      </defs>
      <path d={sheet} fill={`url(#${id})`} />
      <g clipPath={`url(#${id}-clip)`}>
        {/* True mirror image of the windows */}
        <path d={windows} fill={scenery.sheen} opacity={0.09 * (1 - steep)} />
        <path d={a} fill={scenery.sheen} opacity={0.2 * glints} />
        <path d={b} fill={scenery.sheen} opacity={0.34 * glints} />
        <path d={c} fill={color.chalk} opacity={0.3 * glints} />
      </g>
    </g>
  );
};

/** The tiled lip round the water, drawn over the surface. */
export const PoolEdge: React.FC<PoolProps> = ({view, at}) => {
  const [x0, x1] = [-at, POOL.length - at];
  const w = 300;
  const near = view.eye.z >= 0 ? SIDE : -SIDE;
  return (
    <g>
      <path d={[x0, x1].map((x) => face(view, across(x, POOL.deck, 14, -SIDE, SIDE))).join('') + face(view, side(x0, x1, POOL.deck, 14, -near))} fill={color.frameLight} />
      <path
        d={[
          face(view, flat(x0 - w, x0, POOL.deck, -SIDE - w, SIDE + w)),
          face(view, flat(x1, x1 + w, POOL.deck, -SIDE - w, SIDE + w)),
          face(view, flat(x0, x1, POOL.deck, -SIDE - w, -SIDE)),
          face(view, flat(x0, x1, POOL.deck, SIDE, SIDE + w)),
        ].join('')}
        fill={color.skinShade}
      />
      <path d={Array.from({length: 11}, (_, i) => -SIDE + i * 1250).map((z) => [x0 - w, x1].map((x) => face(view, flat(x, x + w, POOL.deck - 1, z - 8, z + 8))).join('')).join('')} fill={color.frame} opacity={0.5} />
    </g>
  );
};

