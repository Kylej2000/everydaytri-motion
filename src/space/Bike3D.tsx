import {color, scenery} from '../brand/tokens';
import {BIKE} from '../motion/cycling';
import {DEG, lerp, mod} from '../motion/vec';
import {outline, patch, shadow, tube, type Loft} from './loft';
import type {ReactNode} from 'react';
import {WIDTH} from './riderPose';
import {add3, dot3, pathOf, sub3, v3, type Dot, type Vec3, type View} from './space';

const circle = (view: View, at: Vec3, r: number, z = 0, count = 56, from = 0, to = 360): Dot[] =>
  Array.from({length: count + 1}, (_, i) => {
    const a = lerp(from, to, i / count) * DEG;
    return view.project(v3(at.x + Math.cos(a) * r, at.y + Math.sin(a) * r, at.z + z));
  });

/** A flat ring: outer edge, and inner edge cut out */
const ring = (view: View, at: Vec3, outer: number, inner: number, z = 0) => pathOf(circle(view, at, outer, z)) + pathOf(circle(view, at, inner, z));

/** A round tyre, thick from every angle. */
const tyre = (view: View, at: Vec3, r: number, thick: number) => {
  const outer: Dot[] = [];
  const inner: Dot[] = [];
  const n = 72;
  const pts = circle(view, at, r, 0, n);
  const c = view.project(at);
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % n]!;
    const o = pts[(i + n - 1) % n]!;
    const len = Math.hypot(q.x - o.x, q.y - o.y) || 1;
    let nx = (q.y - o.y) / len;
    let ny = -(q.x - o.x) / len;
    if (nx * (p.x - c.x) + ny * (p.y - c.y) < 0) [nx, ny] = [-nx, -ny];
    outer.push({...p, x: p.x + nx * thick * p.k, y: p.y + ny * thick * p.k});
    inner.push({...p, x: p.x - nx * thick * p.k, y: p.y - ny * thick * p.k});
  });
  return pathOf(outer) + pathOf(inner);
};

const Wheel: React.FC<{readonly view: View; readonly at: Vec3; readonly angle: number; readonly blur: number; readonly rim: number}> = ({view, at, angle, blur, rim}) => {
  const r = BIKE.wheel;
  const near = dot3(sub3(view.eye, at), v3(0, 0, 1)) > 0 ? 1 : -1;
  const k = view.project(at).k;
  const inner = r - 26 - rim;
  const shutter = Math.min(blur * 0.5, 18);
  const samples = blur > 1 ? 4 : 1;
  const spoke = (i: number, turn: number, side: number) => {
    const a = (i * 30 + turn) * DEG;
    const b = a + 0.9 * (i % 2 ? 1 : -1);
    return pathOf([view.project(v3(at.x + Math.cos(b) * 20, at.y + Math.sin(b) * 20, at.z + side * 30)), view.project(v3(at.x + Math.cos(a) * inner, at.y + Math.sin(a) * inner, at.z))], false);
  };
  const spokes = (turn: number) => Array.from({length: 12}, (_, i) => spoke(i, turn, i % 2 ? 1 : -1)).join('');
  const mark = (from: number) => pathOf([...circle(view, at, r - 30, near * 12, 12, from, from + 38 + shutter), ...circle(view, at, r - 30 - rim * 0.28, near * 12, 12, from, from + 38 + shutter).reverse()]);
  return (
    <g>
      <g stroke={color.mist} fill="none" strokeWidth={Math.max(0.8, 2.6 * k)} opacity={samples > 1 ? 1 / samples + 0.06 : 0.7}>
        {Array.from({length: samples}, (_, s) => (
          <path key={s} d={spokes(angle - (shutter * s) / samples)} />
        ))}
      </g>
      <path d={ring(view, at, r - 22, inner, -near * 11)} fillRule="evenodd" fill={color.ink} />
      <path d={ring(view, at, r - 22, inner, near * 11)} fillRule="evenodd" fill={scenery.rim} />
      <g fill="none" stroke={color.carbonLight} strokeWidth={Math.max(0.8, 2.5 * k)}>
        <path d={pathOf(circle(view, at, inner, near * 11))} />
        <path d={pathOf(circle(view, at, r - 27, near * 12))} />
      </g>
      {/* Two coral rim marks make the wheel's speed readable */}
      <path d={mark(angle) + mark(angle + 180)} fill={color.coral} />
      <path d={tyre(view, at, r - 13, 13)} fillRule="evenodd" fill={color.carbon} />
      <path d={pathOf(circle(view, at, r - 5, near * 7, 72))} fill="none" stroke={color.carbonLight} strokeWidth={Math.max(0.8, 2.4 * k)} opacity={0.8} />
      <path d={outline(view, tube(v3(at.x, at.y, at.z - 42), v3(at.x, at.y, at.z + 42), [15, 15]))} fill={color.carbonLight} />
      <path d={pathOf(circle(view, at, 9, near * 47, 16))} fill={color.mist} />
    </g>
  );
};

type TubeProps = {readonly view: View; readonly loft: Loft; readonly base?: string; readonly shade?: string; readonly light?: string};
/** A frame tube with a lit top edge, like the flat drawing. */
const Tube: React.FC<TubeProps> = ({view, loft, base = color.frame, shade = scenery.spokeWell, light}) => (
  <g>
    <path d={outline(view, loft)} fill={base} />
    <path d={shadow(view, loft, -0.15)} fill={shade} />
    {light ? <path d={patch(view, loft, {from: 0.02, to: 0.98, mid: 0, half: 24})} fill={light} /> : null}
  </g>
);

const chain = (pts: readonly Vec3[], size: number, width = size): Loft => pts.slice(1).flatMap((p, i) => tube(pts[i]!, p, [size, size], [width, width], 2));

const Frame: React.FC<{readonly view: View}> = ({view}) => {
  const down = tube(v3(4, 14, 0), v3(414, -482, 0), [37, 41], [30, 33], 6);
  const mark = (from: number, to: number, side: number) => patch(view, down, {from, to, mid: side * 90, half: 17}, 5);
  const bottle = tube(v3(42, -150, 0), v3(4, -326, 0), [35, 35], [35, 35], 4);
  const cap = tube(v3(4, -326, 0), v3(-4, -360, 0), [22, 15], [22, 15], 2);
  const far = dot3(view.eye, v3(0, 0, 1)) > 0 ? -1 : 1;
  const stays = (side: number) => (
    <g key={side}>
      <Tube view={view} loft={tube(v3(-6, 4, side * 36), v3(-396, -75, side * 60), [15, 11], [11, 9])} base={color.carbonLight} shade={color.carbon} />
      <Tube view={view} loft={tube(v3(-94, -410, side * 18), v3(-398, -78, side * 60), [12, 9], [9, 8])} base={color.carbonLight} shade={color.carbon} />
    </g>
  );
  return (
    <g>
      {stays(far)}
      <Tube view={view} loft={tube(v3(-148, -680, 0), v3(-106, -512, 0), [22, 24], [16, 18])} base={color.carbonLight} shade={color.carbon} />
      <Tube view={view} loft={tube(v3(-110, -526, 0), v3(6, 6, 0), [33, 37], [20, 30], 5)} />
      <Tube view={view} loft={down} light={color.frameLight} />
      {/* The brand divider on the down tube */}
      {[1, -1].map((side) => (
        <g key={side}>
          <path d={mark(0.34, 0.47, side)} fill={color.teal} />
          <path d={mark(0.49, 0.62, side)} fill={color.coral} />
          <path d={mark(0.64, 0.77, side)} fill={color.chalk} />
        </g>
      ))}
      <path d={outline(view, tube(v3(0, 0, -40), v3(0, 0, 40), [32, 32]))} fill={color.carbon} />
      <Tube view={view} loft={bottle} base={color.chalk} shade={color.shoeShade} />
      <path d={patch(view, bottle, {from: 0.3, to: 0.62, mid: 0, half: 180})} fill={color.teal} />
      <path d={outline(view, cap)} fill={color.coral} />
      <Tube view={view} loft={tube(v3(-118, -502, 0), v3(408, -541, 0), [22, 24], [19, 23], 4)} light={color.frameLight} />
      <Tube view={view} loft={tube(v3(402, -590, 0), v3(452, -452, 0), [30, 33], [26, 28], 3)} light={color.frameLight} />
      {stays(-far)}
    </g>
  );
};

const Saddle: React.FC<{readonly view: View}> = ({view}) => {
  const rows = [[-270, -709, 7, 30], [-240, -706, 13, 62], [-196, -699, 15, 72], [-140, -692, 15, 56], [-86, -690, 14, 34], [-30, -690, 12, 21], [6, -688, 7, 14]] as const;
  const loft: Loft = rows.map(([x, y, h, w]) => ({c: v3(x, y, 0), front: v3(0, -1, 0), side: v3(0, 0, 1), f: h, b: h, w}));
  return <Tube view={view} loft={loft} base={color.carbonLight} shade={color.carbon} />;
};

const Fork: React.FC<{readonly view: View}> = ({view}) => (
  <g>
    <Tube view={view} loft={tube(v3(438, -494, 0), v3(474, -424, 0), [32, 30], [30, 44], 3)} />
    {[-1, 1].map((side) => (
      <Tube key={side} view={view} loft={[...tube(v3(450, -470, side * 20), v3(486, -400, side * 46), [28, 25], [16, 13], 2), ...tube(v3(486, -400, side * 46), v3(604, -74, side * 54), [25, 10], [13, 9], 4)]} light={color.frameLight} />
    ))}
  </g>
);

const CURVE = [[498, -626], [548, -631], [592, -622], [618, -594], [618, -556], [596, -522], [556, -500], [500, -492]] as const;

const Bar: React.FC<{readonly view: View}> = ({view}) => {
  const near = dot3(view.eye, v3(0, 0, 1)) > 0 ? 1 : -1;
  const side = (s: number) => {
    const drop = CURVE.map(([x, y], i) => v3(x, y, s * (WIDTH.hand - 6 + i * 2)));
    const hood = [
      ...tube(v3(556, -634, s * WIDTH.hand), v3(620, -652, s * WIDTH.hand), [17, 20], [15, 16], 2),
      ...tube(v3(632, -668, s * WIDTH.hand), v3(652, -692, s * (WIDTH.hand - 3)), [19, 10], [14, 9], 2),
    ];
    const lever = [v3(640, -652, s * (WIDTH.hand + 4)), v3(662, -610, s * (WIDTH.hand + 9)), v3(656, -560, s * (WIDTH.hand + 15)), v3(634, -520, s * (WIDTH.hand + 18))];
    return (
      <g key={s}>
        <path d={chain(lever, 7, 6).length ? outline(view, chain(lever, 7, 6)) : ''} fill={color.frameLight} />
        <Tube view={view} loft={chain([v3(498, -626, s * 120), ...drop], 12.5)} base={color.carbonLight} shade={color.carbon} />
        <Tube view={view} loft={hood} base={color.carbon} shade={color.ink} />
      </g>
    );
  };
  return (
    <g>
      {side(-near)}
      <Tube view={view} loft={tube(v3(408, -612, 0), v3(498, -627, 0), [18, 15], [18, 17], 2)} base={color.carbonLight} shade={color.carbon} />
      <Tube view={view} loft={tube(v3(498, -626, -130), v3(498, -626, 130), [13, 13], [13, 13], 2)} base={color.carbonLight} shade={color.carbon} />
      {side(near)}
    </g>
  );
};

const RING = {r: 104, teeth: 50, z: 50} as const;
const COG = 40;

const gear = (view: View, at: Vec3, r: number, teeth: number, turn: number, z: number) =>
  pathOf(
    Array.from({length: teeth * 4}, (_, i) => {
      const a = ((i / (teeth * 4)) * 360 + turn) * DEG;
      const q = i % 4 === 1 || i % 4 === 2 ? r + 3.4 : r - 3.4;
      return view.project(v3(at.x + Math.cos(a) * q, at.y + Math.sin(a) * q, at.z + z));
    }),
  );

/** Chainring, chain, cassette and derailleur. The chain moves exactly as fast as the ring's teeth. */
const Drivetrain: React.FC<{readonly view: View; readonly crank: number}> = ({view, crank}) => {
  const o = v3(0, 0, 0);
  const hub = v3(BIKE.rearHub.x, BIKE.rearHub.y, 0);
  const k = view.project(v3(0, 0, RING.z)).k;
  const jockey = v3(hub.x + 10, hub.y + 84, 0);
  const upper = v3(hub.x + 20, hub.y + 46, 0);
  const moved = crank * DEG * RING.r;
  const pitch = 13.07;
  // The path of the chain: over the cog, along the top, round the ring, back through both jockey wheels
  const arc = (c: Vec3, r: number, from: number, to: number, n: number) => Array.from({length: n + 1}, (_, i) => v3(c.x + Math.cos(lerp(from, to, i / n) * DEG) * r, c.y + Math.sin(lerp(from, to, i / n) * DEG) * r, RING.z));
  const line = [...arc(hub, COG, 130, 262, 8), ...arc(o, RING.r, -98, 92, 16), ...arc(jockey, 15, 80, 200, 4), ...arc(upper, 15, 40, -60, 4)];
  const loop = [...line, line[0]!];
  const links: string[] = [];
  let travelled = 0;
  loop.slice(1).forEach((q, i) => {
    const p = loop[i]!;
    const len = Math.hypot(q.x - p.x, q.y - p.y);
    let s = mod(moved - travelled, pitch);
    while (s < len) {
      const a = s / len;
      const b = Math.min(1, (s + pitch * 0.58) / len);
      links.push(pathOf([view.project(v3(lerp(p.x, q.x, a), lerp(p.y, q.y, a), RING.z)), view.project(v3(lerp(p.x, q.x, b), lerp(p.y, q.y, b), RING.z))], false));
      s += pitch;
    }
    travelled += len;
  });
  const arms = [0, 90, 180, 270].map((a) => {
    const t = (a + 45 + crank) * DEG;
    const at = (r: number, w: number) => view.project(v3(Math.cos(t) * r - Math.sin(t) * w, Math.sin(t) * r + Math.cos(t) * w, RING.z + 6));
    return pathOf([at(0, 16), at(92, 8), at(92, -8), at(0, -16)]);
  });
  const edge = dot3(sub3(view.eye, o), v3(0, 0, 1)) > 0;
  return (
    <g>
      {[46, 40, 34, 28].map((r, i) => (
        <path key={r} d={gear(view, hub, r, 24, crank * (RING.r / COG), 30 + i * 6)} fill={i % 2 ? color.slate : color.carbonLight} />
      ))}
      <path d={pathOf(circle(view, hub, 15, 56, 18))} fill={color.carbon} />
      <path d={pathOf([view.project(v3(upper.x, upper.y, 58)), view.project(v3(jockey.x, jockey.y, 58))], false)} stroke={color.carbonLight} strokeWidth={15 * k} strokeLinecap="round" />
      <path d={pathOf([view.project(v3(hub.x + 4, hub.y + 8, 62)), view.project(v3(upper.x, upper.y, 62))], false)} stroke={color.carbon} strokeWidth={15 * k} strokeLinecap="round" />
      <path d={gear(view, upper, 13, 11, -crank * 7, 54)} fill={color.slate} />
      <path d={gear(view, jockey, 13, 11, -crank * 7, 54)} fill={color.slate} />
      <path d={gear(view, o, RING.r, RING.teeth, crank, RING.z) + pathOf(circle(view, o, RING.r - 15, RING.z))} fillRule="evenodd" fill={color.mist} />
      <path d={gear(view, o, RING.r - 22, 36, crank, RING.z - 8) + pathOf(circle(view, o, RING.r - 34, RING.z - 8))} fillRule="evenodd" fill={color.slate} />
      {edge ? <path d={arms.join('')} fill={color.slate} /> : null}
      <path d={links.join('')} fill="none" stroke={color.carbon} strokeWidth={9.5 * k} strokeLinecap="round" />
      <path d={links.join('')} fill="none" stroke={color.frameLight} strokeWidth={5.5 * k} strokeLinecap="round" />
    </g>
  );
};

const Crank: React.FC<{readonly view: View; readonly angle: number; readonly side: 1 | -1}> = ({view, angle, side}) => {
  const a = (angle + (side === 1 ? 0 : 180) - 90) * DEG;
  const end = v3(Math.cos(a) * BIKE.crank, Math.sin(a) * BIKE.crank, side * (WIDTH.crank + 2));
  const arm = tube(v3(0, 0, side * (WIDTH.crank - 8)), end, [18, 13], [8, 7], 4);
  const pedal: Loft = [WIDTH.crank + 12, WIDTH.pedal - 30, WIDTH.pedal + 26, WIDTH.pedal + 34].map((z, i) => ({c: v3(end.x, end.y + 4, side * z), front: v3(1, 0, 0), side: v3(0, 1, 0), f: [10, 36, 36, 28][i]!, b: [10, 36, 36, 28][i]!, w: [6, 8, 8, 6][i]!}));
  const seen = dot3(view.toEye(end), v3(0, 0, side)) > 0;
  const k = view.project(end).k;
  return (
    <g>
      <path d={outline(view, pedal)} fill={seen ? color.slate : scenery.gear} />
      <path d={outline(view, arm)} fill={seen ? color.mist : scenery.gear} />
      {seen ? <path d={patch(view, arm, {from: 0.12, to: 0.88, mid: 90 * side, half: 16})} fill={color.slate} opacity={0.5} /> : null}
      <path d={outline(view, tube(v3(0, 0, side * (WIDTH.crank - 20)), v3(0, 0, side * (WIDTH.crank + 2)), [25, 23]))} fill={color.carbonLight} />
      <path d={pathOf(circle(view, v3(0, 0, 0), 9, side * (WIDTH.crank + 3), 14))} fill={color.carbon} opacity={seen ? 1 : 0} />
      <circle cx={view.project(add3(end, v3(0, 0, side * 7))).x} cy={view.project(add3(end, v3(0, 0, side * 7))).y} r={8 * k} fill={color.carbonLight} opacity={seen ? 1 : 0} />
    </g>
  );
};

export type BikeMotion = {readonly crank: number; readonly wheel: number; readonly blur: number; /** Still on a turbo trainer */ readonly frontWheel?: number};

export type BikePiece = 'rear' | 'front' | 'frame' | 'saddle' | 'fork' | 'bar' | 'drivetrain' | 'crankR' | 'crankL';

export const bikePieces = (view: View, {crank, wheel, blur, frontWheel}: BikeMotion): Record<BikePiece, ReactNode> => {
  const rear = v3(BIKE.rearHub.x, BIKE.rearHub.y, 0);
  const front = v3(BIKE.frontHub.x, BIKE.frontHub.y, 0);
  const still = frontWheel !== undefined;
  return {
    rear: <Wheel view={view} at={rear} angle={wheel} blur={blur} rim={74} />,
    front: <Wheel view={view} at={front} angle={still ? frontWheel : wheel + 25} blur={still ? 0 : blur} rim={58} />,
    frame: <Frame view={view} />,
    saddle: <Saddle view={view} />,
    fork: <Fork view={view} />,
    bar: <Bar view={view} />,
    drivetrain: <Drivetrain view={view} crank={crank} />,
    crankR: <Crank view={view} angle={crank} side={1} />,
    crankL: <Crank view={view} angle={crank} side={-1} />,
  };
};
