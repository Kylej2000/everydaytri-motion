import {CylinderGeometry, Group, LatheGeometry, Matrix4, Mesh, TorusGeometry, Vector2, Vector3} from 'three';
import {color} from '../../brand/tokens';
import {BIKE, footPitch, pedalLeg} from '../../motion/cycling';
import {bar, group, hose, many, solid, vec} from '../form/kit';
import {egg, limb, sculpt, strand, type Solid} from '../form/sculpt';
import {along, mix, unit, type V} from '../form/v';
import {paint, type Paint} from '../stage/paint';
import {casting} from '../stage/stage';
import type {Pose} from '../people/pose';

/** Equipment an ordinary beginner might own. Nothing is branded and nothing looks expensive. */
const X: V = [1, 0, 0];
const Y: V = [0, 1, 0];
const Z: V = [0, 0, 1];
const mirror = (v: V, s: number): V => [v[0], v[1], v[2] * s];

export const SHOE_PAINT = {
  upper: {color: '#D9D6CE', with: '#BDBFBC', chalk: 0.5, patch: [0.05, 0.03, 0.05]},
  sole: {color: color.coral, with: '#DE5730', chalk: 0.45, patch: [0.06, 0.02, 0.06]},
  tread: {color: color.panel, chalk: 0.4},
  lace: {color: color.teal, chalk: 0.4},
  lining: {color: '#3E4B54', chalk: 0.5},
} as const satisfies Record<string, Paint>;

/** Where the laces run: from the ankle down to the toes */
const throat = (t: number): V => mix([0.043, 0.0975, 0], [0.119, 0.0785, 0], t);

/** A running shoe, heel to toe along x, standing on y = 0. `side` is 1 for the right foot. */
export const makeShoe = (side: 1 | -1, paints: typeof SHOE_PAINT = SHOE_PAINT, tied = true): Group => {
  const m = (v: V) => mirror(v, side);
  const wide = (by: number) => ({flat: {dir: Z, by}});
  const upper = sculpt([
    limb([-0.038, 0.04, 0], [-0.041, 0.092, 0], 0.037, 0.031, 0.02),
    limb([-0.03, 0.046, 0], m([0.1, 0.042, -0.002]), 0.0385, 0.037, 0.03, wide(1.1)),
    limb([-0.01, 0.072, 0], m([0.1, 0.05, -0.002]), 0.037, 0.029, 0.03),
    limb(m([0.1, 0.042, 0]), m([0.166, 0.037, -0.009]), 0.037, 0.0235, 0.03, wide(1.32)),
    limb([-0.066, 0.092, 0], [-0.07, 0.112, 0], 0.009, 0.007, 0.014, wide(1.9)),
    egg([-0.01, 0.124, 0], [unit([1, -0.28, 0]), 0.053], [Y, 0.05], [Z, 0.0265], 0.008, {carve: true}),
  ], 0.0032, [{at: [0, 0.03, 0], out: [0, -1, 0]}]);
  const lining = sculpt([
    limb([-0.026, 0.06, 0], [0.01, 0.06, 0], 0.024, 0.024, 0.02),
    limb(along(throat(-0.34), [Y, 0.006]), along(throat(0.8), [Y, -0.0035]), 0.0062, 0.0055, 0.01, wide(3.4)),
  ], 0.0032);
  const sole = sculpt([
    limb([-0.046, 0.0265, 0], [0.03, 0.0245, 0], 0.0195, 0.0195, 0.002, wide(2.2)),
    limb([0.03, 0.0245, 0], m([0.112, 0.0235, 0.001]), 0.0195, 0.0185, 0.002, wide(2.35)),
    limb(m([0.112, 0.0235, 0.001]), m([0.174, 0.031, -0.009]), 0.0185, 0.014, 0.002, wide(2.35)),
  ], 0.0032, [{at: [0, 0.0085, 0], out: [0, -1, 0]}]);
  const tread = sculpt([
    limb([-0.044, 0.0135, 0], [0.03, 0.0115, 0], 0.0125, 0.0105, 0.002, wide(3.1)),
    limb([0.03, 0.0115, 0], m([0.11, 0.012, 0.001]), 0.0105, 0.0105, 0.002, wide(3.7)),
    limb(m([0.11, 0.012, 0.001]), m([0.176, 0.021, -0.01]), 0.0105, 0.0085, 0.002, wide(3.4)),
  ], 0.0032, [{at: [0, 0.0005, 0], out: [0, -1, 0]}]);
  const half = (t: number) => 0.0195 + 0.004 * t;
  const arch = (a: number, b: number, lift: number): V[] => [[a, -1], [(a + b) / 2, 0], [b, 1]].map(([t, z]) => along(throat(t!), [Z, z! * half(t!)], [Y, z === 0 ? lift : 0]));
  const rows: Solid[] = [];
  for (let i = 0; i < 5; i++) rows.push(...strand(arch(0.16 + i * 0.19, 0.16 + i * 0.19, 0.0048), 0.0034, 0.002));
  if (tied) rows.push(...bow(0));
  // A soft padded edge where the foot goes in
  const collar = hose(Array.from({length: 16}, (_, i): V => { const a = (i / 16) * Math.PI * 2; const x = -0.014 + 0.05 * Math.cos(a); return [x, 0.1015 - 0.2 * (x + 0.014), 0.0275 * Math.sin(a)]; }), 0.0062, paints.lining, true, 48);
  const shoe = group(collar, solid(upper, paints.upper), solid(lining, paints.lining), solid(sole, paints.sole), solid(tread, paints.tread), solid(sculpt(rows, 0.0022), paints.lace));
  return shoe;
};

/** The knot sits at the top of the throat */
export const KNOT: V = along(throat(0.06), [Y, 0.009]);
/** A bow: two loops and two loose ends. `pull` 0 is relaxed, 1 is drawn out to the hands. `ends` are where the hands hold the loops. */
export const bow = (pull: number, hold?: readonly [V, V]): Solid[] => {
  const out: Solid[] = [limb(along(KNOT, [Z, -0.004]), along(KNOT, [Z, 0.004]), 0.0062, 0.0062, 0.004)];
  ([1, -1] as const).forEach((s, i) => {
    const far = hold?.[i] ?? along(KNOT, [Z, s * 0.046], [X, 0.014], [Y, -0.014]);
    const mid = mix(KNOT, far, 0.55);
    const fat = 0.0125 * (1 - pull * 0.55);
    out.push(
      ...strand([KNOT, along(mid, [X, fat], [Y, 0.006]), far], 0.0028, 0.003),
      ...strand([KNOT, along(mid, [X, -fat], [Y, 0.007]), far], 0.0028, 0.003),
      ...strand([KNOT, along(KNOT, [Z, s * 0.02], [X, 0.026], [Y, -0.004]), along(KNOT, [Z, s * 0.034], [X, 0.05], [Y, -0.026])], 0.0027, 0.003),
    );
  });
  return out;
};

const GLASS: Paint = {color: color.teal, with: '#2F7F88', chalk: 0.2, gloss: 0.9, patch: [0.03, 0.02, 0.03], rim: 1.2};
const RUBBER: Paint = {color: '#2B363E', chalk: 0.35, gloss: 0.15};

/** Where the strap goes round a head, seen from above: x ahead, z to the side, y up. In head space, from the ear. */
const band = (deg: number, tilt: number, out = 0): V => {
  const a = (deg * Math.PI) / 180;
  return [-0.014 + Math.cos(a) * (0.101 + out), 0.03 - Math.cos(a) * tilt, Math.sin(a) * (0.0862 + out)];
};
/** Swimming goggles worn on a head, in head space: x is ahead and y towards the crown */
export const makeWornGoggles = (): Group => {
  const cup = (s: number) => egg([0.083, 0.02, s * 0.0335], [unit([1, 0, s * 0.3]), 0.018], [Y, 0.019], [unit([-0.3 * s, 0, 1]), 0.027], 0.004);
  const lenses = sculpt([cup(1), cup(-1)], 0.0032);
  const frame = sculpt([...[1, -1].map((s) => ({...cup(s), egg: [[unit([1, 0, s * 0.3]), 0.012], [Y, 0.0225], [unit([-0.3 * s, 0, 1]), 0.0305]] as const})), limb([0.102, 0.022, -0.012], [0.102, 0.022, 0.012], 0.004, 0.004, 0.004)], 0.003);
  const strap = (tilt: number) => hose(Array.from({length: 15}, (_, i) => band(42 + (i / 14) * 276, tilt, 0.002)), 0.0048, RUBBER, false, 60);
  return group(solid(lenses, GLASS), solid(frame, RUBBER), strap(0.012), strap(-0.012));
};

/** Goggles lying on a table, lenses up, with the strap in a loose loop */
export const makeGoggles = (): Group => {
  const cup = (s: number, grow = 0, deep = 0.0115): Solid => egg([0, 0.018, s * 0.036], [X, 0.0205 + grow], [Y, deep], [Z, 0.029 + grow], 0.004);
  const lenses = sculpt([cup(1), cup(-1)], 0.0022);
  const seal = sculpt([...[1, -1].flatMap((s) => [limb([-0.004, 0.009, s * 0.036], [0.004, 0.009, s * 0.036], 0.0115, 0.0115, 0.004, {flat: {dir: Z, by: 2.95}}), limb([-0.004, 0.009, s * 0.036], [0.004, 0.009, s * 0.036], 0.0115, 0.0115, 0.004, {flat: {dir: X, by: 2.1}})]), limb([0, 0.02, -0.01], [0, 0.02, 0.01], 0.0042, 0.0042, 0.004)], 0.0022);
  const loop: V[] = [[0.002, 0.012, 0.066], [-0.01, 0.006, 0.088], [-0.055, 0.004, 0.108], [-0.11, 0.004, 0.085], [-0.13, 0.005, 0.02], [-0.108, 0.009, -0.05], [-0.07, 0.004, -0.1], [-0.02, 0.005, -0.09], [0.002, 0.012, -0.066]];
  const loop2 = loop.map((p, i): V => [p[0] + Math.sin(i * 1.7) * 0.008 + 0.006, p[1] + 0.003 + (i > 2 && i < 6 ? 0.006 : 0), p[2] + Math.cos(i * 1.3) * 0.006]);
  return group(solid(lenses, GLASS), solid(seal, RUBBER), hose(loop, 0.0036, RUBBER), hose(loop2, 0.0036, RUBBER));
};

/** Helmet straps from the shell to a buckle under the chin. `open` 1 is undone, hanging apart. */
export const helmetStraps = (open = 0): Solid[] =>
  ([1, -1] as const).flatMap((s) => {
    const chin: V = [0.052, -0.112 + open * 0.012, s * (0.006 + open * 0.03)];
    const split: V = [0.006, -0.042, s * 0.074];
    const flat = {flat: {dir: Z, by: 0.55}};
    return [limb([0.045, 0.052, s * 0.084], split, 0.0052, 0.0052, 0.003, flat), limb([-0.05, 0.04, s * 0.086], split, 0.0052, 0.0052, 0.003, flat), limb(split, along(chin, [Z, s * 0.022], [Y, 0.02]), 0.0055, 0.0055, 0.003), limb(along(chin, [Z, s * 0.022], [Y, 0.02]), chin, 0.0055, 0.0055, 0.003), limb(along(chin, [Z, s * 0.008]), chin, 0.0095, 0.0095, 0.002)];
  });

/** Places something made in head space on a head */
export const wear = (o: Group, p: Pose) => {
  const {ear, face, crown, right} = p.head;
  o.matrixAutoUpdate = false;
  o.matrix = new Matrix4().makeBasis(vec(face), vec(crown), vec(right)).setPosition(new Vector3(...ear));
  o.matrixWorldNeedsUpdate = true;
};

const flip = (p: {x: number; y: number}, z = 0): V => [p.x / 1000, (BIKE.ground - p.y) / 1000, z];

export type Bike = {readonly group: Group; /** Turns the cranks (degrees, 0 at the top) and the wheels (radians) */ readonly turn: (crank: number, wheels: number) => void};
/** A plain road bike, the same size as in the workout films so every rider fits it. Wheels roll along x. */
export const makeBike = (frame: Paint = {color: '#2F7C85', with: color.tealDeep, chalk: 0.35, gloss: 0.35, patch: [0.5, 0.4, 0.4]}): Bike => {
  const metal: Paint = {color: '#8B979D', with: '#6E7B83', chalk: 0.25, gloss: 0.5};
  const black: Paint = {color: '#20292F', chalk: 0.4, gloss: 0.12};
  const [rear, front] = [flip(BIKE.rearHub), flip(BIKE.frontHub)];
  const bb: V = [0, BIKE.ground / 1000, 0];
  const seat: V = flip({x: -116, y: -512});
  const headTop = flip({x: 402, y: -590});
  const headLow = flip({x: 448, y: -462});
  const paintFrame = paint(frame);
  const body = group(
    bar(bb, along(headLow, [Y, 0.02]), 0.021, paintFrame, 0.019),
    bar(bb, seat, 0.017, paintFrame),
    bar(along(seat, [Y, -0.03], [X, 0.008]), along(headTop, [Y, -0.02]), 0.0155, paintFrame),
    bar(headLow, headTop, 0.021, paintFrame),
    ...[1, -1].flatMap((s) => [bar([0, bb[1], s * 0.03], [rear[0], rear[1], s * 0.062], 0.0095, paintFrame), bar(along(seat, [Y, -0.03], [Z, s * 0.014]), [rear[0], rear[1], s * 0.062], 0.0075, paintFrame)]),
    bar(seat, flip({x: -150, y: -672}), 0.0125, metal),
    bar([0, bb[1], -0.036], [0, bb[1], 0.036], 0.022, metal),
  );
  const saddle = flip({x: -158, y: -680});
  body.add(solid(sculpt([limb(along(saddle, [X, -0.11], [Y, 0.012]), along(saddle, [X, -0.03]), 0.026, 0.022, 0.03, {flat: {dir: Z, by: 2.7}}), limb(along(saddle, [X, -0.05]), along(saddle, [X, 0.14], [Y, -0.004]), 0.022, 0.014, 0.05, {flat: {dir: Z, by: 1.3}})], 0.006), black));
  // Bottle on the down tube
  const dt = unit([headLow[0], headLow[1] + 0.02 - bb[1], 0]);
  const up = unit([-dt[1], dt[0], 0]);
  const b0 = along(bb, [dt, 0.15], [up, 0.06]);
  body.add(bar(b0, along(b0, [dt, 0.15]), 0.036, {color: '#DAD8D1', with: '#C2C4C2', chalk: 0.4}), bar(along(b0, [dt, 0.15]), along(b0, [dt, 0.185]), 0.03, {color: color.coral, chalk: 0.4}, 0.017));

  const steerer = new Group();
  const stem = along(headTop, [Y, 0.026], [X, -0.007]);
  const clamp: V = flip({x: 498, y: -626});
  const hood: V = flip({x: 548, y: -662});
  steerer.add(
    bar(headTop, stem, 0.016, black), bar(stem, clamp, 0.016, black),
    ...[1, -1].map((s) => bar([headLow[0] + 0.012, headLow[1], s * 0.05], [front[0], front[1], s * 0.05], 0.0135, paintFrame, 0.009)),
    bar([headLow[0] + 0.012, headLow[1], -0.05], [headLow[0] + 0.012, headLow[1], 0.05], 0.014, paintFrame),
    hose([[clamp[0], clamp[1], -0.2], [clamp[0], clamp[1], 0], [clamp[0], clamp[1], 0.2]], 0.0155, black),
    ...[1, -1].map((s) => hose([[clamp[0], clamp[1], s * 0.18], [clamp[0] + 0.02, clamp[1], s * 0.208], [hood[0] - 0.01, hood[1] - 0.035, s * 0.21], [hood[0] + 0.032, hood[1] - 0.09, s * 0.212], [hood[0] - 0.005, hood[1] - 0.155, s * 0.214], [hood[0] - 0.1, hood[1] - 0.165, s * 0.216]], 0.0155, black)),
    ...[1, -1].map((s) => solid(sculpt([limb([hood[0] - 0.02, hood[1] - 0.032, s * 0.21], [hood[0] + 0.05, hood[1] - 0.012, s * 0.208], 0.0165, 0.017, 0.02), limb([hood[0] + 0.05, hood[1] - 0.012, s * 0.208], [hood[0] + 0.062, hood[1] + 0.018, s * 0.206], 0.016, 0.011, 0.02), limb([hood[0] + 0.052, hood[1] - 0.02, s * 0.212], [hood[0] + 0.06, hood[1] - 0.11, s * 0.216], 0.006, 0.005, 0.004)], 0.005), black)),
  );

  const makeWheel = () => {
    const r = BIKE.wheel / 1000;
    const w = new Group();
    w.add(casting(new Mesh(new TorusGeometry(r - 0.013, 0.0135, 12, 72), paint(black))));
    w.add(casting(new Mesh(new TorusGeometry(r - 0.034, 0.0105, 8, 72), paint({...metal, color: '#4E5A62', with: '#3D484F'}))));
    w.add(bar([0, 0, -0.045], [0, 0, 0.045], 0.017, metal));
    const spokes = many(new CylinderGeometry(0.0013, 0.0013, 1, 5), {color: '#AEB7BB', chalk: 0.1, gloss: 0.4}, 24, () => ({at: [0, 0, 0]}));
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const b = a + (i % 4 < 2 ? 1 : -1) * 0.9;
      const s = i % 2 ? 1 : -1;
      const p: V = [Math.cos(b) * 0.018, Math.sin(b) * 0.018, s * 0.032];
      const q: V = [Math.cos(a) * (r - 0.04), Math.sin(a) * (r - 0.04), 0];
      const d = new Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
      const t = bar(p, q, 0.001, {color: '#000000'});
      spokes.setMatrixAt(i, new Matrix4().compose(t.position, t.quaternion, new Vector3(1, d.length(), 1)));
    }
    w.add(spokes);
    return w;
  };
  const back = makeWheel();
  back.position.set(...rear);
  const lead = makeWheel();
  lead.position.set(...front);
  steerer.add(lead);
  const cassette = solid(new CylinderGeometry(0.045, 0.03, 0.03, 30).rotateX(Math.PI / 2), metal);
  cassette.position.set(rear[0], rear[1], 0.05);

  const cranks = new Group();
  cranks.position.set(...bb);
  const ring = casting(new Mesh(new TorusGeometry(0.096, 0.0042, 8, 56), paint({...black, gloss: 0.3})));
  ring.position.z = 0.046;
  const arm = BIKE.crank / 1000;
  cranks.add(ring, ...[0, 1, 2, 3, 4].map((i) => bar([0, 0, 0.046], [Math.cos(i * 1.2566) * 0.094, Math.sin(i * 1.2566) * 0.094, 0.046], 0.0075, black)), bar([0, 0, 0.066], [0, arm, 0.074], 0.0135, black, 0.0105), bar([0, 0, -0.066], [0, -arm, -0.074], 0.0135, black, 0.0105));
  const pedals = [1, -1].map((s) => {
    const p = group(bar([-0.045, 0, 0], [0.045, 0, 0], 0.0085, black), bar([0, 0, -0.045 * s], [0, 0, 0.04], 0.0085, black));
    p.scale.set(1, 1, 1);
    return p;
  });
  const top = 0.096;
  const c = 0.046;
  const chain = hose([[0, bb[1] + top, c], [rear[0], rear[1] + 0.04, c + 0.004], [rear[0] - 0.04, rear[1], c + 0.004], [rear[0] + 0.005, rear[1] - 0.045, c + 0.004], [rear[0] + 0.03, rear[1] - 0.12, c + 0.004], [0, bb[1] - top, c]], 0.0032, {...metal, color: '#59656C', with: '#414C53'}, false, 50);
  const all = group(body, steerer, back, cassette, cranks, chain, ...pedals);
  return {
    group: all,
    turn: (crank, wheels) => {
      cranks.rotation.z = (-crank * Math.PI) / 180;
      back.rotation.z = lead.rotation.z = -wheels;
      pedals.forEach((p, i) => {
        const deg = crank + i * 180;
        const at = pedalLeg(deg).pedal;
        p.position.set(...flip(at, i ? -0.122 : 0.122));
        p.rotation.z = (-footPitch(deg) * Math.PI) / 180;
      });
    },
  };
};

/** A mug, and a drinking glass shape made on a wheel: pairs of radius and height */
export const turned = (profile: readonly (readonly [number, number])[], p: Paint): Mesh => solid(new LatheGeometry(profile.map(([r, h]) => new Vector2(r, h)), 40), {bothSides: true, ...p});
