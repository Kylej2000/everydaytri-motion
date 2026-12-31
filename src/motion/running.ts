import {curve, loop, burst, type Key} from './curves';
import {mod, polar, add, rotate, solveJoint, type Vec} from './vec';

/**
 * Easy running, in millimetres around the hip. During contact the ball of the
 * foot moves back at exactly ground speed, so feet never skate.
 * Phase 0 is foot strike; the other leg is half a cycle later.
 */
export const RUN = {
  thigh: 430,
  shank: 430,
  ball: {x: 125, y: 85},
  toe: {x: 185, y: 74},
  contact: 0.34,
  strikeX: 295,
  travel: 640,
  torso: 500,
  upperArm: 290,
  forearm: 245,
} as const;

/** Hip height above the ground: lowest mid-contact, highest in flight. Repeats every step. */
export const hipHeight = (phase: number) => 893 - 30 * Math.cos(4 * Math.PI * (phase - RUN.contact / 2));

const PITCH: readonly Key[] = [
  [0, 0, 0], [0.1, 0, 0], [0.2, 5], [0.34, 50], [0.45, 80], [0.58, 80], [0.72, 45], [0.86, 6], [0.94, -4],
];
export const runFootPitch = (phase: number) => loop(PITCH, phase);

/** Ankle during contact, relative to the hip. Works slightly past both ends, for matching speed. */
const contactAnkle = (p: number): Vec => {
  const pitch = runFootPitch(p);
  const ball = rotate(RUN.ball, pitch);
  // As the heel lifts, weight rolls from the ball of the foot to the toe
  const lowest = Math.max(ball.y, rotate(RUN.toe, pitch).y);
  return {x: RUN.strikeX - (RUN.travel * p) / RUN.contact - ball.x, y: hipHeight(p) - lowest};
};

const E = 1e-4;
const strike = contactAnkle(0);
const strikeNext = contactAnkle(E);
const off = contactAnkle(RUN.contact);
const offPrev = contactAnkle(RUN.contact - E);
const swing = (axis: 'x' | 'y', mid: readonly Key[]): readonly Key[] => [
  [RUN.contact, off[axis], (off[axis] - offPrev[axis]) / E],
  ...mid,
  [1, strike[axis], (strikeNext[axis] - strike[axis]) / E],
];
const SWING_X = swing('x', [[0.46, -462], [0.58, -285], [0.72, -20], [0.85, 215], [0.93, 245]]);
const SWING_Y = swing('y', [[0.46, 572], [0.58, 490], [0.72, 612], [0.85, 752], [0.93, 800]]);

export const runLeg = (phase: number) => {
  const p = mod(phase, 1);
  const hip = {x: 0, y: 0};
  const ankle = p <= RUN.contact ? contactAnkle(p) : {x: curve(SWING_X, p), y: curve(SWING_Y, p)};
  return {hip, knee: solveJoint(hip, ankle, RUN.thigh, RUN.shank, 1), ankle, pitch: runFootPitch(p)};
};

/** Arm opposite to the leg at the same phase: swings from the shoulder, elbow near 90 degrees. */
export const runArm = (phase: number, shoulder: Vec) => {
  // Forward swing peaks when the opposite leg strikes, half a cycle away
  const s = Math.cos(2 * Math.PI * (phase - 0.5));
  const upper = 104 - 34 * s;
  const elbow = add(shoulder, polar(upper, RUN.upperArm));
  const wrist = add(elbow, polar(upper - (88 + 14 * s), RUN.forearm));
  return {shoulder, elbow, wrist};
};

export const runMuscles = (phase: number) => ({
  glute: burst(phase, 0.06, 0.13),
  quad: burst(phase, 0.1, 0.13),
  hamstring: burst(phase, 0.95, 0.14),
  calf: burst(phase, 0.22, 0.12),
});

/** Ground speed in m/s for a cadence in steps per minute. */
export const runSpeed = (stepsPerMinute: number) =>
  RUN.travel / 1000 / RUN.contact / (120 / stepsPerMinute);
