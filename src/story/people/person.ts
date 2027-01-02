import {Group, Mesh, type ShaderMaterial} from 'three';
import {Sculpture, egg, limb, swell, type Solid} from '../form/sculpt';
import {along, cross, len, mix, mul, square, sub, unit, type V} from '../form/v';
import {paint, type Paint} from '../stage/paint';
import {casting} from '../stage/stage';
import type {Arm, Leg, Pose} from './pose';

/**
 * Everyday people. Bodies are sculpted, clothes are separate sculptures over
 * them, and size and shape differ from person to person. Faces are never drawn:
 * we see people from behind, against the light, or close on their hands.
 */
export type Look = {
  /** Fullness of the body: 0 is slight, 0.5 ordinary, 1 is large */
  readonly heft: number;
  /** Wider hips and narrower shoulders, 0-1 */
  readonly curve: number;
  readonly skin: Paint;
  readonly hair: {readonly style: 'short' | 'bun' | 'tail' | 'bald' | 'cap' | 'helmet'; readonly paint: Paint};
  readonly top: {readonly paint: Paint; readonly sleeve: 'none' | 'short' | 'long'; /** How loose it hangs, and how far below the hips it ends, in metres */ readonly loose?: number; readonly hem?: number} | null;
  readonly bottom: {readonly paint: Paint; readonly leg: 'shorts' | 'long' | 'brief'; readonly loose?: number};
  readonly shoes: {readonly upper: Paint; readonly sole: Paint} | null;
  readonly socks?: Paint;
  /** Feet are inside something drawn separately */
  readonly noFeet?: boolean;
  /** The head and hair are drawn separately, for someone with a face */
  readonly noHead?: boolean;
  /** Something worn over the top and open down the front, as wide as `open` in metres */
  readonly over?: {readonly paint: Paint; readonly loose: number; readonly hem: number; readonly open: number};
};

/** The parts of a look that shape a body, without its clothes */
export type Build = Pick<Look, 'heft' | 'curve'>;

export const arm = (a: Arm, look: Build, detail: boolean): Solid[] => {
  const fat = look.heft;
  const k = 0.97 + fat * 0.34 - look.curve * 0.13;
  const fore = unit(sub(a.wrist, a.elbow));
  const upper = unit(sub(a.elbow, a.shoulder));
  const back = unit(cross(a.palm, a.fingers));
  const out: Solid[] = [
    limb(a.shoulder, a.elbow, 0.05 * k, 0.037 * k, 0.05),
    limb(along(a.shoulder, [upper, 0.07]), along(a.shoulder, [upper, 0.19]), 0.044 * k, 0.043 * k, 0.04),
    limb(a.elbow, a.wrist, 0.038 * k, 0.0245 * (1 + fat * 0.15), 0.03),
    limb(along(a.elbow, [fore, 0.035]), along(a.elbow, [fore, 0.11]), 0.0385 * k, 0.032 * k, 0.03),
  ];
  const palmAt = along(a.wrist, [a.fingers, 0.045]);
  out.push(egg(palmAt, [a.fingers, 0.052], [back, 0.04], [a.palm, 0.0185], 0.018));
  // Fingers fold at the knuckles; the thumb crosses in front of them
  const c = a.curl;
  const pinch = a.pinch ?? 0;
  const thumbSide = a.side; // towards the thumb along `back`
  if (!detail) {
    const bend = c * 1.9;
    const d1 = unit(along([0, 0, 0], [a.fingers, Math.cos(bend * 0.55)], [a.palm, Math.sin(bend * 0.55)]));
    const d2 = unit(along([0, 0, 0], [a.fingers, Math.cos(bend * 1.5)], [a.palm, Math.sin(bend * 1.5)]));
    const k0 = along(a.wrist, [a.fingers, 0.085]);
    const k1 = along(k0, [d1, 0.04]);
    out.push({...limb(k0, k1, 0.0185, 0.0165, 0.02, {flat: {dir: back, by: 1.9}})}, {...limb(k1, along(k1, [d2, 0.036]), 0.016, 0.012, 0.01, {flat: {dir: back, by: 1.8}})});
  } else {
    [0, 1, 2, 3].forEach((i) => {
      const spread = (1.5 - i) * 0.0195 * thumbSide;
      const bend = Math.min(1, c * (0.8 + i * 0.12) + (i === 0 ? pinch * 0.15 : pinch * 0.35)) * 1.75;
      const dir = (t: number) => unit(along([0, 0, 0], [a.fingers, Math.cos(t)], [a.palm, Math.sin(t)], [back, (1.5 - i) * 0.05 * thumbSide * (1 - c)]));
      const l = [0.045, 0.05, 0.046, 0.036][i]!;
      const p0 = along(a.wrist, [a.fingers, 0.082 - Math.abs(i - 1) * 0.004], [back, spread]);
      const p1 = along(p0, [dir(bend * 0.55), l]);
      const p2 = along(p1, [dir(bend * 1.25), l * 0.66]);
      const p3 = along(p2, [dir(bend * 1.75), l * 0.5]);
      out.push(limb(p0, p1, 0.0105, 0.0095, 0.008), limb(p1, p2, 0.0095, 0.0085, 0.004), limb(p2, p3, 0.0085, 0.007, 0.004));
    });
  }
  const t0 = along(a.wrist, [a.fingers, 0.02], [back, 0.026 * thumbSide], [a.palm, 0.006]);
  const t1 = along(t0, [unit(along([0, 0, 0], [a.fingers, 0.75], [back, 0.55 * thumbSide], [a.palm, 0.35 + pinch * 0.4])), 0.045]);
  const t2 = along(t1, [unit(along([0, 0, 0], [a.fingers, 0.9], [back, (0.15 - pinch * 0.35) * thumbSide], [a.palm, 0.25 + c * 0.5 + pinch * 0.4])), 0.036]);
  out.push(limb(t0, t1, 0.0145, 0.0115, 0.014), limb(t1, t2, 0.0115, 0.009, 0.006));
  return out;
};

export const legSolids = (l: Leg, look: Build): Solid[] => {
  const f = look.heft;
  const k = 0.94 + f * 0.3 + look.curve * 0.06;
  const shin = unit(sub(l.ankle, l.knee));
  const thigh = unit(sub(l.knee, l.hip));
  // A bent knee shows which way the leg faces better than the hips do
  const bow = sub(l.knee, mix(l.hip, l.ankle, 0.5));
  const ahead = unit(mix(l.front, unit(bow), Math.min(1, len(bow) / 0.08)));
  const [up, down] = [square(ahead, thigh), square(ahead, shin)];
  return [
    limb(along(l.hip, [thigh, 0.03]), l.knee, 0.084 * k, 0.05 * (1 + f * 0.16), 0.06),
    limb(along(l.hip, [thigh, 0.12], [up, 0.012]), along(l.knee, [thigh, -0.1], [up, 0.01]), 0.07 * k, 0.05 * k, 0.05),
    limb(l.knee, l.ankle, 0.046 * (1 + f * 0.14), 0.031 * (1 + f * 0.12), 0.03),
    egg(along(l.knee, [shin, 0.125], [down, -0.018]), [shin, 0.12], [down, 0.043 * (1 + f * 0.22)], [unit(cross(shin, down)), 0.046 * (1 + f * 0.24)], 0.05),
  ];
};

/** Foot and shoe from the ankle joint, 78 mm above the sole */
export const footSolids = (l: Leg, grow = 0): {upper: Solid[]; sole: Solid[]} => {
  const side = unit(cross(l.toe, l.top));
  const q = (x: number, y: number, z = 0): V => along(l.ankle, [l.toe, x], [l.top, y], [side, z]);
  const b = (l.bend * Math.PI) / 180;
  const ball = q(0.115, -0.062);
  const tipWay = unit(along([0, 0, 0], [l.toe, Math.cos(b)], [l.top, Math.sin(b)]));
  const wide = {flat: {dir: side, by: 1.18}};
  return {
    upper: [
      limb(q(-0.028, 0.012), q(-0.03, -0.045), 0.037 + grow, 0.036 + grow, 0.02),
      limb(q(-0.02, -0.032), q(0.1, -0.044), 0.038 + grow, 0.033 + grow, 0.03, wide),
      limb(q(0.01, 0.0), q(0.095, -0.036), 0.033 + grow, 0.027 + grow, 0.03),
      limb(ball, along(ball, [tipWay, 0.062]), 0.033 + grow, 0.022 + grow, 0.03, {flat: {dir: side, by: 1.35}}),
    ],
    sole: [
      limb(q(-0.045, -0.064), q(0.02, -0.066), 0.0225, 0.021, 0.02, {flat: {dir: side, by: 1.75}}),
      limb(q(0.02, -0.066), q(0.115, -0.066), 0.021, 0.019, 0.02, {flat: {dir: side, by: 2.05}}),
      limb(q(0.115, -0.066), along(q(0.115, -0.066), [tipWay, 0.066]), 0.019, 0.013, 0.02, {flat: {dir: side, by: 2.1}}),
    ],
  };
};

export const torso = (p: Pose, look: Build): Solid[] => {
  const f = look.heft;
  const c = look.curve;
  const {low, high, axis} = p;
  const mid = {belly: unit(mix(low.belly, high.belly, 0.5)), right: unit(mix(low.right, high.right, 0.5))};
  const s = (t: number, ahead = 0): V => along(p.hips, [axis, t], [mix(low.belly, high.belly, t / 0.5), ahead]);
  return [
    egg(s(0.01, -0.004), [low.right, 0.152 + 0.05 * f + 0.022 * c], [axis, 0.125], [low.belly, 0.103 + 0.055 * f], 0.05),
    egg(s(0.15, 0.006 + 0.035 * f), [mid.right, 0.13 + 0.07 * f - 0.024 * c], [axis, 0.15], [mid.belly, 0.092 + 0.085 * f], 0.07),
    egg(s(0.335, 0.004), [high.right, 0.152 + 0.04 * f - 0.016 * c], [axis, 0.175], [high.belly, 0.108 + 0.045 * f], 0.08),
    ...(c > 0.3 ? ([1, -1] as const).map((e) => egg(s(0.345, 0.075 + 0.02 * f), [high.right, 0.062], [axis, 0.056], [high.belly, 0.055], 0.05, {a: along(s(0.345, 0.075 + 0.02 * f), [high.right, e * 0.066]), b: along(s(0.345, 0.075 + 0.02 * f), [high.right, e * 0.066])})) : []),
    // Shoulders slope down from the neck
    ...p.arms.map((a) => limb(along(p.chest, [axis, -0.022], [high.belly, -0.008], [high.right, a.side * 0.04]), along(a.shoulder, [axis, -0.008], [high.right, a.side * -0.012]), 0.052 + 0.008 * f, 0.044 + 0.008 * f, 0.06)),
    // Seat and hips
    ...p.legs.map((l) => egg(along(l.hip, [low.belly, -0.045 - 0.014 * f], [axis, -0.012]), [low.right, 0.082 + 0.022 * f], [axis, 0.098], [low.belly, 0.066 + 0.006 * c + 0.02 * f], 0.05)),
    // Shoulder caps
    ...p.arms.map((a) => limb(along(a.shoulder, [axis, -0.012], [high.right, a.side * -0.006]), along(a.shoulder, [unit(sub(a.elbow, a.shoulder)), 0.055]), 0.05 + 0.01 * f, 0.047 + 0.01 * f, 0.05)),
  ];
};

export const neckAndHead = (p: Pose, look: Build): Solid[] => {
  const {ear, face, crown, right} = p.head;
  const h = (x: number, y: number, z = 0): V => along(ear, [face, x], [crown, y], [right, z]);
  const f = look.heft;
  return [
    limb(along(p.chest, [p.axis, -0.045], [p.high.belly, -0.012]), along(p.chest, [p.axis, 0.028], [p.high.belly, -0.004]), 0.085, 0.06 + 0.008 * f, 0.07, {flat: {dir: p.high.right, by: 1.2}}),
    limb(along(p.chest, [p.axis, 0.0], [p.high.belly, -0.002]), h(-0.012, -0.045), 0.056 + 0.009 * f, 0.05 + 0.007 * f, 0.05),
    egg(h(-0.012, 0.04), [face, 0.097], [crown, 0.088], [right, 0.075], 0.03),
    egg(h(0.034, -0.022), [face, 0.06], [crown, 0.088], [right, 0.06 + 0.006 * f], 0.035),
    limb(h(0.05, -0.088), h(0.072, -0.085), 0.026 + 0.006 * f, 0.02, 0.03),
    limb(h(0.088, 0.022), h(0.107, -0.012), 0.008, 0.0125, 0.014),
    limb(h(0.086, -0.042), h(0.09, -0.05), 0.013, 0.013, 0.014),
    limb(h(0.084, 0.038), h(0.08, 0.05), 0.014, 0.016, 0.02),
    ...([1, -1] as const).map((s) => egg(h(0.0, -0.002, s * 0.076), [unit(along([0, 0, 0], [face, 0.9], [crown, 0.25])), 0.018], [crown, 0.031], [right, 0.01], 0.008)),
  ];
};

export const hairSolids = (p: Pick<Pose, 'head'>, look: Pick<Look, 'hair'>): {solids: Solid[]; cuts: {at: V; out: V}[]} => {
  const {ear, face, crown, right} = p.head;
  const h = (x: number, y: number, z = 0): V => along(ear, [face, x], [crown, y], [right, z]);
  const way = (x: number, y: number): V => unit(along([0, 0, 0], [face, x], [crown, y]));
  const cap = egg(h(-0.018, 0.046), [face, 0.106], [crown, 0.096], [right, 0.085], 0.02);
  const nape = egg(h(-0.055, -0.01), [face, 0.055], [crown, 0.07], [right, 0.066], 0.03);
  // Hair stops at the hairline: in front of the ears and above the brow
  const line = {at: h(0.052, 0.05), out: way(0.86, -0.5)};
  switch (look.hair.style) {
    case 'bun':
      return {solids: [cap, nape, egg(h(-0.085, 0.142), [way(0.75, -0.66), 0.043], [way(0.66, 0.75), 0.037], [right, 0.045], 0.014)], cuts: [line]};
    case 'tail':
      return {solids: [cap, nape, limb(h(-0.1, 0.06), h(-0.15, 0.02), 0.022, 0.03, 0.02), limb(h(-0.15, 0.02), h(-0.158, -0.1), 0.031, 0.02, 0.02), limb(h(-0.158, -0.1), h(-0.146, -0.155), 0.02, 0.006, 0.02)], cuts: [line]};
    case 'cap':
      return {solids: [egg(h(-0.01, 0.04), [face, 0.105], [crown, 0.095], [right, 0.083], 0.02)], cuts: [{at: h(0.03, 0.022), out: way(0.3, -0.95)}]};
    case 'helmet': {
      const shell = egg(h(-0.022, 0.066), [way(0.985, 0.17), 0.146], [way(-0.17, 0.985), 0.094], [right, 0.1], 0.02);
      const vents = ([-0.046, 0, 0.046] as const).map((z) => limb(h(0.1, 0.168 - Math.abs(z) * 0.3, z), h(-0.13, 0.165 - Math.abs(z) * 0.3, z * 1.1), 0.0125, 0.0155, 0.006, {carve: true}));
      const sides = ([1, -1] as const).map((s) => limb(h(0.06, 0.1, s * 0.097), h(-0.1, 0.09, s * 0.094), 0.011, 0.014, 0.006, {carve: true}));
      return {solids: [shell, ...vents, ...sides], cuts: [{at: h(-0.02, 0.034), out: way(0.07, -0.99)}]};
    }
    case 'bald':
      return {solids: [], cuts: []};
    default:
      return {solids: [cap, nape], cuts: [line]};
  }
};

export type Person = {
  readonly group: Group;
  /** Moves the whole person to a pose. `cell` is the detail in metres: 0.014 for a full figure, 0.005 for close-ups. */
  readonly pose: (p: Pose, cell?: number) => void;
  readonly paints: Readonly<Record<'skin' | 'top' | 'bottom' | 'hair' | 'upper' | 'sole' | 'socks', ShaderMaterial | undefined>>;
};

export const makePerson = (look: Look): Person => {
  const group = new Group();
  const add = (p: Paint | null | undefined) => {
    if (!p) return null;
    const form = new Sculpture();
    const material = paint(p);
    const mesh = new Mesh(form.geometry, material);
    mesh.frustumCulled = false;
    group.add(mesh);
    return {form, material, mesh};
  };
  const skin = add(look.skin)!;
  const top = add(look.top?.paint);
  const bottom = add(look.bottom.paint);
  const hair = look.hair.style === 'bald' ? null : add(look.hair.paint);
  const upper = add(look.shoes?.upper);
  const sole = add(look.shoes?.sole);
  const socks = add(look.socks);
  const over = add(look.over?.paint);
  casting(group);

  const pose = (given: Pose, cell = 0.014) => {
    // Narrower shoulders for some: the upper arm moves in, the hand stays where it was
    const inward = look.curve * 0.021;
    const p: Pose = {...given, arms: given.arms.map((a) => ({...a, shoulder: along(a.shoulder, [given.high.right, -a.side * inward]), elbow: along(a.elbow, [given.high.right, -a.side * inward * 0.5])})) as unknown as Pose['arms']};
    const detail = cell < 0.009;
    const body = torso(p, look);
    const legs = p.legs.map((l) => legSolids(l, look));
    const arms = p.arms.map((a) => arm(a, look, detail));
    const feet = p.legs.map((l) => footSolids(l, look.shoes ? 0.003 : -0.004));
    const bare = look.shoes || look.noFeet ? [] : feet.flatMap((f) => f.upper);
    skin.form.shape([...body, ...(look.noHead ? neckAndHead(p, look).slice(0, 2).map((s, i) => (i ? {...s, ra: s.ra * 0.88, rb: s.rb * 0.8} : s)) : neckAndHead(p, look)), ...arms.flat(), ...legs.flat(), ...bare], cell);

    if (top && look.top) {
      const {sleeve, loose = 0.3} = look.top;
      const ease = 0.005 + loose * 0.01;
      const sleeves = p.arms.flatMap((a, i): Solid[] => {
        if (sleeve === 'none') return [];
        const down = unit(sub(a.elbow, a.shoulder));
        if (sleeve === 'long') return [...arms[i]!.slice(0, 4).map((s, j) => (j === 2 ? {...swell(s, ease), cut: {at: along(a.wrist, [unit(sub(a.wrist, a.elbow)), -0.012]), out: unit(sub(a.wrist, a.elbow))}} : swell(s, ease)))];
        const hem = along(a.shoulder, [down, 0.175]);
        return [limb(along(a.shoulder, [down, 0.01]), along(a.shoulder, [down, 0.22]), 0.047 + ease + look.heft * 0.014, 0.05 + ease * 1.8 + look.heft * 0.014, 0.05, {cut: {at: hem, out: down}})];
      });
      // Cloth hangs straight from the widest part instead of following the waist
      const drape = limb(along(p.hips, [p.axis, 0.28]), along(p.hips, [p.axis, -0.03], [p.low.belly, 0.004]), 0.1 + 0.05 * look.heft - 0.01 * look.curve, 0.104 + 0.05 * look.heft + loose * 0.012, 0.06, {flat: {dir: unit(mix(p.low.right, p.high.right, 0.5)), by: 1.32}});
      const neck = limb(along(p.chest, [p.axis, 0.03], [p.high.belly, 0.03]), along(p.chest, [p.axis, 0.13], [p.high.belly, 0.04]), (look.noHead ? 0.064 : 0.073) + 0.008 * look.heft, look.noHead ? 0.086 : 0.095, look.noHead ? 0.014 : 0.006, {carve: true});
      // The shirt always falls outside whatever is worn below it, whichever way the legs go
      const under = 0.008 + 0.003 * loose + (look.bottom.loose ?? 0.3) * 0.012;
      const over = look.bottom.leg === 'brief' ? [] : [...body.slice(-4, -2).map((s) => swell(s, under)), ...p.legs.map((l, i) => limb(legs[i]![0]!.a, along(l.hip, [unit(sub(l.knee, l.hip)), 0.13]), legs[i]![0]!.ra + under, legs[i]![0]!.ra + under, 0.05))];
      const trunk = [...body.map((s) => swell(s, ease)), ...over, drape, swell(neckAndHead(p, look)[0]!, 0.006)];
      const hemAt = along(p.hips, [p.axis, -(look.top.hem ?? (sleeve === 'none' ? 0.05 : 0.1))]);
      top.form.shape([...trunk.map((s) => ({...s, cut: {at: hemAt, out: mul(p.axis, -1)}})), ...sleeves, neck], cell);
    }
    if (over && look.over) {
      const {loose, hem, open} = look.over;
      const ease = 0.013 + loose * 0.01;
      const front = unit(mix(p.low.belly, p.high.belly, 0.6));
      const sleeves = arms.flatMap((a, i) => { const fore = unit(sub(p.arms[i]!.wrist, p.arms[i]!.elbow)); return a.slice(0, 4).map((s, j) => (j === 2 ? {...swell(s, ease + 0.002), cut: {at: along(p.arms[i]!.wrist, [fore, -0.018]), out: fore}} : swell(s, ease)))});
      const drape = limb(along(p.hips, [p.axis, 0.28]), along(p.hips, [p.axis, -0.05], [p.low.belly, 0.004]), 0.108 + 0.05 * look.heft, 0.114 + 0.05 * look.heft + loose * 0.014, 0.06, {flat: {dir: unit(mix(p.low.right, p.high.right, 0.5)), by: 1.34}});
      const hips = body.slice(-4, -2).map((s) => swell(s, ease + 0.006));
      const down = (k: number, out: number) => along(mix(p.chest, p.hips, k), [front, out]);
      const gap = [limb(down(-0.16, 0.06), down(0.3, 0.165), open * 0.7, open * 0.8, 0.006, {carve: true}), limb(down(0.3, 0.165), down(0.75, 0.155), open * 0.8, open, 0.006, {carve: true}), limb(down(0.75, 0.155), down(1.4, 0.15), open, open * 1.4, 0.006, {carve: true}), limb(along(p.chest, [p.axis, 0.02], [front, 0.02]), along(p.chest, [p.axis, 0.14], [front, 0.03]), 0.072, 0.1, 0.01, {carve: true})];
      over.form.shape([...[...body.map((s) => swell(s, ease)), ...hips, drape, swell(neckAndHead(p, look)[0]!, 0.012)].map((s) => ({...s, cut: {at: along(p.hips, [p.axis, -hem]), out: mul(p.axis, -1)}})), ...sleeves, ...gap], cell);
    }
    if (bottom) {
      const {leg, loose = 0.3} = look.bottom;
      const ease = 0.005 + loose * 0.015;
      const waist = {at: along(p.hips, [p.axis, 0.085]), out: p.axis};
      const seat = [body[0]!, body[1]!, ...body.filter((_, i) => i >= body.length - 4 && i < body.length - 2)].map((s) => ({...swell(s, ease * 0.8), cut: waist}));
      const cloth = p.legs.flatMap((l, i): Solid[] => {
        const thigh = unit(sub(l.knee, l.hip));
        const shin = unit(sub(l.ankle, l.knee));
        if (leg === 'brief') return [{...swell(legs[i]![0]!, 0.004), cut: {at: along(l.hip, [thigh, 0.075]), out: thigh}}];
        if (leg === 'long') return [swell(legs[i]![0]!, ease), swell(legs[i]![1]!, ease), {...swell(legs[i]![2]!, ease), cut: {at: along(l.ankle, [shin, -0.02]), out: shin}}, swell(legs[i]![3]!, ease * 0.7)];
        const hem = along(l.hip, [thigh, 0.235]);
        const r = legs[i]![0]!;
        return [limb(r.a, along(l.hip, [thigh, 0.3]), r.ra + ease, r.ra * 0.86 + ease * 1.5, 0.05, {cut: {at: hem, out: thigh}})];
      });
      bottom.form.shape([...seat, ...cloth], cell);
    }
    if (hair) {
      const {solids, cuts} = hairSolids(p, look);
      hair.form.shape(solids, Math.min(cell, 0.009), cuts);
    }
    if (upper) upper.form.shape(feet.flatMap((f) => f.upper), Math.min(cell, 0.01));
    if (sole) sole.form.shape(feet.flatMap((f) => f.sole), Math.min(cell, 0.009));
    if (socks) socks.form.shape(p.legs.map((l) => limb(along(l.ankle, [unit(sub(l.knee, l.ankle)), 0.005]), along(l.ankle, [unit(sub(l.knee, l.ankle)), 0.1]), 0.036, 0.04, 0.01, {cut: {at: along(l.ankle, [unit(sub(l.knee, l.ankle)), 0.085]), out: unit(sub(l.knee, l.ankle))}})), Math.min(cell, 0.01));
  };
  return {group, pose, paints: {skin: skin.material, top: top?.material, bottom: bottom?.material, hair: hair?.material, upper: upper?.material, sole: sole?.material, socks: socks?.material}};
};
