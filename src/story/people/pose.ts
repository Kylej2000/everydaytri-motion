import {BIKE} from '../../motion/cycling';
import type {Gait} from '../../motion/gait';
import {DEG, clamp, lerp} from '../../motion/vec';
import {riderPose} from '../../space/riderPose';
import {runnerPose} from '../../space/runnerPose';
import {crawl} from '../../space/swimmerPose';
import type {Vec3} from '../../space/space';
import {add, along, cross, dot, len, mix, mul, square, sub, unit, type V} from '../form/v';

/** A hand: where the wrist is, which way the fingers and palm face, and how closed it is (0 flat, 1 fist) */
export type Arm = {readonly side: 1 | -1; readonly shoulder: V; readonly elbow: V; readonly wrist: V; readonly fingers: V; readonly palm: V; readonly curl: number; readonly pinch?: number};
export type Leg = {readonly side: 1 | -1; readonly hip: V; readonly knee: V; readonly ankle: V; /** The way the kneecap faces */ readonly front: V; /** The way the foot points, and the top of the foot */ readonly toe: V; readonly top: V; readonly bend: number};
/** One moment of a person, in metres with y up. `right` is their own right. */
export type Pose = {
  readonly hips: V;
  readonly chest: V;
  readonly axis: V;
  readonly low: {readonly belly: V; readonly right: V};
  readonly high: {readonly belly: V; readonly right: V};
  readonly head: {readonly ear: V; readonly face: V; readonly crown: V; readonly right: V};
  readonly arms: readonly [Arm, Arm];
  readonly legs: readonly [Leg, Leg];
};

const GROUND = BIKE.ground;
/** From the workout films' millimetres, y down, to metres, y up, with the ground at 0 */
const at = (p: Vec3): V => [p.x / 1000, (GROUND - p.y) / 1000, p.z / 1000];
const way = (p: Vec3): V => unit([p.x, -p.y, p.z]);

/** Someone walking or running, from the solved gaits */
export const gaitPose = (g: Gait, phase: number): Pose => {
  const p = runnerPose(g, phase);
  const f = (t: number) => ({belly: way(p.frame(t).belly), right: way(p.frame(t).right)});
  return {
    hips: at(p.hips), chest: at(p.chest), axis: way(p.axis), low: f(0), high: f(1),
    head: {ear: at(p.head.ear), face: way(p.head.face), crown: way(p.head.crown), right: way(p.head.right)},
    arms: p.arms.map((a): Arm => ({side: a.side, shoulder: at(a.shoulder), elbow: at(a.elbow), wrist: at(a.wrist), fingers: way(a.fingers), palm: way(a.palm), curl: 0.62})) as unknown as [Arm, Arm],
    legs: p.legs.map((l): Leg => {
      const [c, s] = [Math.cos(l.pitch * DEG), Math.sin(l.pitch * DEG)];
      const h = way(l.heading);
      return {side: l.side, hip: at(l.hip), knee: at(l.knee), ankle: at(l.ankle), front: way(l.front), toe: [h[0] * c, -s, h[2] * c], top: [h[0] * s, c, h[2] * s], bend: l.bend};
    }) as unknown as [Leg, Leg],
  };
};

/** Someone riding, hands on the hoods, from the solved pedal stroke */
export const ridePose = (crank: number, load: number): Pose => {
  const p = riderPose(crank, load);
  const [hips, chest] = [at(p.hips), at(p.chest)];
  const axis = unit(sub(chest, hips));
  const right: V = [0, 0, 1];
  const belly = unit(cross(axis, right));
  const down: V = belly[1] > 0 ? mul(belly, -1) : belly;
  const pitch = p.headPitch * DEG;
  const face: V = [Math.cos(pitch), -Math.sin(pitch), 0];
  return {
    hips, chest, axis, low: {belly: down, right}, high: {belly: down, right},
    head: {ear: at(p.head), face, crown: [Math.sin(pitch), Math.cos(pitch), 0], right},
    arms: p.arms.map((a): Arm => ({side: a.side, shoulder: at(a.shoulder), elbow: at(a.elbow), wrist: at(a.wrist), fingers: unit([1, -0.25, 0]), palm: unit([0.1, -0.6, -a.side * 0.8]), curl: 0.8})) as unknown as [Arm, Arm],
    legs: p.legs.map((l): Leg => {
      const [c, s] = [Math.cos(l.pitch * DEG), Math.sin(l.pitch * DEG)];
      return {side: l.side, hip: at(l.hip), knee: at(l.knee), ankle: at(l.ankle), front: square([1, 0, 0], unit(sub(at(l.ankle), at(l.hip)))), toe: [c, -s, 0], top: [s, c, 0], bend: 0};
    }) as unknown as [Leg, Leg],
  };
};

/** Front crawl, with the still water at y = 0 */
export const swimPose = (phase: number): Pose => {
  const p = crawl(phase);
  const m = (q: Vec3): V => [q.x / 1000, -q.y / 1000, q.z / 1000];
  const f = (t: number) => ({belly: way(p.frame(t).belly), right: way(p.frame(t).right)});
  return {
    hips: m(p.hips), chest: m(p.chest), axis: way(p.axis), low: f(0), high: f(1),
    head: {ear: m(p.head.ear), face: way(p.head.face), crown: way(p.head.crown), right: way(p.head.right)},
    arms: p.arms.map((a): Arm => ({side: a.side, shoulder: m(a.shoulder), elbow: m(a.elbow), wrist: m(a.wrist), fingers: way(a.fingers), palm: way(a.palm), curl: 0.1})) as unknown as [Arm, Arm],
    legs: p.legs.map((l): Leg => ({side: l.side, hip: m(l.hip), knee: m(l.knee), ankle: m(l.ankle), front: way(l.front), toe: way(l.toes), top: square(way(l.front), way(l.toes)), bend: 0})) as unknown as [Leg, Leg],
  };
};

const TORSO = 0.496;
const ARM = {upper: 0.29, fore: 0.248};
const LEG = {thigh: 0.43, shank: 0.43};

/** Solves the middle joint of an arm or leg. `pole` is the way the elbow or knee points. */
export const joint = (root: V, end: V, upper: number, lower: number, pole: V): {middle: V; end: V} => {
  const line = sub(end, root);
  const d = clamp(len(line), Math.abs(upper - lower) + 0.03, (upper + lower) * 0.997);
  const dir = unit(line);
  const t = (upper ** 2 - lower ** 2 + d * d) / (2 * d);
  const out = Math.sqrt(Math.max(0, upper ** 2 - t * t));
  return {middle: along(root, [dir, t], [square(pole, dir), out]), end: along(root, [dir, d])};
};

export type Plan = {
  /** Where the hips are, and the way the person faces on the ground (degrees: 0 faces +x, 90 faces -z) */
  readonly hips: V;
  readonly facing: number;
  /** Degrees: lean forwards, lean to their right, and turn of the chest to their left */
  readonly lean?: number;
  readonly tip?: number;
  readonly twist?: number;
  /** Head: degrees down, turned to their left, and tipped to their right */
  readonly nod?: number;
  readonly look?: number;
  readonly cock?: number;
  /** Shoulders raised, in metres */
  readonly shrug?: number;
  /** Hands and feet. Each `at` is [forward, up, out to that side], measured from the point on the ground below the hips. */
  readonly hands: readonly [Hand, Hand];
  readonly feet: readonly [Foot, Foot];
};
export type Hand = {readonly at: V; /** Elbow direction, fingers and palm in the same [forward, up, out] */ readonly pole?: V; readonly fingers?: V; readonly palm?: V; readonly curl?: number; readonly pinch?: number};
export type Foot = {readonly at: V; readonly pitch?: number; readonly turn?: number; readonly pole?: V; readonly bend?: number};

/** Someone standing, sitting, kneeling or reaching: say where the hips, hands and feet are, and the rest is solved */
export const plan = (p: Plan): Pose => {
  const a = p.facing * DEG;
  const ahead: V = [Math.cos(a), 0, -Math.sin(a)];
  const right: V = [Math.sin(a), 0, Math.cos(a)];
  const up: V = [0, 1, 0];
  const [lean, tip, twist] = [(p.lean ?? 3) * DEG, (p.tip ?? 0) * DEG, (p.twist ?? 0) * DEG];
  const axis = unit(along([0, 0, 0], [up, Math.cos(lean) * Math.cos(tip)], [ahead, Math.sin(lean)], [right, Math.sin(tip)]));
  const frame = (k: number) => {
    const t = twist * k;
    const r = square(along([0, 0, 0], [right, Math.cos(t)], [ahead, Math.sin(t)]), axis);
    return {right: r, belly: unit(cross(up, r))};
  };
  const face = (k: number) => {
    const f = frame(k);
    const b = cross(f.right, axis);
    return {right: f.right, belly: dot(b, ahead) >= 0 ? b : mul(b, -1)};
  };
  const [low, high] = [face(0), face(1)];
  const chest = along(p.hips, [axis, TORSO]);
  const floor: V = [p.hips[0], 0, p.hips[2]];
  const place = (q: V, side: number): V => along(floor, [ahead, q[0]], [up, q[1]], [right, q[2] * side]);
  const turn = (q: V, side: number): V => unit(along([0, 0, 0], [ahead, q[0]], [up, q[1]], [right, q[2] * side]));

  const arms = p.hands.map((h, i): Arm => {
    const side = i === 0 ? 1 : -1;
    const shoulder = along(chest, [high.right, side * 0.172], [axis, -0.044 + (p.shrug ?? 0)]);
    const s = joint(shoulder, place(h.at, side), ARM.upper, ARM.fore, turn(h.pole ?? [-0.5, -0.5, 0.5], side));
    const fore = unit(sub(s.end, s.middle));
    const fingers = h.fingers ? turn(h.fingers, side) : fore;
    return {side, shoulder, elbow: s.middle, wrist: s.end, fingers, palm: square(h.palm ? turn(h.palm, side) : mul(right, -side), fingers), curl: h.curl ?? 0.35, pinch: h.pinch ?? 0};
  });
  const legs = p.feet.map((f, i): Leg => {
    const side = i === 0 ? 1 : -1;
    const hip = along(p.hips, [low.right, side * 0.084]);
    const s = joint(hip, place(f.at, side), LEG.thigh, LEG.shank, turn(f.pole ?? [1, 0, 0.12], side));
    const t = (f.turn ?? 6) * DEG;
    const c = (f.pitch ?? 0) * DEG;
    const level = along([0, 0, 0], [ahead, Math.cos(t)], [right, side * Math.sin(t)]);
    return {side, hip, knee: s.middle, ankle: s.end, front: square(turn(f.pole ?? [1, 0, 0.12], side), unit(sub(s.end, hip))), toe: along([0, 0, 0], [level, Math.cos(c)], [up, -Math.sin(c)]), top: along([0, 0, 0], [level, Math.sin(c)], [up, Math.cos(c)]), bend: f.bend ?? 0};
  });
  const [nod, look, cock] = [(p.nod ?? 4) * DEG, (p.look ?? 0) * DEG + twist * 0.5, (p.cock ?? 0) * DEG];
  const flat = along([0, 0, 0], [ahead, Math.cos(look)], [right, -Math.sin(look)]);
  const gaze = along([0, 0, 0], [flat, Math.cos(nod)], [up, -Math.sin(nod)]);
  const side0 = unit(cross(flat, up));
  const crown0 = unit(cross(side0, gaze));
  const crown = unit(along([0, 0, 0], [crown0, Math.cos(cock)], [side0, Math.sin(cock)]));
  const ear = along(chest, [axis, 0.075], [mix(axis, crown, 0.7), 0.093], [flat, 0.024 + 0.02 * Math.sin(nod)]);
  return {hips: p.hips, chest, axis, low, high, head: {ear, face: gaze, crown, right: unit(cross(gaze, crown))}, arms: [arms[0]!, arms[1]!], legs: [legs[0]!, legs[1]!]};
};

/** Somewhere between two plans, for a movement between them */
export const between = (a: Plan, b: Plan, t: number): Plan => {
  const n = (x: number | undefined, y: number | undefined, d = 0) => lerp(x ?? d, y ?? d, t);
  const v = (x: V | undefined, y: V | undefined, d: V) => mix(x ?? d, y ?? d, t);
  const hand = (x: Hand, y: Hand): Hand => ({at: mix(x.at, y.at, t), pole: v(x.pole, y.pole, [-0.5, -0.5, 0.5]), ...(x.fingers && y.fingers ? {fingers: mix(x.fingers, y.fingers, t)} : {}), ...(x.palm && y.palm ? {palm: mix(x.palm, y.palm, t)} : {}), curl: n(x.curl, y.curl, 0.35), pinch: n(x.pinch, y.pinch)});
  const foot = (x: Foot, y: Foot): Foot => ({at: mix(x.at, y.at, t), pitch: n(x.pitch, y.pitch), turn: n(x.turn, y.turn, 6), pole: v(x.pole, y.pole, [1, 0, 0.12]), bend: n(x.bend, y.bend)});
  return {
    hips: mix(a.hips, b.hips, t), facing: n(a.facing, b.facing), lean: n(a.lean, b.lean, 3), tip: n(a.tip, b.tip), twist: n(a.twist, b.twist), nod: n(a.nod, b.nod, 4), look: n(a.look, b.look), cock: n(a.cock, b.cock), shrug: n(a.shrug, b.shrug),
    hands: [hand(a.hands[0], b.hands[0]), hand(a.hands[1], b.hands[1])], feet: [foot(a.feet[0], b.feet[0]), foot(a.feet[1], b.feet[1])],
  };
};

/** The same pose somewhere else: moved, and turned about the upright axis */
export const moved = (p: Pose, to: V, deg = 0): Pose => {
  const [c, s] = [Math.cos(deg * DEG), Math.sin(deg * DEG)];
  const d = (v: V): V => [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
  const q = (v: V): V => add(d(v), to);
  const f = (x: {belly: V; right: V}) => ({belly: d(x.belly), right: d(x.right)});
  return {
    hips: q(p.hips), chest: q(p.chest), axis: d(p.axis), low: f(p.low), high: f(p.high),
    head: {ear: q(p.head.ear), face: d(p.head.face), crown: d(p.head.crown), right: d(p.head.right)},
    arms: p.arms.map((a) => ({...a, shoulder: q(a.shoulder), elbow: q(a.elbow), wrist: q(a.wrist), fingers: d(a.fingers), palm: d(a.palm)})) as unknown as [Arm, Arm],
    legs: p.legs.map((l) => ({...l, hip: q(l.hip), knee: q(l.knee), ankle: q(l.ankle), front: d(l.front), toe: d(l.toe), top: d(l.top)})) as unknown as [Leg, Leg],
  };
};

/** Takes the hands of a moving pose somewhere else, by `t` from 0 to 1: arms lifting while the legs run on */
export const reaching = (p: Pose, t: number, to: readonly [Hand, Hand]): Pose => {
  if (t <= 0) return p;
  const ahead = unit([p.low.belly[0], 0, p.low.belly[2]]);
  const right = unit([p.low.right[0], 0, p.low.right[2]]);
  return {...p, arms: p.arms.map((a, i): Arm => {
    const h = to[i]!;
    const turn = (q: V): V => along([0, 0, 0], [ahead, q[0]], [[0, 1, 0], q[1]], [right, q[2] * a.side]);
    const goal = add([p.hips[0], 0, p.hips[2]], turn(h.at));
    const pole0 = square(sub(a.elbow, mix(a.shoulder, a.wrist, 0.5)), unit(sub(a.wrist, a.shoulder)));
    // Hands travel out and round, not past the face
    const s = joint(a.shoulder, along(mix(a.wrist, goal, t), [right, a.side * 0.2 * Math.sin(Math.PI * t)], [ahead, 0.1 * Math.sin(Math.PI * t)]), ARM.upper, ARM.fore, unit(mix(pole0, turn(h.pole ?? [-0.5, -0.5, 0.5]), t)));
    const fore = unit(sub(s.end, s.middle));
    const fingers = unit(mix(a.fingers, h.fingers ? turn(h.fingers) : fore, t));
    return {...a, elbow: s.middle, wrist: s.end, fingers, palm: square(unit(mix(a.palm, h.palm ? turn(h.palm) : a.palm, t)), fingers), curl: lerp(a.curl, h.curl ?? 0.3, t)};
  }) as unknown as [Arm, Arm]};
};
