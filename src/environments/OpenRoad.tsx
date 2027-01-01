import {useId} from 'react';
import {color, scenery, video} from '../brand/tokens';
import {BIKE} from '../motion/cycling';
import {DEG} from '../motion/vec';
import {add3, face, mul3, pathOf, v3, type Dot, type Vec3, type View} from '../space/space';
import {crags, downs, hash} from './noise';

const GROUND = BIKE.ground;
const M = 1000;
/** UK road: the rider keeps left, so the road opens out on their right */
export const ROAD = {left: -900, centre: 2250, right: 5400} as const;

const columns = (step = 15) => Array.from({length: Math.ceil(video.width / step) + 3}, (_, i) => (i - 1) * step);
/** Everything below a skyline, down to `base` */
export const toBase = (pts: readonly {x: number; y: number}[], base: number) => `${pathOf(pts, false)}L${video.width + 30} ${base}L-30 ${base}Z`;

/** Mountains: so far away that only turning the camera moves them. */
const range = (view: View, {seed, rise, grain}: {seed: number; rise: number; grain: number}) =>
  columns(12).map((x) => {
    const d = view.ray(x);
    const bearing = Math.atan2(d.x, -d.z);
    const h = rise * (0.25 + 0.75 * crags(bearing * grain + 40, seed));
    return view.project(add3(view.eye, v3(d.x * 1e8, -Math.tan(h * DEG) * 1e8, d.z * 1e8)));
  });

/** Land beside the road at a real distance, so nearer layers slide past faster. */
export const bank = (view: View, metres: number, away: number, height: (x: number) => number): Dot[] =>
  columns().map((sx) => {
    const d = view.ray(sx);
    const side = d.z < 0 ? -away * M : away * M;
    const t = Math.abs(d.z) < 1e-4 ? Infinity : (side - view.eye.z) / d.z;
    if (!Number.isFinite(t) || t <= 0) return {...view.project(add3(view.eye, mul3(d, 1e8))), y: view.horizon};
    const x = view.eye.x + d.x * t;
    return view.project(v3(x, GROUND - height(x / M + metres) * M, side));
  });

const Trees: React.FC<{readonly view: View; readonly metres: number; readonly clear: number}> = ({view, metres, clear}) => {
  const gap = 31;
  const first = Math.floor((metres - 260) / gap);
  const list = Array.from({length: 24}, (_, n) => first + n).flatMap((i) => {
    const right = hash(i, 3) > 0.55;
    const z = (right ? 1 : -1) * (clear + 60 * hash(i, 5)) * M;
    const foot = v3((i * gap + 18 * hash(i, 7) - metres) * M, GROUND, z);
    const d = (foot.x - view.eye.x) * view.forward.x + (foot.z - view.eye.z) * view.forward.z;
    return d > 9 * M ? [{i, foot, d}] : [];
  });
  return (
    <g>
      {list
        .sort((a, b) => b.d - a.d)
        .map(({i, foot, d}) => {
          const p = view.project(foot);
          if (p.x < -200 || p.x > video.width + 200) return null;
          const tall = hash(i, 9) > 0.45;
          const h = (tall ? 9.5 + 4 * hash(i, 11) : 6 + 2 * hash(i, 11)) * M * p.k;
          const w = h * (tall ? 0.15 : 0.42);
          return (
            <g key={i} transform={`translate(${p.x} ${p.y})`} opacity={Math.min(0.95, 0.5 + 24000 / d)}>
              <path d={`M0 ${-h}C${w * 0.9} ${-h * 0.82} ${w * 1.1} ${-h * 0.3} ${w * 0.35} 0H${-w * 0.35}C${-w * 1.1} ${-h * 0.3} ${-w * 0.9} ${-h * 0.82} 0 ${-h}Z`} fill={scenery.tree} />
              <path d={`M0 ${-h}C${w * 0.9} ${-h * 0.82} ${w * 1.1} ${-h * 0.3} ${w * 0.35} 0Q${w * 0.2} ${-h * 0.5} 0 ${-h}Z`} fill={color.tealDeep} opacity={0.5} />
            </g>
          );
        })}
    </g>
  );
};

const flat = (x0: number, x1: number, z0: number, z1: number): Vec3[] => [v3(x0, GROUND, z0), v3(x1, GROUND, z0), v3(x1, GROUND, z1), v3(x0, GROUND, z1)];

const strip = (view: View, x0: number, x1: number, z0: number, z1: number) => face(view, flat(x0, x1, z0, z1), 700);

const RoadSurface: React.FC<{readonly view: View; readonly metres: number; readonly id: string}> = ({view, metres, id}) => {
  const far = 900 * M;
  const shift = metres * M;
  const repeat = (gap: number, from: number, to: number) => {
    const first = Math.ceil((shift + from) / gap);
    return Array.from({length: Math.floor((to - from) / gap)}, (_, n) => ({i: first + n, x: (first + n) * gap - shift}));
  };
  return (
    <g>
      <path d={strip(view, -far, far, ROAD.left, ROAD.right)} fill={`url(#${id}-road)`} />
      <g fill={color.carbon} opacity={0.3}>
        {/* Worn tyre lines */}
        <path d={strip(view, -far, far, -330, 260) + strip(view, -far, far, 1120, 1500)} />
      </g>
      {/* Grain in the tarmac makes speed visible */}
      <path
        d={repeat(620, -9000, 16000)
          .flatMap(({i, x}) => [0, 1, 2].map((n) => ({i: i * 3 + n, x: x + 620 * hash(i * 3 + n, 1)})))
          .map(({i, x}) => {
            const z = ROAD.left + 200 + hash(i, 2) * (ROAD.right - ROAD.left - 400);
            return face(view, flat(x, x + 180 + 420 * hash(i, 4), z, z + 11));
          })
          .join('')}
        fill={color.mist}
        opacity={0.13}
      />
      <path d={strip(view, -far, far, ROAD.left + 130, ROAD.left + 205) + strip(view, -far, far, ROAD.right - 205, ROAD.right - 130)} fill={color.mist} opacity={0.5} />
      <path
        d={repeat(6000, -60 * M, 180 * M)
          .map(({x}) => face(view, flat(x, x + 2400, ROAD.centre - 50, ROAD.centre + 50)))
          .join('')}
        fill={color.chalk}
        opacity={0.72}
      />
      {/* Grass at the edge */}
      <path
        d={repeat(58, -5200, 13000)
          .map(({i, x}) => {
            const h = 45 + 120 * hash(i, 6) * downs(x / 900 + i * 0.01, 1);
            const z = ROAD.left - 20 - 300 * hash(i, 8);
            return face(view, [v3(x - 13, GROUND, z), v3(x - 40 + 70 * hash(i, 9), GROUND - h, z), v3(x + 15, GROUND, z)]);
          })
          .join('')}
        fill={scenery.grass}
        opacity={0.9}
      />
      {/* Marker posts, as on a British road */}
      {repeat(15 * M, -45 * M, 150 * M).flatMap(({i, x}) =>
        [ROAD.left - 620, ROAD.right + 620]
          // Nothing may pass between the camera and the rider
          .filter((z) => view.project(v3(x, GROUND, z)).depth > view.camera.distance * 1.05)
          .map((z) => (
          <g key={`${i}${z}`}>
            <path d={face(view, [v3(x, GROUND, z), v3(x, GROUND - 900, z), v3(x + 110, GROUND - 940, z), v3(x + 110, GROUND, z)])} fill={color.slate} opacity={0.8} />
            <path d={face(view, [v3(x, GROUND - 660, z + 1), v3(x, GROUND - 800, z + 1), v3(x + 110, GROUND - 800, z + 1), v3(x + 110, GROUND - 660, z + 1)])} fill={color.coral} />
          </g>
        )),
      )}
    </g>
  );
};

export type Mood = {
  /** Compass direction of the low sun in degrees: 0 is straight across the road from a side-on camera */
  readonly sun: number;
  /** 0-1: how much coral light is in the sky and on the road */
  readonly warmth: number;
};

/** Sky, low sun and mountains only, for a window or a wide shot. */
export const Horizon: React.FC<{readonly view: View; readonly mood: Mood; readonly id: string}> = ({view, mood, id}) => {
  const h = view.horizon;
  const sunDir = v3(Math.sin(mood.sun * DEG), -Math.tan(2.1 * DEG), -Math.cos(mood.sun * DEG));
  const inFront = sunDir.x * view.forward.x + sunDir.z * view.forward.z > 0.2;
  const sun = view.project(add3(view.eye, mul3(sunDir, 1e8)));
  const disc = Math.tan(1.5 * DEG) * view.camera.focal;
  return (
    <g>
      <defs>
        <radialGradient id={`${id}-sun`} gradientUnits="userSpaceOnUse" cx={sun.x} cy={h} r={820} gradientTransform={`translate(0 ${h * 0.52}) scale(1 0.48)`}>
          <stop offset="0" stopColor={color.coral} stopOpacity={0.62 * mood.warmth} />
          <stop offset="0.35" stopColor={color.coral} stopOpacity={0.26 * mood.warmth} />
          <stop offset="1" stopColor={color.coral} stopOpacity={0} />
        </radialGradient>
        {[0, 1].map((i) => (
          <linearGradient key={i} id={`${id}-m${i}`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={h - 250} y2={h}>
            <stop offset="0" stopColor={[scenery.peak, scenery.ridge][i]} />
            <stop offset="1" stopColor={[scenery.peakFoot, scenery.ridgeFoot][i]} />
          </linearGradient>
        ))}
      </defs>
      {inFront ? (
        <>
          <rect x={0} y={h - 560} width={video.width} height={700} fill={`url(#${id}-sun)`} />
          <circle cx={sun.x} cy={sun.y} r={disc} fill={color.coralLight} opacity={0.75 * mood.warmth} />
        </>
      ) : null}
      <path d={toBase(range(view, {seed: 2, rise: 8.2, grain: 7}), h + 4)} fill={`url(#${id}-m0)`} />
      <path d={toBase(range(view, {seed: 11, rise: 4.4, grain: 9}), h + 4)} fill={`url(#${id}-m1)`} />
    </g>
  );
};

/** Warm light low in the frame: the brand background's coral glow, falling on the ground. */
export const GroundLight: React.FC<{readonly id: string; readonly strength: number}> = ({id, strength}) => (
  <g>
    <defs>
      <radialGradient id={`${id}-glow`} gradientUnits="userSpaceOnUse" cx={540} cy={1990} r={920} gradientTransform="translate(0 995) scale(1 0.5)">
        <stop offset="0" stopColor={scenery.glow} stopOpacity={0.82 * strength} />
        <stop offset="0.45" stopColor={scenery.glowMid} stopOpacity={0.42 * strength} />
        <stop offset="1" stopColor={scenery.glowEdge} stopOpacity={0} />
      </radialGradient>
    </defs>
    <rect y={1380} width={video.width} height={540} fill={`url(#${id}-glow)`} />
  </g>
);

/** Rolling land between the mountains and whatever stands in front. */
export const Hills: React.FC<{readonly view: View; readonly metres: number; readonly id: string}> = ({view, metres, id}) => {
  const h = view.horizon;
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-land`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={h} y2={h + 620}>
          <stop offset="0" stopColor={scenery.plain} />
          <stop offset="0.3" stopColor={scenery.field} />
          <stop offset="1" stopColor={color.ink} />
        </linearGradient>
      </defs>
      <rect x={0} y={h} width={video.width} height={Math.max(0, video.height - h)} fill={`url(#${id}-land)`} />
      <path d={toBase(bank(view, metres, 420, (x) => 34 * downs(x / 95, 1.2)), h + 3)} fill={scenery.hillFar} />
      <path d={toBase(bank(view, metres, 190, (x) => 13 * downs(x / 48, 4.1)), h + 8)} fill={scenery.hill} />
    </g>
  );
};

/** An open country road at first light, for a camera in real space. `metres` is how far the rider has gone. */
export const OpenRoad: React.FC<{readonly view: View; readonly metres: number; readonly mood?: Mood; /** Metres beside the road with no trees */ readonly clear?: number}> = ({view, metres, mood = {sun: 16, warmth: 1}, clear = 26}) => {
  const id = useId();
  const h = view.horizon;
  return (
    <svg width={video.width} height={video.height} style={{position: 'absolute'}}>
      <defs>
        <linearGradient id={`${id}-road`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={h} y2={1920}>
          <stop offset="0" stopColor={scenery.roadFar} />
          <stop offset="0.4" stopColor={scenery.road} />
          <stop offset="1" stopColor={scenery.roadNear} />
        </linearGradient>
      </defs>
      <Horizon view={view} mood={mood} id={id} />
      <Hills view={view} metres={metres} id={id} />
      <Trees view={view} metres={metres} clear={clear} />
      <path d={toBase(bank(view, metres, 92, (x) => 2.1 + 1.3 * downs(x / 9, 5)), h + 30)} fill={scenery.bankFar} />
      <path d={toBase(bank(view, metres, 41, (x) => 1.5 + 0.8 * downs(x / 4.2, 3)), h + 60)} fill={scenery.bank} />
      <path d={toBase(bank(view, metres, 15, (x) => 0.95 + 0.35 * downs(x / 1.7, 2)), h + 40)} fill={scenery.bankNear} />
      <RoadSurface view={view} metres={metres} id={id} />
      <GroundLight id={id} strength={mood.warmth} />
    </svg>
  );
};
