import type {ReactNode} from 'react';
import {interpolateColors} from 'remotion';
import {color} from '../brand/tokens';
import {muscleInk} from '../athletes/Body';
import {curve} from '../motion/curves';
import {pedalMuscles} from '../motion/cycling';
import {ARM, LEG, type LimbShape} from '../motion/skin';
import {DEG, clamp, lerp} from '../motion/vec';
import {ball, grain, outline, patch, shadow, smoothRows, tube, type Loft, type Patch, type Section} from './loft';
import {riderPose, type Arm3, type Leg3, type Pose3} from './riderPose';
import {add3, dot3, lerp3, mul3, pathOf, sub3, unit3, v3, type Vec3, type View} from './space';

/** Skin and kit, darker on the side of the body the camera cannot see. */
export const inks = (far: number) => {
  const mix = (near: string, distant: string) => interpolateColors(far, [0, 1], [near, distant]);
  return {
    skin: mix(color.skin, color.skinFar),
    skinShade: mix(color.skinShade, color.skinFarShade),
    suit: mix(color.suit, color.suitFar),
    suitShade: mix(color.suitShade, color.suitFarShade),
    shoe: mix(color.shoe, color.shoeFar),
    shoeShade: mix(color.shoeShade, color.shoeFarShade),
    accent: mix(color.coral, color.coralDeep),
  };
};
const farness = (view: View, side: number) => clamp(-side * dot3(mul3(view.forward, -1), v3(0, 0, 1)) * 1.15, 0, 1);

/** One bone of a limb, thickened with the same widths as the flat figure. */
const bone = (a: Vec3, b: Vec3, shape: LimbShape, from: number, to: number, scale: number, broad: number, overrun = 0): Loft => {
  const dir = unit3(sub3(b, a));
  // Forward for a downward limb, square to the bone
  const fwd = unit3(v3(dir.y, -dir.x, 0));
  const side = unit3(v3(-dir.x * dir.z, -dir.y * dir.z, 1 - dir.z * dir.z));
  return Array.from({length: 13}, (_, i): Section => {
    const t = lerp(0, 1 + overrun, i / 12);
    const s = lerp(from, to, Math.min(1, t));
    const f = curve(shape.front, s) * scale;
    const k = curve(shape.back, s) * scale;
    return {c: lerp3(a, b, t), front: fwd, side, f, b: k, w: ((f + k) / 2) * broad};
  });
};

export const Solid: React.FC<{readonly view: View; readonly loft: Loft; readonly base: string; readonly shade?: string; readonly cut?: number}> = ({view, loft, base, shade, cut}) => (
  <>
    <path d={outline(view, loft)} fill={base} />
    {shade ? <path d={shadow(view, loft, cut)} fill={shade} /> : null}
  </>
);

/** Left and right of a leg muscle sit at mirrored angles. */
const muscles = {
  quadOuter: {from: 0.2, to: 0.97, mid: 52, half: 35, belly: true},
  quadInner: {from: 0.3, to: 1, mid: -46, half: 30, belly: true},
  hamstring: {from: 0.2, to: 0.95, mid: 133, half: 31, belly: true},
  hamstringInner: {from: 0.24, to: 0.95, mid: -138, half: 28, belly: true},
  calfOuter: {from: 0.07, to: 0.64, mid: 138, half: 38, belly: true},
  calfInner: {from: 0.06, to: 0.68, mid: -142, half: 36, belly: true},
} as const satisfies Record<string, Patch>;

const resting = (load: number) => 0.14 + 0.22 * load;

export const Belly: React.FC<{readonly view: View; readonly loft: Loft; readonly at: Patch; readonly side: number; readonly effort: number; readonly load: number; readonly fibres?: number}> = ({view, loft, at, side, effort, load, fibres = 4}) => {
  const p = {...at, mid: at.mid * side};
  const d = patch(view, loft, p, 16);
  if (!d) return null;
  const ink = muscleInk(load);
  return (
    <g opacity={resting(load) + (1 - resting(load)) * effort}>
      <path d={d} fill={ink.belly} />
      <path d={grain(view, loft, p, fibres)} fill="none" stroke={ink.fibre} strokeWidth={Math.max(0.8, 3.2 * view.project(loft[6]!.c).k)} strokeLinecap="round" opacity={0.75} />
    </g>
  );
};

const LegDrawing: React.FC<{readonly view: View; readonly leg: Leg3; readonly load: number}> = ({view, leg, load}) => {
  const c = inks(farness(view, leg.side));
  const thigh = bone(leg.hip, leg.knee, LEG, 0, 1, 1.08, 0.98);
  const shank = bone(leg.knee, leg.ankle, LEG, 1, 2, 1.08, 0.94);
  const effort = pedalMuscles(leg.crank);
  const shorts = bone(leg.hip, leg.knee, LEG, 0, 1, 1.11, 0.98).slice(0, 8);
  const visible = 1 - farness(view, leg.side);
  const shankFirst = view.project(leg.ankle).depth > view.project(leg.hip).depth;
  const lower = (
    <g key="lower">
      <Solid view={view} loft={shank} base={c.skin} shade={c.skinShade} />
      {visible > 0.3 ? (
        <>
          <Belly view={view} loft={shank} at={muscles.calfOuter} side={leg.side} effort={effort.calf} load={load} fibres={3} />
          <Belly view={view} loft={shank} at={muscles.calfInner} side={leg.side} effort={effort.calf} load={load} fibres={3} />
        </>
      ) : null}
    </g>
  );
  const upper = (
    <g key="upper">
      <Solid view={view} loft={thigh} base={c.skin} shade={c.skinShade} />
      <path d={outline(view, shorts) + ball(view, leg.hip, 84)} fill={c.suit} />
      <path d={shadow(view, shorts)} fill={c.suitShade} />
      <path d={patch(view, shorts, {from: 0.93, to: 1, mid: 0, half: 180})} fill={c.accent} />
      {visible > 0.3 ? (
        <>
          <Belly view={view} loft={thigh} at={muscles.hamstring} side={leg.side} effort={effort.hamstring} load={load} />
          <Belly view={view} loft={thigh} at={muscles.hamstringInner} side={leg.side} effort={effort.hamstring} load={load} />
          <Belly view={view} loft={thigh} at={muscles.quadOuter} side={leg.side} effort={effort.quad} load={load} fibres={5} />
          <Belly view={view} loft={thigh} at={muscles.quadInner} side={leg.side} effort={effort.quad} load={load} />
        </>
      ) : null}
      {/* Kneecap: joins thigh and shin at every angle */}
      <path d={ball(view, add3(leg.knee, v3(-2, 2, 0)), 52)} fill={c.skin} />
    </g>
  );
  return (
    <g>
      <ShoeDrawing view={view} leg={leg} />
      {shankFirst ? [lower, upper] : [upper, lower]}
    </g>
  );
};

/** [along the foot, top, sole, half-width], measured from the ankle with the foot flat */
const SHOE: readonly (readonly [number, number, number, number])[] = [[-52, 34, 62, 14], [-46, 12, 78, 30], [-20, 6, 79, 36], [20, 0, 79, 38], [60, 10, 79, 41], [100, 28, 80, 46], [140, 42, 80, 45], [172, 52, 80, 34], [190, 64, 78, 14]];

const ShoeDrawing: React.FC<{readonly view: View; readonly leg: Leg3}> = ({view, leg}) => {
  const c = inks(farness(view, leg.side));
  const cos = Math.cos(leg.pitch * DEG);
  const sin = Math.sin(leg.pitch * DEG);
  const place = (x: number, y: number, z = 0) => v3(leg.ankle.x + x * cos - y * sin, leg.ankle.y + x * sin + y * cos, leg.ankle.z + leg.side * 6 + z);
  const up = v3(sin, -cos, 0);
  const side = v3(0, 0, 1);
  const upper: Loft = smoothRows(SHOE).map(([x = 0, top = 0, sole = 0, w = 0]) => ({c: place(x, (top + sole) / 2), front: up, side, f: (sole - top) / 2, b: (sole - top) / 2, w}));
  const sole: Loft = smoothRows(SHOE.slice(1, -1)).map(([x = 0, , s = 0, w = 0]) => ({c: place(x, s + 3), front: up, side, f: 6, b: 6, w: w * 0.94}));
  const cuff = tube(place(0, -14), place(-4, 30), [29, 35], [28, 32]);
  return (
    <g>
      <path d={outline(view, sole)} fill={color.carbon} />
      <path d={outline(view, tube(place(112, 84, -24), place(112, 94, -24), [22, 20])) + outline(view, tube(place(112, 84, 20), place(112, 94, 20), [22, 20]))} fill={color.carbonLight} />
      <path d={outline(view, upper)} fill={c.shoe} />
      <path d={shadow(view, upper, 0.02)} fill={c.shoeShade} />
      <path d={patch(view, upper, {from: 0.44, to: 0.54, mid: 0, half: 112})} fill={c.accent} />
      <path d={outline(view, cuff)} fill={c.skin} />
      <path d={patch(view, upper, {from: 0.16, to: 0.4, mid: 180, half: 128})} fill={c.shoe} />
    </g>
  );
};

/** [along the spine, back, front, half-width] */
export const TORSO: readonly (readonly [number, number, number, number])[] = [
  [-112, 22, 22, 92], [-84, 78, 66, 138], [-30, 104, 92, 164], [30, 120, 98, 160], [90, 130, 92, 148], [170, 142, 91, 146], [250, 146, 92, 154], [330, 140, 96, 168], [400, 128, 97, 180], [460, 112, 84, 190], [505, 92, 60, 172], [540, 64, 36, 112],
];

const torsoLoft = (pose: Pose3): Loft => {
  const spine = sub3(pose.chest, pose.hips);
  const k = Math.hypot(spine.x, spine.y) / 500;
  const dir = unit3(spine);
  const front = v3(-dir.y, dir.x, 0);
  const tilt = pose.roll / 170;
  return smoothRows(TORSO).map(([u = 0, back = 0, f = 0, w = 0]) => ({
    c: add3(pose.hips, mul3(dir, u * k)),
    front: unit3(v3(front.x, front.y, 0)),
    side: unit3(v3(0, tilt * clamp(u / 500, 0, 1), 1)),
    f,
    b: back,
    w,
  }));
};

const TorsoDrawing: React.FC<{readonly view: View; readonly pose: Pose3; readonly load: number}> = ({view, pose, load}) => {
  const loft = torsoLoft(pose);
  /** Distance along the spine as a share of the table, which is how patches are placed */
  const along = (u: number) => {
    const i = TORSO.findIndex((t) => t[0] > u);
    const [a, b] = [TORSO[i - 1]![0], TORSO[i]![0]];
    return (i - 1 + (u - a) / (b - a)) / (TORSO.length - 1);
  };
  const stripe = (from: number, to: number, side: number) => patch(view, loft, {from: along(from), to: along(to), mid: side * 98, half: 7}, 6);
  const effort = [pedalMuscles(pose.legs[0].crank).glute, pedalMuscles(pose.legs[1].crank).glute] as const;
  const ink = muscleInk(load);
  return (
    <g>
      <path d={outline(view, loft)} fill={color.suit} />
      <path d={shadow(view, loft, 0)} fill={color.suitShade} />
      {/* Light along the spine */}
      <path d={patch(view, loft, {from: 0.34, to: 0.9, mid: 180, half: 7, belly: true})} fill={color.mist} opacity={0.16} />
      {[1, -1].map((side, i) => {
        const p: Patch = {from: 0.02, to: 0.25, mid: side * 140, half: 32, belly: true};
        const d = patch(view, loft, p);
        return d ? (
          <g key={side} opacity={(resting(load) + (1 - resting(load)) * effort[i]!) * (1 - farness(view, side)) * (0.35 + 0.65 * load)}>
            <path d={d} fill={ink.belly} />
            <path d={grain(view, loft, p, 4)} fill="none" stroke={ink.fibre} strokeWidth={Math.max(0.8, 3.2 * view.project(pose.hips).k)} strokeLinecap="round" opacity={0.75} />
          </g>
        ) : null;
      })}
      {/* The brand divider along each flank */}
      {[1, -1].map((side) => (
        <g key={side}>
          <path d={stripe(128, 212, side)} fill={color.teal} />
          <path d={stripe(222, 306, side)} fill={color.coral} />
          <path d={stripe(316, 398, side)} fill={color.chalk} />
        </g>
      ))}
    </g>
  );
};

const ArmDrawing: React.FC<{readonly view: View; readonly arm: Arm3}> = ({view, arm}) => {
  const c = inks(farness(view, arm.side));
  const upper = bone(arm.shoulder, arm.elbow, ARM, 0, 1, 1.02, 1);
  const fore = bone(arm.elbow, arm.wrist, ARM, 1, 2, 1.02, 0.95, 0.04);
  const sleeve = bone(arm.shoulder, arm.elbow, ARM, 0, 1, 1.07, 1).slice(0, 6);
  const foreFirst = view.project(arm.wrist).depth > view.project(arm.shoulder).depth;
  const upperArm = (
    <g key="u">
      <Solid view={view} loft={upper} base={c.skin} shade={c.skinShade} />
      <path d={outline(view, sleeve) + ball(view, arm.shoulder, 55)} fill={c.suit} />
      <path d={shadow(view, sleeve)} fill={c.suitShade} />
      <path d={patch(view, sleeve, {from: 0.9, to: 1, mid: 0, half: 180})} fill={c.accent} />
      <path d={ball(view, arm.elbow, 32)} fill={c.skin} />
    </g>
  );
  const foreArm = (
    <g key="f">
      <Solid view={view} loft={fore} base={c.skin} shade={c.skinShade} />
    </g>
  );
  return <g>{foreFirst ? [foreArm, upperArm] : [upperArm, foreArm]}</g>;
};

/** Palm over the hood, fingers curling round and under it. */
const HandDrawing: React.FC<{readonly view: View; readonly arm: Arm3}> = ({view, arm}) => {
  const c = inks(farness(view, arm.side));
  const w = arm.wrist;
  const palm = [
    ...tube(add3(w, v3(-8, 0, 0)), add3(w, v3(34, -12, -arm.side * 2)), [21, 27], [25, 31], 2),
    ...tube(add3(w, v3(56, -14, -arm.side * 3)), add3(w, v3(92, -14, -arm.side * 4)), [27, 15], [30, 20], 2),
  ];
  const fingers = [0, 1, 2].map((i) => {
    const x = 34 + i * 19;
    const knuckle = add3(w, v3(x, -20, arm.side * 14));
    const middle = add3(w, v3(x + 6, 8, arm.side * 30));
    const tip = add3(w, v3(x + 2, 30, arm.side * 13));
    const pair = (from: Vec3, to: Vec3) => ({edge: tube(from, to, [11.5, 10.5]), top: tube(from, to, [8.5, 8])});
    return [pair(knuckle, middle), pair(middle, tip)] as const;
  });
  const thumb = tube(add3(w, v3(20, -6, -arm.side * 20)), add3(w, v3(62, 4, -arm.side * 30)), [11, 8]);
  return (
    <g>
      <path d={outline(view, thumb)} fill={c.skinShade} />
      <Solid view={view} loft={palm} base={c.skin} shade={c.skinShade} />
      {fingers.map(([a, b], i) => (
        <g key={i}>
          <path d={outline(view, a.edge) + outline(view, b.edge)} fill={c.skinShade} />
          <path d={outline(view, a.top) + outline(view, b.top)} fill={c.skin} />
        </g>
      ))}
    </g>
  );
};

/** [height, face, back of head, half-width], from the ear. Height is negative upwards. */
export const SKULL: readonly (readonly [number, number, number, number])[] = [
  [-112, 30, 30, 26], [-90, 66, 70, 58], [-52, 90, 92, 74], [-20, 90, 97, 77], [4, 97, 95, 74], [20, 111, 90, 70], [32, 101, 84, 66], [46, 102, 68, 62], [60, 101, 42, 58], [78, 97, 10, 50], [92, 86, -14, 40], [102, 66, -36, 22],
];
/** Helmet shell, in the same form */
const SHELL: readonly (readonly [number, number, number, number])[] = [
  [-152, 16, 46, 26], [-144, 48, 76, 52], [-128, 74, 100, 72], [-108, 94, 118, 86], [-84, 107, 130, 94], [-62, 112, 136, 97], [-48, 111, 137, 97], [-36, 78, 134, 95], [-22, 10, 126, 90], [-8, -62, 114, 70],
];

const headLoft = (pose: Pose3, rows: typeof SKULL): Loft => {
  const a = pose.headPitch * DEG;
  const fwd = v3(Math.cos(a), Math.sin(a), 0);
  const downward = v3(-Math.sin(a), Math.cos(a), 0);
  // `back` may be negative, where the jaw or brim starts ahead of the ear
  return smoothRows(rows).map(([y = 0, f = 0, b = 0, w = 0]) => ({c: add3(pose.head, add3(mul3(downward, y), mul3(fwd, (f - b) / 2))), front: fwd, side: v3(0, 0, 1), f: (f + b) / 2, b: (f + b) / 2, w}));
};

const HeadDrawing: React.FC<{readonly view: View; readonly pose: Pose3}> = ({view, pose}) => {
  const skull = headLoft(pose, SKULL);
  const shell = headLoft(pose, SHELL);
  const a = pose.headPitch * DEG;
  const local = (x: number, y: number, z: number) => add3(pose.head, v3(x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z));
  const k = view.project(pose.head).k;
  /** A point on top of the shell: `turn` runs from brow (0) over the crown (90) to the nape (180) */
  const crown = (turn: number, z: number) => {
    const r = Math.sqrt(1 - Math.min(0.96, (z / 98) ** 2));
    return {p: local(-14 + 125 * Math.cos(turn * DEG) * r, -50 - 103 * Math.sin(turn * DEG) * r, z), n: unit3(v3(Math.cos(turn * DEG) * r, -Math.sin(turn * DEG) * r, z / 98))};
  };
  const slot = (from: number, to: number, z: number, half: number, fill: string) => {
    const mid = crown((from + to) / 2, z);
    if (dot3(mid.n, view.toEye(mid.p)) < 0.12) return null;
    const pts = [...Array.from({length: 9}, (_, i) => [i / 8, 1] as const), ...Array.from({length: 7}, (_, i) => [1 - (i + 1) / 8, -1] as const)].map(([t, s]) =>
      view.project(crown(lerp(from, to, t), z * (1 - 0.1 * t) + s * half * Math.sin(Math.PI * clamp(t, 0.02, 0.98)) ** 0.5).p),
    );
    return <path key={`${from}-${z}`} d={pathOf(pts)} fill={fill} />;
  };
  const strap = [1, -1].map((side) => {
    if (dot3(v3(0.15, 0, side), view.toEye(pose.head)) < 0.05) return null;
    const pts = [local(64, -36, side * 72), local(20, 54, side * 70), local(38, 94, side * 34)].map(view.project);
    const back = [local(-52, -12, side * 78), local(20, 54, side * 70)].map(view.project);
    return <path key={side} d={pathOf(pts, false) + pathOf(back, false)} fill="none" stroke={color.carbon} strokeWidth={9 * k} strokeLinejoin="round" />;
  });
  return (
    <g>
      <Solid view={view} loft={skull} base={color.skin} shade={color.skinShade} cut={-0.12} />
      {strap}
      {/* Wrap-around glasses */}
      <path d={patch(view, skull, {from: 0.22, to: 0.4, mid: 0, half: 70})} fill={color.ink} />
      <path d={patch(view, skull, {from: 0.25, to: 0.315, mid: 0, half: 58})} fill={color.teal} opacity={0.55} />
      <path d={patch(view, skull, {from: 0.27, to: 0.31, mid: 0, half: 115})} fill={color.ink} />
      <path d={outline(view, shell)} fill={color.chalk} />
      <path d={patch(view, shell, {from: 0.53, to: 1, mid: 180, half: 180})} fill={color.shoeShade} />
      {[-66, -24, 24, 66].map((z) => slot(24, 74, z, 11, color.ink))}
      {[-70, -26, 26, 70].map((z) => slot(84, 128, z, 11, color.ink))}
      {[-48, 48].map((z) => slot(96, 168, z, 9, color.coral))}
    </g>
  );
};

const NeckDrawing: React.FC<{readonly view: View; readonly pose: Pose3}> = ({view, pose}) => {
  const base = lerp3(pose.chest, pose.hips, -0.02);
  const top = add3(pose.head, v3(-22, 40, 0));
  const loft = tube(add3(base, v3(-20, 20, 0)), top, [72, 55], [74, 52], 8);
  return <Solid view={view} loft={loft} base={color.skin} shade={color.skinShade} cut={0.1} />;
};

export type RiderPiece = 'legR' | 'legL' | 'armR' | 'armL' | 'handR' | 'handL' | 'torso' | 'neck' | 'head';

/** Every piece of the rider, for CyclistInSpace to paint in the right order. */
export const riderPieces = (view: View, crank: number, load: number): Record<RiderPiece, ReactNode> => {
  const pose = riderPose(crank, load);
  const [legR, legL] = pose.legs;
  const [armR, armL] = pose.arms;
  return {
    legR: <LegDrawing view={view} leg={legR} load={load} />,
    legL: <LegDrawing view={view} leg={legL} load={load} />,
    armR: <ArmDrawing view={view} arm={armR} />,
    armL: <ArmDrawing view={view} arm={armL} />,
    handR: <HandDrawing view={view} arm={armR} />,
    handL: <HandDrawing view={view} arm={armL} />,
    torso: <TorsoDrawing view={view} pose={pose} load={load} />,
    neck: <NeckDrawing view={view} pose={pose} />,
    head: <HeadDrawing view={view} pose={pose} />,
  };
};
