import {Fragment, type ReactNode} from 'react';
import {text} from '../brand/fonts';
import {color} from '../brand/tokens';
import {ARM, LEG} from '../motion/skin';
import {SHOE} from '../motion/gait';
import {DEG, clamp, lerp} from '../motion/vec';
import {PrintedWord} from './PrintedWord';
import {Belly, SKULL, Solid, inks} from './Rider3D';
import {alongRows, away, bone, form, square, type Rows} from './figure';
import {SUN, ball, facing, outline, patch, shadow, smoothRows, tube, type Loft, type Section} from './loft';
import {RUNNER, type RunArm, type RunLeg, type RunnerPose} from './runnerPose';
import {add3, cross3, dot3, lerp3, mul3, pathOf, sub3, unit3, v3, type Vec3, type View} from './space';

const c = inks(0);

/** [along the spine from the hips, back, front, half-width] */
const SHORTS: Rows = [[-128, 34, 34, 78], [-104, 80, 64, 128], [-52, 103, 82, 151], [0, 102, 86, 151], [46, 92, 84, 142], [84, 86, 80, 136]];
const TEE: Rows = [[-34, 106, 95, 161], [8, 104, 93, 156], [70, 94, 88, 143], [140, 94, 90, 142], [220, 106, 98, 151], [300, 116, 104, 164], [370, 115, 100, 173], [424, 102, 86, 172], [462, 86, 70, 150], [494, 70, 58, 112], [516, 60, 54, 78]];
/** Relaxed hand: palm, then fingers that curl */
const PALM: Rows = [[-14, 20, 18, 20], [14, 18, 16, 27], [48, 17, 17, 39], [78, 16, 17, 42], [94, 14, 15, 41]];
/** [height from the ear, face side, back, half-width] */
const CAP: Rows = [[-128, 30, 30, 26], [-121, 54, 56, 46], [-104, 78, 82, 66], [-74, 97, 102, 81], [-46, 104, 108, 86], [-22, 64, 106, 85], [-4, 8, 102, 82]];

/** The shoe, from heel to toe: [along, top, sole, half-width], measured from the ankle with the foot flat */
const UPPER: Rows = [[-60, 20, 48, 24], [-46, -12, 47, 35], [-14, -20, 47, 38], [22, -6, 50, 40], [62, 16, 53, 44], [104, 30, 55, 48], [144, 38, 57, 47], [176, 46, 60, 37], [196, 54, 64, 15]];
const MIDSOLE: Rows = [[-72, 48, 64, 22], [-62, 43, 72, 37], [-26, 44, 78, 43], [34, 50, 78, 42], [96, 53, 78, 49], [146, 54, 77, 49], [184, 56, 72, 38], [204, 60, 68, 16]];

export type PieceKey = 'torso' | 'head' | `${'upper' | 'fore' | 'thigh' | 'lower'}${'R' | 'L'}`;
type Piece = {readonly key: PieceKey; readonly at: Vec3; /** Solids that cast the shadow */ readonly lofts: readonly Loft[]; readonly draw: ReactNode};

const spineLoft = (pose: RunnerPose, rows: Rows): Loft =>
  smoothRows(rows).map(([u = 0, back = 0, f = 0, w = 0]) => {
    const {belly, right} = pose.frame(u / RUNNER.torso);
    return {c: away(pose.hips, pose.axis, u), front: belly, side: right, f, b: back, w};
  });

const torsoPiece = (view: View, pose: RunnerPose): Piece => {
  const shorts = spineLoft(pose, SHORTS);
  const tee = spineLoft(pose, TEE);
  // From each shoulder up to the neck
  const yoke = pose.arms.map((a) => tube(away(a.shoulder, pose.axis, 2), away(away(pose.chest, pose.axis, 22), pose.frame(1).right, a.side * 34), [53, 42], [53, 42], 4));
  const shirtHem = Array.from({length: 32}, (_, i) => facing(tee[0]!, i * 11.25));
  const t = (u: number) => alongRows(TEE, u);
  const stripe = (from: number, to: number, side: number) => patch(view, tee, {from: t(from), to: t(to), mid: side * 92, half: 7}, 6);
  return {
    key: 'torso',
    at: lerp3(pose.hips, pose.chest, 0.6),
    lofts: [shorts, tee, ...yoke],
    draw: (
      <g>
        <Solid view={view} loft={shorts} base={color.suitFar} shade={color.suitFarShade} />
        <path d={outline(view, tee) + yoke.map((l) => outline(view, l)).join('')} fill={color.suit} />
        {dot3(pose.frame(1).belly, view.toEye(pose.chest)) < -0.1 ? <path d={yoke.map((l) => outline(view, l)).join('')} fill={color.suitShade} /> : null}
        <path d={shadow(view, tee, 0)} fill={color.suitShade} />
        {/* Cloth: the line of the spine, and the yoke across the shoulders */}
        <path d={patch(view, tee, {from: t(40), to: t(420), mid: 180, half: 5, belly: true})} fill={color.mist} opacity={0.14} />
        <path d={patch(view, tee, {from: 0, to: 0.035, mid: 0, half: 360})} fill={color.suitFar} />
        {[1, -1].map((side) => (
          <g key={side}>
            <path d={stripe(70, 150, side)} fill={color.teal} />
            <path d={stripe(160, 240, side)} fill={color.coral} />
            <path d={stripe(250, 330, side)} fill={color.chalk} />
          </g>
        ))}
        {/* Looking up from below, the inside of the hem */}
        {dot3(pose.axis, view.toEye(pose.hips)) < 0 ? <path d={pathOf(shirtHem.map(view.project))} fill={color.suitFarShade} /> : null}
        {/* Across the chest, and larger across the upper back */}
        <PrintedWord view={view} loft={tee} at={t(322)} up={t(352)} mid={0} size={43} />
        <PrintedWord view={view} loft={tee} at={t(340)} up={t(370)} mid={180} size={50} />
      </g>
    ),
  };
};

const WATCH_AT = 0.86;
/** The sports watch: strap, case and a screen that faces out from the back of the left wrist */
const Watch: React.FC<{readonly view: View; readonly arm: RunArm; readonly fore: Loft; readonly screen?: WatchScreen}> = ({view, arm, fore, screen}) => {
  const dir = unit3(sub3(arm.wrist, arm.elbow));
  const out = mul3(arm.palm, -1);
  const edge = cross3(dir, out);
  const centre = away(lerp3(arm.elbow, arm.wrist, WATCH_AT), out, 21);
  const strap = fore.slice(9, 13).map((s): Section => ({...s, f: s.f * 1.07, b: s.b * 1.07, w: s.w * 1.07}));
  const k = view.project(centre).k;
  const disc = (r: number, lift: number) => Array.from({length: 32}, (_, i) => view.project(away(add3(centre, add3(mul3(dir, Math.cos((i / 16) * Math.PI) * r), mul3(edge, Math.sin((i / 16) * Math.PI) * r))), out, lift)));
  const seen = dot3(out, view.toEye(centre));
  const body = tube(away(centre, out, -4), away(centre, out, 13), [25, 24], [25, 24], 2);
  const at = view.project(away(centre, out, 14));
  // The screen reads along the arm, the way a runner sees it
  const along = view.project(away(away(centre, out, 14), dir, 10));
  const across = view.project(away(away(centre, out, 14), edge, 10));
  const turned = (along.x - at.x) * (across.y - at.y) - (along.y - at.y) * (across.x - at.x) < 0 ? -1 : 1;
  const m = [(along.x - at.x) / 10, (along.y - at.y) / 10, (turned * (across.x - at.x)) / 10, (turned * (across.y - at.y)) / 10, at.x, at.y].map((v) => v.toFixed(4)).join(' ');
  return (
    <g>
      <path d={outline(view, strap)} fill={color.ink} />
      <path d={patch(view, strap, {from: 0.1, to: 0.24, mid: 0, half: 360})} fill={color.coral} />
      {seen > -0.25 ? <path d={outline(view, body)} fill={color.carbon} /> : null}
      {seen > 0.05 ? (
        <>
          <path d={pathOf(disc(24, 13))} fill={color.frameLight} />
          <path d={pathOf(disc(21, 14))} fill={color.carbon} />
          {screen && k > 1.2 ? (
            <g transform={`matrix(${m})`}>
              <circle r={18.6} fill="none" stroke={color.line} strokeWidth={1.8} />
              <circle r={18.6} fill="none" stroke={screen.ink} strokeWidth={1.8} strokeLinecap="round" pathLength={1} strokeDasharray={`${clamp(screen.share, 0.001, 1)} 1`} transform="rotate(-90)" />
              <text textAnchor="middle" y={-5.2} fill={screen.ink} fontSize={5.6} style={{...text.label, letterSpacing: '0.06em'}}>
                {screen.label}
              </text>
              <text textAnchor="middle" y={6.6} fill={color.chalk} fontSize={12} style={{...text.data, letterSpacing: '-0.03em'}}>
                {screen.value}
              </text>
            </g>
          ) : (
            <path d={pathOf(disc(11, 14))} fill={color.teal} opacity={0.7} />
          )}
        </>
      ) : null}
    </g>
  );
};
export type WatchScreen = {readonly label: string; readonly value: string; /** 0-1 round the edge */ readonly share: number; readonly ink: string};

const armPieces = (view: View, arm: RunArm, screen?: WatchScreen): Piece[] => {
  const name = arm.side === 1 ? 'R' : 'L';
  const inner = mul3(arm.bow, -1);
  const upper = bone(arm.shoulder, arm.elbow, inner, ARM, 0, 1.02);
  const fore = bone(arm.elbow, arm.wrist, inner, ARM, 1, 1.02, 0.03);
  const sleeve = bone(arm.shoulder, arm.elbow, inner, ARM, 0, 1.2).slice(0, 7);
  const edge = cross3(arm.palm, arm.fingers);
  const palm = form(arm.wrist, arm.fingers, arm.palm, edge, PALM);
  // Loose fingers: two joints, each folding a little further towards the palm
  const fold = (deg: number) => add3(mul3(arm.fingers, Math.cos(deg * DEG)), mul3(arm.palm, Math.sin(deg * DEG)));
  const fingers = [-27, -9, 9, 26].map((z, i) => {
    const long = [0.86, 0.98, 1, 0.9][i]!;
    const root = away(away(arm.wrist, arm.fingers, 88), edge, z);
    const middle = away(root, fold(48), 40 * long);
    const tip = away(middle, fold(118), 36 * long);
    return [tube(root, middle, [11, 10]), tube(middle, tip, [10, 8.5])] as const;
  });
  // Thumb rests on top of the curled fingers
  const top = mul3(edge, dot3(edge, v3(0.25, -1, 0)) >= 0 ? 1 : -1);
  const thumb = [tube(away(away(arm.wrist, arm.fingers, 22), top, 26), away(away(away(arm.wrist, arm.fingers, 66), top, 40), arm.palm, 12), [13, 11]), tube(away(away(away(arm.wrist, arm.fingers, 66), top, 40), arm.palm, 12), away(away(away(arm.wrist, arm.fingers, 100), top, 34), arm.palm, 26), [11, 8])];
  const palmSeen = dot3(arm.palm, view.toEye(arm.wrist)) > 0;
  const hand = (
    <g>
      <Solid view={view} loft={palm} base={c.skin} shade={c.skinShade} cut={-0.15} />
      {(palmSeen ? [...fingers].reverse() : fingers).map(([a, b], i) => (
        <g key={i}>
          <path d={outline(view, a) + outline(view, b)} fill={c.skinShade} />
          <path d={outline(view, a.map((s) => ({...s, f: s.f * 0.76, b: s.b * 0.76, w: s.w * 0.76}))) + outline(view, b.map((s) => ({...s, f: s.f * 0.76, b: s.b * 0.76, w: s.w * 0.76})))} fill={c.skin} />
        </g>
      ))}
      <path d={thumb.map((l) => outline(view, l)).join('')} fill={palmSeen ? c.skin : c.skinShade} />
    </g>
  );
  return [
    {
      key: `upper${name}`,
      at: lerp3(arm.shoulder, arm.elbow, 0.5),
      lofts: [upper, sleeve],
      draw: (
        <g>
          <Solid view={view} loft={upper} base={c.skin} shade={c.skinShade} />
          <path d={ball(view, arm.elbow, 31)} fill={dot3(arm.bow, view.toEye(arm.elbow)) < 0.5 ? c.skin : c.skinShade} />
          <path d={outline(view, sleeve) + ball(view, arm.shoulder, 56)} fill={c.suit} />
          <path d={shadow(view, sleeve)} fill={c.suitShade} />
          <path d={patch(view, sleeve, {from: 0.9, to: 1, mid: 0, half: 360})} fill={c.accent} />
        </g>
      ),
    },
    {
      key: `fore${name}`,
      at: lerp3(arm.elbow, arm.wrist, 0.6),
      lofts: [fore, palm, ...fingers.flat()],
      draw: (
        <g>
          {hand}
          <Solid view={view} loft={fore} base={c.skin} shade={c.skinShade} />
          {arm.side === -1 ? <Watch view={view} arm={arm} fore={fore} screen={screen} /> : null}
        </g>
      ),
    },
  ];
};

/** A solid along the foot that bends at the ball, as a running shoe does while the heel lifts. */
const alongFoot = (leg: RunLeg, rows: Rows): Loft => {
  const side = square(cross3(leg.heading, v3(0, -1, 0)), leg.heading);
  const place = (x: number) => {
    // Walk along the sole from under the ankle, turning as the toes bend
    const angle = (at: number) => leg.pitch - leg.bend * clamp((at - (SHOE.ball - 26)) / 48, 0, 1);
    const dir = (deg: number) => add3(mul3(leg.heading, Math.cos(deg * DEG)), v3(0, Math.sin(deg * DEG), 0));
    let p = away(leg.ankle, dir(leg.pitch + 90), SHOE.height);
    const step = x >= 0 ? 8 : -8;
    for (let at = 0; Math.abs(at) < Math.abs(x); at += step) {
      const go = Math.abs(x - at) < 8 ? x - at : step;
      p = away(p, dir(angle(at + go / 2)), go);
    }
    return {sole: p, up: mul3(dir(angle(x) + 90), -1)};
  };
  return smoothRows(rows, 4).map(([x = 0, top = 0, sole = 0, w = 0]): Section => {
    const s = place(x);
    return {c: away(s.sole, s.up, SHOE.height - (top + sole) / 2), front: s.up, side, f: (sole - top) / 2, b: (sole - top) / 2, w};
  });
};

const legPieces = (view: View, leg: RunLeg, load: number): Piece[] => {
  const name = leg.side === 1 ? 'R' : 'L';
  const thigh = bone(leg.hip, leg.knee, leg.front, LEG, 0, 1);
  const shank = bone(leg.knee, leg.ankle, leg.front, LEG, 1, 1);
  // Running shorts: loose, and a little wider at the hem
  const cloth = bone(leg.hip, leg.knee, leg.front, LEG, 0, 1).slice(0, 8).map((s, i): Section => {
    const loose = lerp(0.95, 1.26, i / 7);
    return {...s, f: s.f * loose, b: s.b * loose, w: s.w * loose};
  });
  const sock = shank.slice(10).map((s): Section => ({...s, f: s.f * 1.1, b: s.b * 1.1, w: s.w * 1.1}));
  const upper = alongFoot(leg, UPPER);
  const midsole = alongFoot(leg, MIDSOLE);
  const tread = midsole.map((s): Section => ({...s, c: away(s.c, s.front, -s.b + 3), f: 4, b: 4, w: s.w * 0.95}));
  const u = (x: number) => alongRows(UPPER, x);
  const ball3 = midsole[Math.floor(midsole.length / 2)]!;
  const soleSeen = dot3(ball3.front, view.toEye(ball3.c)) < -0.05;
  const e = leg.effort;
  const top = (
    <g key="top">
          <path d={outline(view, upper)} fill={c.shoe} />
          <path d={shadow(view, upper, 0.02)} fill={c.shoeShade} />
          {/* Heel cup, the three brand bars across the side, and the laces */}
          <path d={patch(view, upper, {from: 0, to: u(-22), mid: 0, half: 360})} fill={color.teal} />
          {[[26, 38, color.coral], [46, 58, color.teal], [66, 78, color.carbonLight]].map(([from, to, ink]) =>
            [1, -1].map((side) => <path key={`${ink}${side}`} d={patch(view, upper, {from: u(from as number), to: u(to as number), mid: side * 92, half: 46})} fill={ink as string} />),
          )}
          {[30, 46, 62, 78].map((x) => (
            <path key={x} d={patch(view, upper, {from: u(x), to: u(x + 6), mid: 0, half: 34})} fill={color.carbonLight} />
          ))}
    </g>
  );
  const sole = (
    <g key="sole">
          {soleSeen ? null : <path d={outline(view, tread)} fill={color.carbon} />}
          <path d={outline(view, midsole)} fill={color.coral} />
          <path d={shadow(view, midsole, -0.3)} fill={color.coralDeep} opacity={0.75} />
          {[1, -1].map((side) => (
            <path key={side} d={patch(view, midsole, {from: 0.06, to: 0.92, mid: side * 58, half: 9})} fill={color.coralLight} opacity={0.8} />
          ))}
          {soleSeen ? (
            <>
              <path d={patch(view, midsole, {from: 0.04, to: 0.3, mid: 180, half: 50})} fill={color.carbon} />
              <path d={patch(view, midsole, {from: 0.42, to: 0.95, mid: 180, half: 50})} fill={color.carbon} />
            </>
          ) : null}
    </g>
  );
  return [
    {
      key: `lower${name}`,
      at: lerp3(leg.knee, leg.ankle, 0.7),
      lofts: [shank, upper, midsole],
      draw: (
        <g>
          <Solid view={view} loft={shank} base={c.skin} shade={c.skinShade} />
          <Belly view={view} loft={shank} at={{from: 0.07, to: 0.64, mid: 138, half: 38, belly: true}} side={leg.side} effort={e.calf} load={load} fibres={3} />
          <Belly view={view} loft={shank} at={{from: 0.06, to: 0.68, mid: -142, half: 36, belly: true}} side={leg.side} effort={e.calf} load={load} fibres={3} />
          <Solid view={view} loft={sock} base={c.shoe} shade={c.shoeShade} />
          <path d={patch(view, sock, {from: 0.1, to: 0.42, mid: 0, half: 360})} fill={color.teal} />
          {soleSeen ? [top, sole] : [sole, top]}
        </g>
      ),
    },
    {
      key: `thigh${name}`,
      at: lerp3(leg.hip, leg.knee, 0.6),
      lofts: [thigh, cloth],
      draw: (
        <g>
          <Solid view={view} loft={thigh.slice(5)} base={c.skin} shade={c.skinShade} />
          <Belly view={view} loft={thigh} at={{from: 0.3, to: 0.95, mid: 133, half: 31, belly: true}} side={leg.side} effort={e.hamstring} load={load} />
          <Belly view={view} loft={thigh} at={{from: 0.3, to: 0.97, mid: 52, half: 35, belly: true}} side={leg.side} effort={e.quad} load={load} fibres={5} />
          <Belly view={view} loft={thigh} at={{from: 0.36, to: 1, mid: -46, half: 30, belly: true}} side={leg.side} effort={e.quad} load={load} />
          <path d={ball(view, leg.knee, 47)} fill={dot3(leg.front, view.toEye(leg.knee)) > -0.35 ? c.skin : c.skinShade} />
          <path d={outline(view, cloth) + ball(view, leg.hip, 76)} fill={color.suitFar} />
          <path d={shadow(view, cloth)} fill={color.suitFarShade} />
          <path d={patch(view, cloth, {from: 0.9, to: 1, mid: 0, half: 360})} fill={c.accent} />
          <path d={patch(view, cloth, {from: 0.2, to: 0.9, mid: leg.side * 92, half: 8})} fill={color.teal} />
        </g>
      ),
    },
  ];
};

const headPiece = (view: View, pose: RunnerPose): Piece => {
  const {ear, face: fwd, crown, right} = pose.head;
  const rows = (table: Rows, grow = 1, per = 6): Loft =>
    smoothRows(table, per).map(([y = 0, f = 0, b = 0, w = 0]) => ({c: away(away(ear, crown, -y), fwd, ((f - b) / 2) * grow), front: fwd, side: right, f: ((f + b) / 2) * grow, b: ((f + b) / 2) * grow, w: w * grow}));
  const skull = rows(SKULL);
  const cap = rows(CAP);
  const neck = tube(away(pose.chest, pose.axis, -6), away(away(ear, crown, -40), fwd, -24), [62, 51], [70, 50], 8);
  const shaded = (from: number, to: number, mid: number, half: number, fill: string, opacity = 1) => <path d={patch(view, skull, {from, to, mid, half})} fill={fill} opacity={opacity} />;
  // The peak: a curved plate that runs forward from the brow
  const peak = (drop: number, grow = 1): Vec3[] => {
    const at = (turn: number, out: number) => {
      const z = Math.sin(turn * DEG);
      return away(away(away(ear, crown, 40 - drop - 24 * z * z - out * 0.3), fwd, 74 * Math.cos(turn * DEG) + 20 + out * Math.cos(turn * DEG * 0.62)), right, 82 * z * grow);
    };
    const turns = Array.from({length: 17}, (_, i) => lerp(-74, 74, i / 16));
    return [...turns.map((t) => at(t, 70 * Math.cos(t * DEG) ** 0.5)), ...[...turns].reverse().map((t) => at(t, -8))];
  };
  const top = peak(0);
  const under = peak(7);
  const fromBelow = dot3(crown, view.toEye(ear)) < 0.1;
  const plate = (
    <g>
      <path d={pathOf(under.map(view.project))} fill={color.coralDeep} />
      <path d={pathOf(top.map(view.project))} fill={fromBelow ? color.coralDeep : color.coral} />
      <path d={pathOf([...top.slice(0, 17), ...under.slice(0, 17).reverse()].map(view.project))} fill={fromBelow ? color.coral : color.coralDeep} />
    </g>
  );
  const behind = dot3(fwd, view.toEye(ear)) < -0.25;
  return {
    key: 'head',
    at: ear,
    lofts: [skull, cap, neck],
    draw: (
      <g>
        <Solid view={view} loft={neck} base={c.skin} shade={c.skinShade} cut={0.1} />
        <path d={patch(view, neck, {from: 0, to: 0.2, mid: 0, half: 360})} fill={color.coral} />
        {behind ? plate : null}
        <Solid view={view} loft={skull} base={c.skin} shade={c.skinShade} cut={-0.12} />
        {shaded(0.655, 0.685, 0, 22, color.skinFar)}
        {/* Sunglasses, as the rider wears */}
        {shaded(0.27, 0.31, 0, 112, color.ink)}
        {shaded(0.235, 0.4, 0, 68, color.ink)}
        {shaded(0.255, 0.35, 0, 57, color.teal, 0.62)}
        {shaded(0.26, 0.285, 0, 50, color.tealLight, 0.6)}
        <path d={outline(view, cap)} fill={color.coral} />
        <path d={shadow(view, cap, 0.02)} fill={color.coralDeep} opacity={0.5} />
        <path d={patch(view, cap, {from: 0.9, to: 1, mid: 180, half: 126})} fill={color.coralDeep} opacity={0.6} />
        {([1, -1] as const).map((side) => (
          <PrintedWord key={side} view={view} loft={cap} at={0.64} up={0.54} mid={side * 92} size={27} />
        ))}
        {behind ? null : plate}
      </g>
    ),
  };
};

/** Every part of the runner, furthest first. */
const piecesOf = (view: View, pose: RunnerPose, load: number, screen?: WatchScreen): Piece[] => {
  const list = [torsoPiece(view, pose), headPiece(view, pose), ...pose.arms.flatMap((a) => armPieces(view, a, screen)), ...pose.legs.flatMap((l) => legPieces(view, l, load))];
  const depth = (p: Vec3) => dot3(sub3(p, view.eye), view.forward);
  const trunk = depth(list[0]!.at);
  const [hip] = pose.legs;
  const order = (p: Piece) => {
    // The shirt hangs over the top of the shorts, so the body is always drawn after the thighs
    if (p.key.startsWith('thigh')) return Math.max(depth(p.at), trunk + 1);
    // A shin is in front of its own thigh only when it is nearer the camera
    if (p.key.startsWith('lower')) return depth(p.at) < depth(hip.hip) - 60 ? Math.min(depth(p.at), trunk + 0.5) : Math.max(depth(p.at), trunk + 2);
    return depth(p.at);
  };
  // Seen through the runner's own eyes, whatever is behind the lens is left out
  const own = Math.hypot(view.eye.x - pose.head.ear.x, view.eye.y - pose.head.ear.y, view.eye.z - pose.head.ear.z) < 260;
  return list.filter((p) => !own || (p.key !== 'head' && !p.key.startsWith('upper') && depth(p.at) > 120)).sort((a, b) => order(b) - order(a));
};

export type RunnerProps = {
  readonly view: View;
  readonly pose: RunnerPose;
  /** 0 easy to 1 working: how brightly the muscles light */
  readonly load: number;
  /** What the watch shows, when the camera is close enough to read it */
  readonly screen?: WatchScreen;
};

/** The EverydayTri runner seen through a camera, from any angle. */
export const Runner3D: React.FC<RunnerProps> = ({view, pose, load, screen}) => (
  <g>
    {piecesOf(view, pose, load, screen).map((p) => (
      <Fragment key={p.key}>{p.draw}</Fragment>
    ))}
  </g>
);

/** The runner's own shadow, thrown along the ground by the low sun. */
export const RunnerShadow: React.FC<{readonly view: View; readonly pose: RunnerPose; readonly strength?: number; readonly sun?: Vec3}> = ({view, pose, strength = 1, sun = unit3(v3(SUN.x * 0.9, SUN.y, -0.34))}) => {
  const fall = (p: Vec3) => away(p, sun, Math.min(0, (p.y - RUNNER.ground) / -sun.y));
  const cast: View = {...view, project: (p) => view.project(fall(p)), toEye: () => sun};
  const pools = pose.legs.map((l) => {
    const lift = clamp((RUNNER.ground - l.ankle.y - SHOE.height) / 200, 0, 1);
    return {at: v3(l.ankle.x + 62, RUNNER.ground, l.ankle.z), lift};
  });
  return (
    <g fill={color.carbon}>
      <g opacity={0.34 * strength}>
        <path d={piecesOf(view, pose, 0).flatMap((p) => p.lofts.map((l) => outline(cast, l))).join('')} />
      </g>
      {/* Darker where a foot is close to the ground */}
      {pools.flatMap(({at, lift}, i) =>
        [1, 0.76, 0.52].map((s) => (
          <path key={`${i}${s}`} opacity={0.24 * strength * (1 - lift)} d={pathOf(Array.from({length: 28}, (_, n) => view.project(v3(at.x + Math.cos((n / 14) * Math.PI) * 165 * s, at.y, at.z + Math.sin((n / 14) * Math.PI) * 74 * s))))} />
        )),
      )}
    </g>
  );
};
