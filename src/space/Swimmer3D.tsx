import {Fragment, useId, type ReactNode} from 'react';
import {fontFamily} from '../brand/fonts';
import {color} from '../brand/tokens';
import {curve} from '../motion/curves';
import {ARM, LEG, type LimbShape} from '../motion/skin';
import {clamp, lerp} from '../motion/vec';
import {Belly, SKULL, Solid, TORSO, inks} from './Rider3D';
import {ball, facing, normal, outline, patch, shadow, smoothRows, tube, type Loft, type Patch, type Section} from './loft';
import {add3, cross3, dot3, lerp3, mul3, pathOf, sub3, unit3, v3, type Vec3, type View} from './space';
import {pullEffort, type SwimArm, type SwimLeg, type SwimmerPose} from './swimmerPose';
import {cutAtWater, reachOf, type Side} from './waterline';

const near = inks(0);
const away = (p: Vec3, by: Vec3, n: number) => add3(p, mul3(by, n));
const square = (v: Vec3, to: Vec3) => unit3(sub3(v, mul3(to, dot3(v, to))));

/** One bone of a limb, in any direction, thickened with the same widths as every other EverydayTri athlete. */
const bone = (a: Vec3, b: Vec3, front: Vec3, shape: LimbShape, from: number, scale: number, overrun = 0): Loft => {
  const dir = unit3(sub3(b, a));
  const f0 = square(front, dir);
  const side = cross3(f0, dir);
  return Array.from({length: 13}, (_, i): Section => {
    const t = lerp(0, 1 + overrun, i / 12);
    const s = from + Math.min(1, t);
    const f = curve(shape.front, s) * scale;
    const k = curve(shape.back, s) * scale;
    return {c: lerp3(a, b, t), front: f0, side, f, b: k, w: ((f + k) / 2) * 1.02};
  });
};

/** A form that runs from one point along a direction: [along, front, back, half-width] */
const form = (at: Vec3, dir: Vec3, front: Vec3, side: Vec3, rows: readonly (readonly [number, number, number, number])[]): Loft =>
  smoothRows(rows, 3).map(([x = 0, f = 0, b = 0, w = 0]) => ({c: away(at, dir, x), front, side, f, b, w}));

const HAND: readonly (readonly [number, number, number, number])[] = [[-14, 19, 18, 20], [14, 17, 16, 27], [48, 14, 16, 41], [84, 13, 14, 43], [118, 10, 10, 39], [150, 8, 8, 33], [174, 6, 6, 23], [186, 3, 3, 11]];
const FOOT: readonly (readonly [number, number, number, number])[] = [[-26, 24, 46, 20], [0, 38, 50, 32], [36, 34, 42, 35], [80, 22, 34, 40], [126, 14, 28, 45], [164, 10, 22, 43], [190, 7, 15, 33], [204, 3, 7, 16]];
/** [height from the ear, face side, back, half-width]. The rim runs from the brow, over the ears, to the nape. */
const CAP: readonly (readonly [number, number, number, number])[] = [[-119, 26, 28, 22], [-112, 46, 50, 40], [-92, 72, 76, 63], [-56, 95, 98, 79], [-38, 96, 102, 82], [-24, 70, 104, 82], [-8, 24, 103, 80], [8, -24, 99, 75]];

type Piece = {
  readonly key: string;
  /** Where it stands, for painting far things first */
  readonly at: Vec3;
  readonly lofts: readonly Loft[];
  /** Height of the water beside it */
  readonly level?: number;
  readonly draw: ReactNode;
};

const torsoLoft = (pose: SwimmerPose): Loft =>
  smoothRows(TORSO).map(([u = 0, back = 0, f = 0, w = 0]) => {
    const {belly, right} = pose.frame(u / 500);
    return {c: away(pose.hips, pose.axis, u), front: belly, side: right, f, b: back, w};
  });

/** Distance along the spine as a share of the torso table, which is how patches are placed */
const along = (u: number) => {
  const i = TORSO.findIndex((t) => t[0] > u);
  const [a, b] = [TORSO[i - 1]![0], TORSO[i]![0]];
  return (i - 1 + (u - a) / (b - a)) / (TORSO.length - 1);
};

const torsoPiece = (view: View, pose: SwimmerPose, load: number, efforts: readonly [number, number]): Piece => {
  const loft = torsoLoft(pose);
  const stripe = (from: number, to: number, side: number) => patch(view, loft, {from: along(from), to: along(to), mid: side * 98, half: 7}, 6);
  return {
    key: 'torso',
    at: lerp3(pose.hips, pose.chest, 0.6),
    lofts: [loft],
    draw: (
      <g>
        <path d={outline(view, loft)} fill={color.suit} />
        <path d={shadow(view, loft, 0)} fill={color.suitShade} />
        <path d={patch(view, loft, {from: 0.34, to: 0.9, mid: 180, half: 7, belly: true})} fill={color.mist} opacity={0.16} />
        {/* The big pulling muscles of the back */}
        {[1, -1].map((side, i) => (
          <g key={side} opacity={0.25 + 0.75 * load}>
            <Belly view={view} loft={loft} at={{from: along(150), to: along(440), mid: 133, half: 24, belly: true}} side={side} effort={efforts[i]!} load={load} fibres={5} />
          </g>
        ))}
        {[1, -1].map((side) => (
          <g key={side}>
            <path d={stripe(128, 212, side)} fill={color.teal} />
            <path d={stripe(222, 306, side)} fill={color.coral} />
            <path d={stripe(316, 398, side)} fill={color.chalk} />
          </g>
        ))}
      </g>
    ),
  };
};

const armPieces = (view: View, pose: SwimmerPose, arm: SwimArm, phase: number | null, load: number): Piece[] => {
  const name = arm.side === 1 ? 'R' : 'L';
  const c = near;
  const inner = mul3(arm.bow, -1);
  const upper = bone(arm.shoulder, arm.elbow, inner, ARM, 0, 1.02);
  const fore = bone(arm.elbow, arm.wrist, inner, ARM, 1, 1.02, 0.03);
  const e = phase === null ? {lat: 0, triceps: 0, forearm: 0, deltoid: 0} : pullEffort(phase);
  const edge = cross3(arm.palm, arm.fingers);
  const hand = form(arm.wrist, arm.fingers, arm.palm, edge, HAND);
  // Thumb side is towards the middle of the body when the palm faces down
  const inward = mul3(edge, dot3(edge, v3(0, 0, -arm.side)) >= 0 ? 1 : -1);
  const thumb = tube(away(away(arm.wrist, arm.fingers, 26), inward, 24), away(away(arm.wrist, arm.fingers, 82), inward, 56), [13, 9]);
  const palmSeen = dot3(arm.palm, view.toEye(arm.wrist)) > 0;
  const skin = palmSeen ? 1 : -1;
  const gaps = [-17, 1, 18].map((z) => pathOf([away(away(arm.wrist, arm.fingers, 102), edge, z), away(away(arm.wrist, arm.fingers, 168), edge, z * 0.72)].map((p) => view.project(away(p, arm.palm, skin * 8))), false));
  const k = view.project(arm.wrist).k;
  return [
    {
      key: `upper${name}`,
      at: lerp3(arm.shoulder, arm.elbow, 0.5),
      lofts: [upper, tube(away(arm.shoulder, pose.axis, -40), away(arm.shoulder, pose.axis, 40), [54, 54], [54, 54], 6)],
      draw: (
        <g>
          <path d={ball(view, arm.shoulder, 55)} fill={c.skin} />
          <Solid view={view} loft={upper} base={c.skin} shade={c.skinShade} />
          <Belly view={view} loft={upper} at={{from: 0.02, to: 0.44, mid: 150, half: 46, belly: true}} side={1} effort={e.deltoid * 0.8} load={load} fibres={3} />
          <Belly view={view} loft={upper} at={{from: 0.3, to: 0.96, mid: 180, half: 42, belly: true}} side={1} effort={e.triceps} load={load} fibres={3} />
          <path d={ball(view, arm.elbow, 32)} fill={c.skin} />
        </g>
      ),
    },
    {
      key: `fore${name}`,
      at: lerp3(arm.elbow, arm.wrist, 0.6),
      lofts: [fore, hand, thumb],
      draw: (
        <g>
          <path d={outline(view, thumb)} fill={palmSeen ? c.skin : c.skinShade} />
          <Solid view={view} loft={hand} base={c.skin} shade={c.skinShade} cut={-0.15} />
          <path d={gaps.join('')} fill="none" stroke={color.skinFar} strokeWidth={3 * k} strokeLinecap="round" />
          <Solid view={view} loft={fore} base={c.skin} shade={c.skinShade} />
          <Belly view={view} loft={fore} at={{from: 0.04, to: 0.68, mid: 0, half: 44, belly: true}} side={1} effort={e.forearm} load={load} fibres={3} />
        </g>
      ),
    },
  ];
};

const legPieces = (view: View, leg: SwimLeg, load: number): Piece[] => {
  const name = leg.side === 1 ? 'R' : 'L';
  const c = near;
  const thigh = bone(leg.hip, leg.knee, leg.front, LEG, 0, 1);
  const shank = bone(leg.knee, leg.ankle, leg.front, LEG, 1, 0.96);
  const shorts = bone(leg.hip, leg.knee, leg.front, LEG, 0, 1.035).slice(0, 8);
  const side = cross3(square(leg.front, leg.toes), leg.toes);
  const foot = form(leg.ankle, leg.toes, square(leg.front, leg.toes), side, FOOT);
  const calf: Patch = {from: 0.07, to: 0.64, mid: 150, half: 44, belly: true};
  return [
    {
      key: `lower${name}`,
      at: lerp3(leg.knee, leg.ankle, 0.7),
      lofts: [shank, foot],
      draw: (
        <g>
          <Solid view={view} loft={foot} base={c.skin} shade={c.skinShade} />
          <Solid view={view} loft={shank} base={c.skin} shade={c.skinShade} />
          <Belly view={view} loft={shank} at={calf} side={leg.side} effort={0.25} load={load} fibres={3} />
        </g>
      ),
    },
    {
      key: `thigh${name}`,
      at: lerp3(leg.hip, leg.knee, 0.6),
      lofts: [thigh],
      draw: (
        <g>
          <Solid view={view} loft={thigh} base={c.skin} shade={c.skinShade} />
          <path d={outline(view, shorts) + ball(view, leg.hip, 80)} fill={c.suit} />
          <path d={shadow(view, shorts)} fill={c.suitShade} />
          <path d={patch(view, shorts, {from: 0.93, to: 1, mid: 0, half: 180})} fill={c.accent} />
          <path d={ball(view, leg.knee, 46)} fill={c.skin} />
        </g>
      ),
    },
  ];
};

/** Width of each letter of the wordmark in Sora ExtraBold, in thousandths of its size */
const WORD = 'EveryDayTri';
const ADVANCE = [592,609,628,424,577,778,600,577,626,424,342];

/** The wordmark printed on the side of the cap, letter by letter, so it follows the curve of the head. */
const CapWord: React.FC<{readonly view: View; readonly loft: Loft; readonly side: 1 | -1}> = ({view, loft, side}) => {
  const size = 27;
  const total = ADVANCE.reduce((a, b) => a + b, 0);
  const section = loft[Math.round((loft.length - 1) * 0.5)]!;
  const upper = loft[Math.round((loft.length - 1) * 0.42)]!;
  const girth = (Math.PI / 180) * 90;
  let run = -total / 2;
  return (
    <g fill={color.chalk} style={{fontFamily, fontWeight: 800}} fontSize={size}>
      {[...WORD].map((ch, i) => {
        const mid = ((run + ADVANCE[i]! / 2) / 1000) * size;
        run += ADVANCE[i]!;
        // Reads from nape to brow on the right of the head and brow to nape on the left, as a printed cap does
        const deg = side * 97 - mid / girth;
        const at = facing(section, deg);
        if (dot3(normal(section, deg), view.toEye(at)) < 0.08) return null;
        const step = 2;
        const ahead = facing(section, deg - step);
        const o = view.project(at);
        const a = view.project(ahead);
        const span = Math.hypot(ahead.x - at.x, ahead.y - at.y, ahead.z - at.z);
        const over = facing(upper, deg);
        const u = view.project(over);
        const rise = Math.hypot(over.x - at.x, over.y - at.y, over.z - at.z);
        const m = [(a.x - o.x) / span, (a.y - o.y) / span, (o.x - u.x) / rise, (o.y - u.y) / rise, o.x, o.y].map((v) => v.toFixed(4)).join(' ');
        return (
          <text key={i} transform={`matrix(${m})`} textAnchor="middle" y={size * 0.1}>
            {ch}
          </text>
        );
      })}
    </g>
  );
};

const headPiece = (view: View, pose: SwimmerPose, level: number): Piece => {
  const {ear, face: fwd, crown, right} = pose.head;
  const rows = (table: readonly (readonly [number, number, number, number])[], grow = 1): Loft =>
    // Finely sliced: the breathing close-up shows every edge of the cap
    smoothRows(table, 10).map(([y = 0, f = 0, b = 0, w = 0]) => ({c: away(away(ear, crown, -y), fwd, ((f - b) / 2) * grow), front: fwd, side: right, f: ((f + b) / 2) * grow, b: ((f + b) / 2) * grow, w: w * grow}));
  const skull = rows(SKULL);
  const cap = rows(CAP);
  const strap = rows(SKULL, 1.085);
  const base = away(pose.chest, pose.axis, 34);
  const top = away(away(ear, crown, -44), fwd, -24);
  // Rounded at the foot, where the suit is cut low
  const neck = tube(away(base, unit3(sub3(base, top)), 78), top, [1, 1], [1, 1], 36).map((s, i): Section => {
    const t = i / 36;
    const size = curve([[0, 8], [0.08, 34], [0.2, 60], [0.4, 69], [0.65, 59], [1, 54]], t);
    return {...s, f: size, b: size, w: size * lerp(1.1, 1, t)};
  });
  const shaded = (at: Patch, fill: string, opacity = 1) => <path d={patch(view, skull, at)} fill={fill} opacity={opacity} />;
  return {
    key: 'head',
    at: ear,
    lofts: [cap, skull, neck],
    level,
    draw: (
      <g>
        <Solid view={view} loft={neck} base={near.skin} shade={near.skinShade} cut={0.1} />
        <Solid view={view} loft={skull} base={near.skin} shade={near.skinShade} cut={-0.12} />
        {/* Lips, parted a little */}
        {shaded({from: 0.655, to: 0.685, mid: 0, half: 22}, color.skinFar)}
        <path d={outline(view, cap)} fill={color.coral} />
        <path d={patch(view, cap, {from: 0.74, to: 1, mid: 180, half: 180})} fill={color.coralDeep} opacity={0.5} />
        {/* Light along the crown */}
        <path d={patch(view, cap, {from: 0.12, to: 0.62, mid: 180, half: 9, belly: true})} fill={color.coralLight} opacity={0.5} />
        {([1, -1] as const).map((side) => (
          <CapWord key={side} view={view} loft={cap} side={side} />
        ))}
        {/* Goggles: strap, two cups, tinted lenses */}
        <path d={patch(view, strap, {from: 0.285, to: 0.325, mid: 180, half: 138})} fill={color.ink} />
        {shaded({from: 0.24, to: 0.4, mid: 31, half: 29}, color.ink)}
        {shaded({from: 0.24, to: 0.4, mid: -31, half: 29}, color.ink)}
        {shaded({from: 0.29, to: 0.33, mid: 0, half: 20}, color.ink)}
        {shaded({from: 0.262, to: 0.378, mid: 31, half: 21}, color.teal)}
        {shaded({from: 0.262, to: 0.378, mid: -31, half: 21}, color.teal)}
        {shaded({from: 0.272, to: 0.305, mid: 24, half: 10}, color.tealLight, 0.9)}
        {shaded({from: 0.272, to: 0.305, mid: -38, half: 10}, color.tealLight, 0.9)}
      </g>
    ),
  };
};

/** Every part of the swimmer, furthest first. */
const piecesOf = (view: View, pose: SwimmerPose, phase: number | null, load: number, hollow: number): Piece[] => {
  const lat = (p: number) => (phase === null ? 0 : pullEffort(p).lat);
  const list = [
    torsoPiece(view, pose, load, [lat(phase ?? 0), lat((phase ?? 0) + 0.5)]),
    headPiece(view, pose, hollow),
    ...armPieces(view, pose, pose.arms[0], phase, load),
    ...armPieces(view, pose, pose.arms[1], phase === null ? null : phase + 0.5, load),
    ...pose.legs.flatMap((l) => legPieces(view, l, load)),
  ];
  const depth = (p: Vec3) => dot3(sub3(p, view.eye), view.forward);
  const trunk = depth(list[0]!.at);
  // The suit runs over the top of the legs, so the body is always drawn after the thighs
  const order = (p: Piece) => (p.key.startsWith('thigh') ? Math.max(depth(p.at), trunk + 1) : depth(p.at));
  return list.sort((a, b) => order(b) - order(a));
};

export type SwimmerProps = {
  readonly view: View;
  readonly pose: SwimmerPose;
  /** Where the right arm is in its stroke, which lights the working muscles. Null when resting. */
  readonly phase: number | null;
  /** 0 easy to 1 working */
  readonly load: number;
  /** Which side of the surface to draw. Leave out for the whole figure. */
  readonly side?: Side;
  /** How far the water dips beside the head while breathing, in millimetres */
  readonly hollow?: number;
};

/**
 * The EverydayTri swimmer seen through a camera. Draw the side of the surface
 * furthest from the camera first, then the surface, then the other side.
 */
export const Swimmer3D: React.FC<SwimmerProps> = ({view, pose, phase, load, side, hollow = 0}) => {
  const id = useId();
  const pieces = piecesOf(view, pose, phase, load, hollow);
  return (
    <g>
      {pieces.map((p) => {
        if (!side) return <Fragment key={p.key}>{p.draw}</Fragment>;
        const level = p.level ?? 0;
        const [top, bottom] = reachOf(p.lofts);
        const whole = side === 'dry' ? bottom < level : top > level;
        const none = side === 'dry' ? top >= level : bottom <= level;
        if (none) return null;
        if (whole) return <Fragment key={p.key}>{p.draw}</Fragment>;
        const {shape, line} = cutAtWater(view, p.lofts, level, side);
        if (!shape) return null;
        return (
          <g key={p.key}>
            <clipPath id={`${id}-${p.key}`}>
              <path d={shape} />
            </clipPath>
            <g clipPath={`url(#${id}-${p.key})`}>{p.draw}</g>
            {/* Water clings where the body meets the surface */}
            <path d={line} fill="none" stroke={color.chalk} strokeWidth={clamp(7 * view.project(p.at).k, 1, 9)} strokeLinecap="round" strokeLinejoin="round" opacity={p.key === 'torso' ? 0.28 : 0.55} />
          </g>
        );
      })}
    </g>
  );
};
