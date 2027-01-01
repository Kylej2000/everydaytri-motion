import {BIKE} from '../motion/cycling';
import {ankleAt, footPitch, hipRise, legEffort, toeBend, type Gait} from '../motion/gait';
import {DEG, clamp, lerp} from '../motion/vec';
import {add3, cross3, dot3, lerp3, mul3, sub3, unit3, v3, type Vec3} from './space';

/**
 * The runner's joints in real space, in millimetres: x is forward, y is down
 * and z is to their right. They stay at x = 0 and the ground moves beneath, at
 * the same height as the road under the bike, so every athlete shares a world.
 */
export const RUNNER = {ground: BIKE.ground, hip: 84, shoulder: 172, neck: 168, torso: 496, thigh: 430, shank: 430, upperArm: 290, forearm: 248} as const;

export type RunArm = {readonly side: 1 | -1; readonly shoulder: Vec3; readonly elbow: Vec3; readonly wrist: Vec3; /** The way the elbow points */ readonly bow: Vec3; readonly fingers: Vec3; readonly palm: Vec3};
export type RunLeg = {
  readonly side: 1 | -1;
  readonly hip: Vec3;
  readonly knee: Vec3;
  readonly ankle: Vec3;
  /** The way the kneecap faces */
  readonly front: Vec3;
  /** The way the foot points along the ground, its angle (toes down is positive) and how far the toes bend */
  readonly heading: Vec3;
  readonly pitch: number;
  readonly bend: number;
  readonly effort: {readonly glute: number; readonly quad: number; readonly hamstring: number; readonly calf: number};
};
export type RunnerPose = {
  readonly hips: Vec3;
  readonly chest: Vec3;
  readonly axis: Vec3;
  readonly frame: (t: number) => {readonly belly: Vec3; readonly right: Vec3};
  readonly head: {readonly ear: Vec3; readonly face: Vec3; readonly crown: Vec3; readonly right: Vec3};
  readonly arms: readonly [RunArm, RunArm];
  readonly legs: readonly [RunLeg, RunLeg];
};

const square = (v: Vec3, to: Vec3) => unit3(sub3(v, mul3(to, dot3(v, to))));
/** Turns a level direction: positive swings the right side of the body forward */
const level = (deg: number) => ({ahead: v3(Math.cos(deg * DEG), 0, -Math.sin(deg * DEG)), right: v3(Math.sin(deg * DEG), 0, Math.cos(deg * DEG))});

/** One moment of a gait, as joints */
export const runnerPose = (g: Gait, phase: number, /** 0-1: lifts the left wrist and looks at the watch */ glance = 0): RunnerPose => {
  const wave = Math.cos(2 * Math.PI * phase);
  const over = Math.sin(2 * Math.PI * (phase - g.duty * 0.5 + 0.25));
  const hips = v3(0, RUNNER.ground - hipRise(g, phase), g.sway * over);
  const {lean, hips: turn, chest: counter, drop} = g.trunk;
  // A touch more lean as each foot lands, as the trunk rides the step
  const tilt = lean + 0.9 * Math.cos(4 * Math.PI * (phase - 0.06));
  const axis = unit3(v3(Math.sin(tilt * DEG), -Math.cos(tilt * DEG), -0.012 * over));
  const frame = (t: number) => {
    const k = clamp(t, 0, 1);
    const {right} = level(lerp(turn, -counter, k) * wave);
    const tipped = unit3(add3(right, v3(0, lerp(-drop, drop * 0.45, k) * DEG * over, 0)));
    const side = square(tipped, axis);
    return {belly: cross3(side, axis), right: side};
  };
  const chest = add3(hips, mul3(axis, RUNNER.torso));
  const low = frame(0);
  const top = frame(1);

  const legs = ([1, -1] as const).map((side): RunLeg => {
    const p = side === 1 ? phase : phase + 0.5;
    const a = ankleAt(g, p);
    const hip = add3(hips, mul3(low.right, side * RUNNER.hip));
    const ankle = v3(a.x, RUNNER.ground - a.y, side * g.track);
    const line = sub3(ankle, hip);
    const d = clamp(Math.hypot(line.x, line.y, line.z), 260, RUNNER.thigh + RUNNER.shank - 0.5);
    const dir = unit3(line);
    const along = (RUNNER.thigh ** 2 - RUNNER.shank ** 2 + d * d) / (2 * d);
    const out = Math.sqrt(Math.max(0, RUNNER.thigh ** 2 - along ** 2));
    const front = square(v3(1, 0, side * 0.1), dir);
    return {
      side,
      hip,
      knee: add3(hip, add3(mul3(dir, along), mul3(front, out))),
      ankle: add3(hip, mul3(dir, d)),
      front,
      heading: unit3(v3(1, 0, side * 0.09)),
      pitch: footPitch(g, p),
      bend: toeBend(g, p),
      effort: legEffort(g, p),
    };
  });

  const arms = ([1, -1] as const).map((side): RunArm => {
    // Each arm swings with the opposite leg
    // (and the free arm stays low and back while the other wrist is raised)
    const look = side === -1 ? glance : 0;
    const s = lerp(-side * wave, side === 1 ? -1.15 - 0.2 * side * wave : -side * wave, glance);
    const swing = lerp(g.arm.shoulder[0] + g.arm.shoulder[1] * s, 34 + 2 * s, look) * DEG;
    const bend = lerp(g.arm.elbow[0] + g.arm.elbow[1] * s, 96 + 2 * s, look) * DEG;
    const shoulder = add3(chest, add3(mul3(top.right, side * RUNNER.shoulder), mul3(axis, -44)));
    const outward = mul3(top.right, side);
    const down = mul3(axis, -1);
    // Coming forward the elbow stays close; going back it opens a little
    const flare = Math.tan(lerp(g.arm.out - 3 * s, 16, look) * DEG);
    const upper = unit3(add3(add3(mul3(down, Math.cos(swing)), mul3(top.belly, Math.sin(swing))), mul3(outward, flare)));
    const inward = Math.tan(lerp(g.arm.inward + 8 * s * Math.sin(bend), 66, look) * DEG);
    const fold = square(add3(top.belly, mul3(outward, -inward)), upper);
    const fore = add3(mul3(upper, Math.cos(bend)), mul3(fold, Math.sin(bend)));
    const elbow = add3(shoulder, mul3(upper, RUNNER.upperArm));
    const wrist = add3(elbow, mul3(fore, RUNNER.forearm));
    // Thumb side up, palm towards the body. To read a watch the back of the hand turns up to the eyes.
    const palm = square(lerp3(add3(mul3(outward, -1), mul3(down, 0.25)), add3(mul3(down, 1), mul3(top.belly, 0.55)), look), fore);
    return {side, shoulder, elbow, wrist, bow: square(mul3(fold, -1), fore), fingers: fore, palm};
  });

  // The head stays level and looks a little way down the road
  const nod = (7 + lean * 0.3 + 34 * glance) * DEG;
  const {ahead, right} = level(-counter * 0.12 * wave);
  const face = add3(mul3(ahead, Math.cos(nod)), v3(0, Math.sin(nod), 0));
  const crown = unit3(cross3(face, right));
  const up = crown.y < 0 ? crown : mul3(crown, -1);
  const ear = add3(chest, add3(mul3(axis, RUNNER.neck), mul3(ahead, 24)));
  return {hips, chest, axis, frame, head: {ear, face, crown: up, right}, arms: [arms[0]!, arms[1]!], legs: [legs[0]!, legs[1]!]};
};
