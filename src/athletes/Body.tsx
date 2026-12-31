import {useId} from 'react';
import {interpolateColors} from 'remotion';
import {color} from '../brand/tokens';
import {bandPath, fibrePaths, limbEdge, musclePath, smoothPath, type Band, type Limb} from '../motion/skin';
import {add, dist, rotate, type Vec} from '../motion/vec';

/** near = the side facing us, far = the side behind the body, drawn darker. */
export type Side = 'near' | 'far';

const plane = {
  near: {skin: color.skin, skinShade: color.skinShade, suit: color.suit, suitShade: color.suitShade, shoe: color.shoe, shoeShade: color.shoeShade},
  far: {skin: color.skinFar, skinShade: color.skinFarShade, suit: color.suitFar, suitShade: color.suitFarShade, shoe: color.shoeFar, shoeShade: color.shoeFarShade},
} as const;

/** Maps local points (u along a bone, v to its back) onto the figure. */
const place = (origin: Vec, angle: number, pts: readonly (readonly [number, number])[]) =>
  pts.map(([u, v]) => add(origin, rotate({x: u, y: -v}, angle)));

const FULL: Band = {from: 0, to: 2, inner: -1, outer: 1, cap: true};

/** A two-bone limb as flat planes: base, shadow side, and a suit section with a coral hem. */
export const LimbPlanes: React.FC<{
  readonly limb: Limb;
  readonly side: Side;
  /** How far the suit reaches: 0.6 is mid-thigh. 0 for bare. */
  readonly suitTo?: number;
}> = ({limb, side, suitTo = 0}) => {
  const c = plane[side];
  return (
    <g>
      <path d={bandPath(limb, FULL)} fill={c.skin} />
      <path d={bandPath(limb, {from: 0, to: 2, inner: -1, outer: -0.28})} fill={c.skinShade} />
      {suitTo > 0 ? (
        <>
          <path d={bandPath(limb, {from: 0, to: suitTo, inner: -1.03, outer: 1.03, cap: true})} fill={c.suit} />
          <path d={bandPath(limb, {from: 0.1, to: suitTo, inner: -1.03, outer: -0.3})} fill={c.suitShade} />
          <path
            d={bandPath(limb, {from: suitTo - 0.035, to: suitTo, inner: -1.04, outer: 1.04})}
            fill={side === 'near' ? color.coral : color.coralDeep}
          />
        </>
      ) : null}
    </g>
  );
};

/** Muscle colours for how hard the athlete is working: 0 is easy (teal), 1 is working (coral). */
export const muscleInk = (load: number) => ({
  belly: interpolateColors(load, [0, 1], [color.teal, color.coral]),
  fibre: interpolateColors(load, [0, 1], [color.tealLight, color.coralLight]),
});

/** How visible a muscle is between pushes. Hard work never fully switches off. */
const resting = (load: number) => 0.14 + 0.22 * load;

/** A muscle belly with fibres. `effort` (0-1) is the moment in the stroke, `load` how hard the session is. */
export const Muscle: React.FC<{
  readonly limb: Limb;
  readonly band: Band;
  readonly effort: number;
  readonly fibres?: number;
  readonly load?: number;
}> = ({limb, band, effort, fibres = 4, load = 1}) => (
  <g opacity={resting(load) + (1 - resting(load)) * effort}>
    <path d={musclePath(limb, band)} fill={muscleInk(load).belly} />
    {fibrePaths(limb, band, fibres).map((d, i) => (
      <path key={i} d={d} fill="none" stroke={muscleInk(load).fibre} strokeWidth={3.2} strokeLinecap="round" opacity={0.75} />
    ))}
  </g>
);

export const MUSCLE = {
  quad: {from: 0.2, to: 0.94, inner: 0.02, outer: 0.92},
  hamstring: {from: 0.2, to: 0.93, inner: -0.94, outer: -0.12},
  calf: {from: 1.08, to: 1.66, inner: -0.95, outer: -0.02},
} as const satisfies Record<string, Band>;

export const legLimb = (hip: Vec, knee: Vec, ankle: Vec, shape: Limb['shape'], scale = 1): Limb => ({a: hip, b: knee, c: ankle, shape, scale});

/** Shoe, drawn from the ankle joint. `sole` is ankle-to-sole height. */
export const Shoe: React.FC<{
  readonly ankle: Vec;
  readonly pitch: number;
  readonly side: Side;
  readonly kind: 'cycling' | 'running';
}> = ({ankle, pitch, side, kind}) => {
  const c = plane[side];
  const accent = side === 'near' ? color.coral : color.coralDeep;
  return (
    <g transform={`translate(${ankle.x} ${ankle.y}) rotate(${pitch})`}>
      {/* Ankle joins the shin to the shoe */}
      <circle r={29} fill={c.skin} />
      <path d="M-31 -6 L29 -10 L40 26 L-38 26 Z" fill={c.skin} />
      {kind === 'cycling' ? (
        <>
          <path d="M-46 8 C-54 32 -56 58 -48 76 L176 80 C200 78 198 58 176 50 C132 40 86 22 50 2 C36 -6 22 6 6 8 C-12 10 -30 2 -46 8 Z" fill={c.shoe} />
          <path d="M-52 50 C-56 62 -52 72 -48 76 L176 80 C196 78 198 66 190 58 C130 68 20 66 -52 50 Z" fill={c.shoeShade} />
          <path d="M52 4 L70 14 L46 70 L22 68 Z" fill={accent} />
          <path d="M-48 76 L178 80 L172 88 L-40 86 Z" fill={color.carbon} />
          <path d="M100 86 L150 87 L146 98 L104 98 Z" fill={color.carbonLight} />
        </>
      ) : (
        <>
          <path d="M-48 2 C-58 26 -58 44 -54 58 L172 66 C194 64 192 46 172 38 C130 30 88 18 50 -2 C34 -10 18 4 2 5 C-14 6 -32 -4 -48 2 Z" fill={c.shoe} />
          <path d="M-60 46 C-64 66 -58 82 -44 85 L128 85 C160 84 190 76 192 60 C188 54 180 56 168 56 L-52 48 Z" fill={c.shoeShade} />
          <path d="M-14 48 L22 6 L38 4 L8 50 Z M22 50 L56 12 L70 20 L44 52 Z" fill={accent} />
        </>
      )}
    </g>
  );
};

/** Bare foot, pointed for swimming. Drawn along the direction the toes point. */
export const BareFoot: React.FC<{readonly ankle: Vec; readonly toe: number; readonly side: Side}> = ({ankle, toe, side}) => {
  const c = plane[side];
  return (
    <g transform={`translate(${ankle.x} ${ankle.y}) rotate(${toe})`}>
      <path d="M-14 -30 C-40 -30 -52 -8 -34 8 C-10 26 40 26 90 24 C140 22 176 18 178 6 C176 -6 120 -10 80 -20 C44 -30 16 -32 -14 -30 Z" fill={c.skin} />
      <path d="M-34 8 C-10 26 40 26 90 24 C140 22 176 18 178 6 C120 12 40 12 -34 8 Z" fill={c.skinShade} />
    </g>
  );
};

export const Hand: React.FC<{
  readonly wrist: Vec;
  readonly angle: number;
  readonly side: Side;
  readonly kind: 'grip' | 'fist' | 'paddle';
}> = ({wrist, angle, side, kind}) => {
  const c = plane[side];
  const shape = {
    grip: 'M-10 -21 C18 -30 58 -34 78 -22 C92 -10 92 14 78 26 C58 36 14 28 -10 20 Z',
    fist: 'M-10 -21 C14 -30 48 -34 70 -24 C86 -12 88 14 74 28 C54 40 18 32 -10 20 Z',
    paddle: 'M-10 -20 C30 -24 90 -22 134 -15 C168 -9 182 -3 180 3 C174 12 120 18 74 20 C40 22 12 22 -10 20 Z',
  }[kind];
  return (
    <g transform={`translate(${wrist.x} ${wrist.y}) rotate(${angle})`}>
      <path d={shape} fill={c.skin} />
      {kind === 'paddle' ? (
        <path d="M-10 6 C40 10 110 8 180 3 C174 12 120 18 74 20 C40 22 12 22 -10 20 Z" fill={c.skinShade} />
      ) : (
        <>
          <path d="M-10 6 C20 12 60 14 86 4 C86 14 84 20 76 26 C56 38 14 30 -10 20 Z" fill={c.skinShade} />
          <path d="M8 -14 C28 -10 46 -8 56 4 C52 12 40 12 30 6" fill="none" stroke={c.skinShade} strokeWidth={5} strokeLinecap="round" />
        </>
      )}
    </g>
  );
};

const inHead = (at: Vec, pitch: number, x: number, y: number) => add(at, rotate({x, y}, pitch));

/** Joins the skull to the shoulders, whatever angle each is at. Draw it under both. */
export const Neck: React.FC<{readonly hip: Vec; readonly shoulder: Vec; readonly head: Vec; readonly pitch: number}> = ({hip, shoulder, head, pitch}) => {
  const angle = alongLimb(hip, shoulder);
  const local = (u: number, v: number) => add(shoulder, rotate({x: u, y: -v}, angle));
  const nape = local(-40, 96);
  const throat = local(52, -28);
  const skull = inHead(head, pitch, -86, 20);
  const jaw = inHead(head, pitch, 24, 84);
  const mid = (a: Vec, b: Vec, t: number, bow: number): Vec => ({x: a.x + (b.x - a.x) * t - (b.y - a.y) * bow, y: a.y + (b.y - a.y) * t + (b.x - a.x) * bow});
  const q1 = mid(nape, skull, 0.5, 0.12);
  const q2 = mid(jaw, throat, 0.4, 0.16);
  const q3 = mid(skull, jaw, 0.5, 0);
  const base = local(0, 30);
  const p = (v: Vec) => `${v.x.toFixed(1)} ${v.y.toFixed(1)}`;
  return (
    <g>
      <path d={`M${p(nape)}Q${p(q1)} ${p(skull)}L${p(jaw)}Q${p(q2)} ${p(throat)}Z`} fill={color.skin} />
      <path d={`M${p(q3)}L${p(jaw)}Q${p(q2)} ${p(throat)}L${p(base)}Z`} fill={color.skinShade} />
    </g>
  );
};

/** Gluteus maximus: fans from the sacrum to the upper thigh, so it moves with the leg. */
export const Glute: React.FC<{readonly hip: Vec; readonly shoulder: Vec; readonly limb: Limb; readonly effort: number; readonly load?: number}> = ({hip, shoulder, limb, effort, load = 1}) => {
  const angle = alongLimb(hip, shoulder);
  const local = (u: number, v: number) => add(hip, rotate({x: u, y: -v}, angle));
  const [a, b, c, d] = [local(-12, 80), local(-66, 62), local(-98, 14), local(-84, -34)] as const;
  const end = limbEdge(limb, -0.35, 0.34, 0.34, 1)[0]!;
  const bow = limbEdge(limb, -0.7, 0.1, 0.1, 1)[0]!;
  const p = (v: Vec) => `${v.x.toFixed(1)} ${v.y.toFixed(1)}`;
  const fibre = (from: Vec, t: number) => {
    const m = {x: hip.x + (bow.x - hip.x) * t, y: hip.y + (bow.y - hip.y) * t};
    return `M${p(from)}Q${p(m)} ${p(end)}`;
  };
  return (
    <g opacity={resting(load) + (1 - resting(load)) * effort}>
      <path d={`M${p(a)}Q${p(b)} ${p(c)}Q${p(d)} ${p(bow)}Q${p(limbEdge(limb, -0.62, 0.24, 0.24, 1)[0]!)} ${p(end)}Q${p(limbEdge(limb, 0.25, 0.02, 0.02, 1)[0]!)} ${p(a)}Z`} fill={muscleInk(load).belly} />
      <g fill="none" stroke={muscleInk(load).fibre} strokeWidth={3.2} strokeLinecap="round" opacity={0.75}>
        <path d={fibre(local(-30, 66), -0.1)} />
        <path d={fibre(local(-62, 44), 0.25)} />
        <path d={fibre(local(-80, 14), 0.6)} />
        <path d={fibre(local(-78, -18), 0.9)} />
      </g>
    </g>
  );
};

type HeadGear = 'road-helmet' | 'aero-helmet' | 'cap' | 'swim-cap';

/** Head around the ear: +x is the face. No drawn features beyond the profile. */
export const Head: React.FC<{readonly at: Vec; readonly pitch: number; readonly gear: HeadGear}> = ({at, pitch, gear}) => (
  <g transform={`translate(${at.x} ${at.y}) rotate(${pitch})`}>
    <path
      d="M-96 -6 C-100 -74 -52 -118 6 -118 C54 -118 88 -92 92 -52 C93 -40 90 -32 88 -22 C90 -12 104 6 113 20 C116 27 108 31 101 32 C101 38 105 42 102 47 C99 50 99 52 102 55 C104 62 98 66 95 70 C97 80 97 92 86 99 C74 106 58 104 44 100 C22 94 4 82 -8 66 C-30 72 -66 62 -84 40 C-92 26 -95 10 -96 -6 Z"
      fill={color.skin}
    />
    <path d="M44 100 C22 94 4 82 -8 66 C-30 72 -66 62 -84 40 C-60 40 -30 44 -4 48 C20 72 60 92 92 92 C86 104 62 106 44 100 Z" fill={color.skinShade} />
    {gear === 'aero-helmet' ? (
      <>
        <path d="M104 -44 C98 -104 48 -142 -12 -142 C-84 -140 -158 -96 -216 -34 C-196 -10 -150 12 -96 26 C-66 34 -46 44 -22 56 C0 60 20 48 34 26 L104 6 Z" fill={color.chalk} />
        <path d="M-216 -34 C-196 -10 -150 12 -96 26 C-66 34 -46 44 -22 56 C0 60 20 48 34 26 C-30 16 -130 -4 -216 -34 Z" fill={color.shoeShade} />
        <path d="M-150 -86 C-96 -112 -30 -122 26 -112 L16 -98 C-34 -106 -90 -98 -136 -74 Z" fill={color.coral} />
        <path d="M108 -50 C76 -62 44 -58 26 -42 C24 -14 30 14 44 30 C70 36 96 30 114 16 C120 -4 118 -30 108 -50 Z" fill={color.tealInk} />
        <path d="M104 -44 C80 -52 56 -50 42 -40 C62 -40 88 -34 112 -20 C112 -30 108 -38 104 -44 Z" fill={color.teal} opacity={0.75} />
      </>
    ) : null}
    {gear === 'road-helmet' ? (
      <>
        {/* Straps meet under the ear, then the shell with three vents */}
        <path d="M70 -34 L20 58 L36 94 M-52 -8 L20 58" fill="none" stroke={color.carbon} strokeWidth={9} strokeLinejoin="round" />
        <path d="M112 -44 C112 -104 62 -150 -14 -150 C-84 -150 -132 -108 -136 -50 C-137 -30 -128 -14 -112 -6 C-76 -20 -30 -34 24 -40 C56 -44 88 -46 112 -44 Z" fill={color.chalk} />
        <path d="M-136 -50 C-137 -30 -128 -14 -112 -6 C-76 -20 -30 -34 24 -40 C56 -44 88 -46 112 -44 L108 -66 C50 -66 -50 -58 -136 -50 Z" fill={color.shoeShade} />
        <path d="M82 -78 C58 -92 28 -98 -4 -96 C14 -112 44 -116 66 -104 C76 -98 82 -88 82 -78 Z" fill={color.ink} />
        <path d="M-24 -94 C-48 -92 -70 -84 -88 -72 C-86 -92 -70 -108 -46 -114 C-32 -114 -22 -106 -24 -94 Z" fill={color.ink} />
        <path d="M-116 -92 C-88 -134 -40 -148 4 -146 C-34 -138 -76 -120 -108 -78 Z" fill={color.coral} />
        {/* Glasses */}
        <path d="M34 -30 C56 -36 86 -36 104 -30 L107 -10 C92 4 66 4 54 -10 Z" fill={color.ink} />
        <path d="M-40 -18 L38 -28 L38 -21 L-38 -9 Z" fill={color.ink} />
      </>
    ) : null}
    {gear === 'cap' ? (
      <>
        <path d="M-99 -28 C-98 -88 -52 -126 6 -126 C58 -126 92 -98 96 -52 L96 -46 C50 -38 -30 -30 -99 -28 Z" fill={color.chalk} />
        <path d="M-99 -28 C-98 -44 -94 -58 -88 -70 C-40 -58 40 -58 95 -62 L96 -46 C50 -38 -30 -30 -99 -28 Z" fill={color.coral} />
        <path d="M92 -62 C124 -60 152 -50 168 -36 C140 -38 116 -40 88 -44 Z" fill={color.chalk} />
        <path d="M26 -26 C46 -30 76 -30 96 -26 L100 -8 C86 4 62 4 50 -10 Z" fill={color.ink} />
        <path d="M-60 -14 L30 -24 L30 -16 L-58 -4 Z" fill={color.ink} />
      </>
    ) : null}
    {gear === 'swim-cap' ? (
      <>
        <path d="M-100 8 C-104 -76 -52 -124 6 -124 C58 -124 92 -96 95 -46 C60 -30 40 -14 22 14 C-14 26 -60 26 -100 8 Z" fill={color.coral} />
        <path d="M-100 8 C-101 -14 -98 -32 -92 -48 C-60 -16 -10 0 30 0 L22 14 C-14 26 -60 26 -100 8 Z" fill={color.coralDeep} />
        <path d="M58 -36 C74 -42 92 -38 97 -26 C99 -12 88 -4 74 -6 C62 -10 56 -22 58 -36 Z" fill={color.ink} />
        <path d="M-94 -30 L60 -30 L60 -20 L-98 -18 Z" fill={color.ink} />
      </>
    ) : null}
  </g>
);

export type TorsoShape = {
  /** Outline from the seat, up the back, round the shoulder and down the front: [along spine, toward back] */
  outline: readonly (readonly [number, number])[];
  shade: readonly (readonly [number, number])[];
  /** Where light catches the back */
  rim: readonly (readonly [number, number])[];
};

export const TORSO_AERO: TorsoShape = {
  outline: [[-58, -86], [-112, -34], [-118, 28], [-72, 88], [10, 116], [120, 138], [250, 146], [370, 134], [460, 108], [536, 78], [566, 20], [548, -48], [470, -92], [360, -98], [230, -92], [110, -92], [20, -104]],
  shade: [[-58, -86], [-96, -48], [20, -46], [150, -36], [300, -36], [440, -34], [548, -48], [470, -92], [360, -98], [230, -92], [110, -92], [20, -104]],
  rim: [[-20, 108], [10, 116], [120, 138], [250, 146], [370, 134], [460, 108], [520, 84]],
};

export const TORSO_UPRIGHT: TorsoShape = {
  outline: [[-92, 20], [-70, 84], [-10, 108], [60, 90], [140, 70], [240, 88], [350, 108], [440, 98], [510, 66], [548, 24], [540, -26], [488, -66], [420, -100], [330, -104], [220, -86], [110, -80], [10, -82], [-70, -62]],
  shade: [[-92, 20], [-70, 84], [-10, 108], [60, 90], [140, 70], [240, 88], [350, 108], [440, 98], [510, 66], [450, 44], [330, 40], [200, 26], [80, 30], [-20, 30]],
  rim: [[200, 80], [240, 88], [350, 108], [440, 98], [500, 72]],
};

/** Torso from hip to shoulder, with the teal, coral and white divider as a flank stripe. */
export const Torso: React.FC<{
  readonly hip: Vec;
  readonly shoulder: Vec;
  readonly shape: TorsoShape;
}> = ({hip, shoulder, shape}) => {
  const id = useId();
  const angle = (Math.atan2(shoulder.y - hip.y, shoulder.x - hip.x) * 180) / Math.PI;
  const k = dist(hip, shoulder) / 500;
  const at = (pts: readonly (readonly [number, number])[]) =>
    smoothPath(place(hip, angle, pts.map(([u, v]) => [u * k, v] as const)));
  const rim = smoothPath(place(hip, angle, shape.rim.map(([u, v]) => [u * k, v] as const)), false);
  const stripe = (from: number, to: number) => {
    const p = place(hip, angle, [[from * k, 20], [to * k, 20], [to * k, -2], [from * k, -2]]);
    return `M${p.map((q) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join('L')}Z`;
  };
  return (
    <g>
      <clipPath id={id}>
        <path d={at(shape.outline)} />
      </clipPath>
      <path d={at(shape.outline)} fill={color.suit} />
      <g clipPath={`url(#${id})`}>
        <path d={at(shape.shade)} fill={color.suitShade} />
        <path d={rim} fill="none" stroke={color.mist} strokeWidth={9} strokeLinecap="round" opacity={0.55} />
        <path d={stripe(128, 212)} fill={color.teal} />
        <path d={stripe(222, 306)} fill={color.coral} />
        <path d={stripe(316, 400)} fill={color.chalk} />
      </g>
    </g>
  );
};

export const alongLimb = (from: Vec, to: Vec) => (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
