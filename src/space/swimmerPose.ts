import {burst, loop, type Key} from '../motion/curves';
import {SWIM, swimLeg} from '../motion/swimming';
import {DEG, clamp, lerp, mod} from '../motion/vec';
import {add3, cross3, dot3, lerp3, mul3, sub3, unit3, v3, type Vec3} from './space';

/**
 * Front crawl in real space, in millimetres round the swimmer: x is the way they
 * swim, y is down with the still water surface at 0, and z is to their right.
 *
 * A pose is first described the way a coach would (how far the body rolls, where
 * each hand is, which way each elbow points) and then solved, so arms and legs
 * always keep their length. Because every pose shares that description, any two
 * can be blended: swimming into standing at the wall, for example.
 */
export const BODY = {shoulder: 178, hip: 84, depth: 112, neck: 198} as const;

type ArmPlan = {
  /** Where the wrist is */
  readonly wrist: Vec3;
  /** The way the elbow points */
  readonly pole: Vec3;
  /** The way the fingers point, and the way the palm faces */
  readonly fingers: Vec3;
  readonly palm: Vec3;
  /** How far the shoulder reaches forward, in millimetres */
  readonly reach: number;
};
/** Angles in the body's own side view: 180 points straight back from the hip */
type LegPlan = {readonly thigh: number; readonly bend: number; readonly toe: number};
export type BodyPlan = {
  readonly hips: Vec3;
  /** 0 is lying flat, 90 is upright */
  readonly pitch: number;
  /** Turned towards the camera side, for standing. Degrees. */
  readonly yaw: number;
  /** Positive lowers the right shoulder */
  readonly rollChest: number;
  readonly rollHips: number;
  /** Face turned to the right, out of the water, in degrees */
  readonly headTurn: number;
  /** Degrees the eyes look ahead of straight down the body's front */
  readonly headLift: number;
  readonly headRise: number;
  /** How far the head settles into relaxed shoulders, in mm */
  readonly headSink: number;
  readonly arms: readonly [ArmPlan, ArmPlan];
  readonly legs: readonly [LegPlan, LegPlan];
};

export type SwimArm = {readonly side: 1 | -1; readonly shoulder: Vec3; readonly elbow: Vec3; readonly wrist: Vec3; readonly bow: Vec3; readonly fingers: Vec3; readonly palm: Vec3};
export type SwimLeg = {readonly side: 1 | -1; readonly hip: Vec3; readonly knee: Vec3; readonly ankle: Vec3; readonly toes: Vec3; readonly front: Vec3};
export type SwimmerPose = {
  readonly hips: Vec3;
  readonly chest: Vec3;
  readonly axis: Vec3;
  /** The way the front of the body faces and its right side, at a share of the way from hips (0) to chest (1) */
  readonly frame: (t: number) => {readonly belly: Vec3; readonly right: Vec3};
  readonly head: {readonly ear: Vec3; readonly face: Vec3; readonly crown: Vec3; readonly right: Vec3; readonly mouth: Vec3};
  readonly arms: readonly [SwimArm, SwimArm];
  readonly legs: readonly [SwimLeg, SwimLeg];
};

/** When one arm does what, as shares of its own stroke. Entry is 0. */
export const STROKE = {entry: 0, catch: 0.27, push: 0.52, exit: 0.66} as const;

const path = (keys: readonly (readonly [number, number, number, number])[]) => {
  const axis = (i: 1 | 2 | 3): Key[] => keys.map((k) => [k[0], k[i]]);
  const [x, y, z] = [axis(1), axis(2), axis(3)];
  return (p: number) => v3(loop(x, p), loop(y, p), loop(z, p));
};

/** Right wrist: x ahead of the shoulders, y below the surface, z out to the side */
const WRIST = path([
  [0, 445, 4, 178], [0.09, 560, 128, 172], [0.18, 572, 214, 168], [0.27, 490, 372, 190], [0.35, 300, 512, 196], [0.43, 60, 556, 152], [0.51, -190, 512, 140],
  [0.585, -400, 322, 186], [0.645, -480, 104, 226], [0.71, -396, -66, 300], [0.78, -170, -122, 400], [0.85, 90, -124, 404], [0.925, 318, -84, 284],
]);
/** Elbow high and out, under the water and over it */
const POLE = path([[0, 0.1, -1, 0.5], [0.18, 0, -0.75, 0.75], [0.3, 0.2, -0.7, 0.75], [0.43, 0.32, -0.4, 0.95], [0.56, -0.05, -0.6, 0.75], [0.66, -0.1, -1, 0.5], [0.8, -0.05, -1, 0.3], [0.92, 0.1, -1, 0.4]]);
const FINGERS = path([
  [0, 0.92, 0.38, -0.03], [0.09, 0.98, 0.18, 0], [0.18, 0.95, 0.32, 0], [0.27, 0.5, 0.86, 0], [0.35, 0.05, 1, -0.06], [0.43, -0.32, 0.95, -0.2], [0.51, -0.62, 0.78, -0.1],
  [0.585, -0.78, 0.6, 0.05], [0.645, -0.97, 0.18, 0.05], [0.72, -0.8, 0.55, 0.12], [0.8, 0.15, 0.95, 0.1], [0.88, 0.7, 0.7, -0.15],
]);
const PALM = path([[0, -0.3, 1, 0.1], [0.18, -0.3, 1, 0], [0.28, -0.85, 0.45, 0], [0.43, -1, -0.1, 0], [0.56, -0.8, -0.5, -0.25], [0.66, -0.1, -0.3, -1], [0.8, -0.75, -0.05, -0.7], [0.9, -0.6, 0.8, -0.3]]);
const REACH: readonly Key[] = [[0, 22], [0.14, 46], [0.3, 30], [0.5, -6], [0.66, -24], [0.84, 0]];

const flip = (v: Vec3, side: number) => v3(v.x, v.y, v.z * side);

/** 0 face down, 1 turned to breathe. One calm breath to the right in every stroke, as the right arm comes over. */
export const breathing = (phase: number) => {
  const p = mod(phase, 1);
  const ease = (t: number) => t * t * (3 - 2 * t);
  return ease(clamp((p - 0.46) / 0.17, 0, 1)) * (1 - ease(clamp((p - 0.8) / 0.17, 0, 1)));
};
/** Body roll in degrees. The side that reaches forward goes down. */
export const bodyRoll = (phase: number) => 36 * Math.sin(2 * Math.PI * phase);

/** How hard the pulling muscles work, 0 to 1, for an arm at this point of its own stroke */
export const pullEffort = (phase: number) => ({lat: burst(phase, 0.38, 0.13), triceps: burst(phase, 0.56, 0.09), forearm: burst(phase, 0.34, 0.14), deltoid: burst(phase, 0.8, 0.13)});

/** One moment of front crawl. Phase 0 is the right hand going in; 0 to 1 is one stroke of each arm. */
export const crawlPlan = (phase: number): BodyPlan => {
  const roll = bodyRoll(phase);
  const breath = breathing(phase);
  const bob = 7 * Math.sin(4 * Math.PI * phase + 0.6);
  const arm = (p: number, side: 1 | -1): ArmPlan => {
    const w = WRIST(p);
    return {wrist: flip(add3(w, v3(500, 0, 0)), side), pole: flip(POLE(p), side), fingers: flip(FINGERS(p), side), palm: flip(PALM(p), side), reach: loop(REACH, p)};
  };
  const leg = (side: 0 | 1): LegPlan => {
    const l = swimLeg(phase, side);
    const thigh = Math.atan2(l.knee.y, l.knee.x) / DEG;
    const shank = Math.atan2(l.ankle.y - l.knee.y, l.ankle.x - l.knee.x) / DEG;
    return {thigh: mod(thigh, 360), bend: mod(shank - thigh + 180, 360) - 180, toe: mod(l.toe - shank + 180, 360) - 180};
  };
  return {
    hips: v3(0, BODY.depth + 30 + bob * 0.4, 0),
    pitch: 3.4,
    yaw: 0,
    rollChest: roll,
    rollHips: roll * 0.62,
    headTurn: breath * 98 + 5 * Math.sin(2 * Math.PI * phase) * (1 - breath),
    headLift: 24 * (1 - breath) + 6 * breath,
    headRise: 30 + 34 * breath,
    headSink: 0,
    arms: [arm(phase, 1), arm(phase + 0.5, -1)],
    legs: [leg(0), leg(1)],
  };
};

/**
 * Resting: standing at the wall, turned to the camera, one hand on the edge.
 * `wall` is how far ahead of the hips the wall is. `seconds` moves the ribs.
 */
export const restPlan = (wall: number, seconds: number, floor: number): BodyPlan => {
  const breath = Math.sin(seconds * 2.3);
  const hips = v3(wall - 585, floor - 885 - 3 * breath, 60);
  return {
    hips,
    pitch: 84,
    yaw: 58,
    rollChest: 0,
    rollHips: 0,
    headTurn: -6 + 3 * Math.sin(seconds * 0.8),
    headLift: -4 + 2 * breath,
    headRise: -14,
    headSink: 44,
    arms: [
      // Right hand sculls gently just under the surface
      {wrist: v3(hips.x - 190 + 45 * Math.sin(seconds * 1.9), 92 + 10 * Math.sin(seconds * 2.6), hips.z + 405), pole: v3(-0.9, 0.5, -0.2), fingers: v3(0.25, 0.12, 1), palm: v3(0, 1, 0), reach: 0},
      {wrist: v3(wall + 34, -96, hips.z - 30), pole: v3(0.1, 1, 0.3), fingers: v3(1, 0.1, -0.15), palm: v3(0, 1, 0), reach: 0},
    ],
    legs: [
      {thigh: 172, bend: 14, toe: -92},
      {thigh: 181, bend: 6, toe: -88},
    ],
  };
};

const mixArm = (a: ArmPlan, b: ArmPlan, t: number): ArmPlan => ({wrist: lerp3(a.wrist, b.wrist, t), pole: lerp3(unit3(a.pole), unit3(b.pole), t), fingers: lerp3(unit3(a.fingers), unit3(b.fingers), t), palm: lerp3(unit3(a.palm), unit3(b.palm), t), reach: lerp(a.reach, b.reach, t)});

/** Part of the way from one pose to another. The knees tuck on the way, as they do when a swimmer stands up. */
export const mixPlan = (a: BodyPlan, b: BodyPlan, t: number, tuck = 0): BodyPlan => {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const n = (k: 'pitch' | 'yaw' | 'rollChest' | 'rollHips' | 'headTurn' | 'headLift' | 'headRise' | 'headSink') => lerp(a[k], b[k], t);
  const fold = Math.sin(Math.PI * t) * tuck;
  const leg = (i: 0 | 1): LegPlan => ({thigh: lerp(a.legs[i].thigh, b.legs[i].thigh, t) - fold * 0.9, bend: lerp(a.legs[i].bend, b.legs[i].bend, t) + fold * 1.2, toe: lerp(a.legs[i].toe, b.legs[i].toe, t)});
  return {
    hips: lerp3(a.hips, b.hips, t),
    pitch: n('pitch'),
    yaw: n('yaw'),
    rollChest: n('rollChest'),
    rollHips: n('rollHips'),
    headTurn: n('headTurn'),
    headLift: n('headLift'),
    headRise: n('headRise'),
    headSink: n('headSink'),
    arms: [mixArm(a.arms[0], b.arms[0], t), mixArm(a.arms[1], b.arms[1], t)],
    legs: [leg(0), leg(1)],
  };
};

/** The part of `v` square to a direction */
const square = (v: Vec3, to: Vec3) => unit3(sub3(v, mul3(to, dot3(v, to))));

/** Turns a plan into joints. Hands that are out of reach are brought back to arm's length. */
export const solvePose = (plan: BodyPlan): SwimmerPose => {
  const [cp, sp] = [Math.cos(plan.pitch * DEG), Math.sin(plan.pitch * DEG)];
  const [cy, sy] = [Math.cos(plan.yaw * DEG), Math.sin(plan.yaw * DEG)];
  const turn = (p: Vec3) => v3(p.x * cy - p.z * sy, p.y, p.x * sy + p.z * cy);
  const axis = turn(v3(cp, -sp, 0));
  const belly0 = turn(v3(sp, cp, 0));
  const right0 = turn(v3(0, 0, 1));
  const rolled = (deg: number) => {
    const [c, s] = [Math.cos(deg * DEG), Math.sin(deg * DEG)];
    return {belly: add3(mul3(belly0, c), mul3(right0, -s)), right: add3(mul3(right0, c), mul3(belly0, s))};
  };
  const frame = (t: number) => rolled(lerp(plan.rollHips, plan.rollChest, clamp(t, 0, 1)));
  const chest = add3(plan.hips, mul3(axis, SWIM.torso));
  const top = frame(1);
  const arms = plan.arms.map((a, i): SwimArm => {
    const side = i === 0 ? 1 : -1;
    const shoulder = add3(chest, add3(mul3(top.right, side * BODY.shoulder), mul3(axis, a.reach)));
    const line = sub3(a.wrist, shoulder);
    const far = Math.hypot(line.x, line.y, line.z);
    const d = clamp(far, 190, (SWIM.upperArm + SWIM.forearm) * 0.992);
    const dir = unit3(line);
    const wrist = add3(shoulder, mul3(dir, d));
    const along = (SWIM.upperArm ** 2 - SWIM.forearm ** 2 + d * d) / (2 * d);
    const out = Math.sqrt(Math.max(0, SWIM.upperArm ** 2 - along ** 2));
    const bow = square(a.pole, dir);
    const fingers = unit3(a.fingers);
    return {side, shoulder, elbow: add3(shoulder, add3(mul3(dir, along), mul3(bow, out))), wrist, bow, fingers, palm: square(a.palm, fingers)};
  });
  const low = frame(0);
  const legs = plan.legs.map((l, i): SwimLeg => {
    const side = i === 0 ? 1 : -1;
    const hip = add3(plan.hips, mul3(low.right, side * BODY.hip));
    const at = (deg: number) => add3(mul3(axis, Math.cos(deg * DEG)), mul3(low.belly, Math.sin(deg * DEG)));
    const knee = add3(hip, mul3(at(l.thigh), SWIM.thigh));
    const shin = l.thigh + l.bend;
    return {side, hip, knee, ankle: add3(knee, mul3(at(shin), SWIM.shank)), toes: at(shin + l.toe), front: at(shin - 90)};
  });
  // The head turns about its own length, and stays level while the body rolls beneath it
  const t = plan.headTurn * DEG;
  const faceDown = add3(mul3(belly0, Math.cos(plan.headLift * DEG)), mul3(axis, Math.sin(plan.headLift * DEG)));
  const crown = add3(mul3(axis, Math.cos(plan.headLift * DEG)), mul3(belly0, -Math.sin(plan.headLift * DEG)));
  const sideways = cross3(crown, faceDown);
  const towardsRight = dot3(sideways, right0) >= 0 ? sideways : mul3(sideways, -1);
  const face = add3(mul3(faceDown, Math.cos(t)), mul3(towardsRight, Math.sin(t)));
  const right = add3(mul3(towardsRight, Math.cos(t)), mul3(faceDown, -Math.sin(t)));
  const ear = add3(chest, add3(mul3(axis, BODY.neck - plan.headSink), mul3(belly0, -plan.headRise)));
  return {hips: plan.hips, chest, axis, frame, head: {ear, face, crown, right, mouth: add3(ear, add3(mul3(face, 104), mul3(crown, -46)))}, arms: [arms[0]!, arms[1]!], legs: [legs[0]!, legs[1]!]};
};

export const crawl = (phase: number) => solvePose(crawlPlan(phase));
