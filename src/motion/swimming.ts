import {loop, type Key} from './curves';
import {add, polar, type Vec} from './vec';

/**
 * Front crawl, in millimetres around the hip, swimming toward +x.
 * Phase 0 is hand entry. The upper arm makes a full circle; the forearm keeps
 * the elbow high under water and hangs relaxed on the way back over.
 */
export const SWIM = {
  torso: 500,
  upperArm: 295,
  forearm: 250,
  thigh: 420,
  shank: 415,
  surface: -78,
} as const;

const UPPER: readonly Key[] = [
  [0, 0], [0.12, 4], [0.24, 24], [0.36, 74], [0.47, 134], [0.56, 170], [0.64, 206], [0.76, 262], [0.88, 318],
];
const FOREARM: readonly Key[] = [
  [0, 10], [0.12, 6], [0.24, 58], [0.36, 102], [0.47, 142], [0.56, 168], [0.64, 160], [0.76, 104], [0.88, 40],
];

export const swimArm = (phase: number, shoulder: Vec) => {
  const upper = loop(UPPER, phase, 360);
  const fore = loop(FOREARM, phase);
  // In recovery the elbow swings out toward the viewer, so it looks shorter from the side
  const lift = Math.max(0, -Math.sin((upper * Math.PI) / 180));
  const elbow = add(shoulder, polar(upper, SWIM.upperArm * (1 - 0.3 * lift)));
  const wrist = add(elbow, polar(fore, SWIM.forearm * (1 - 0.12 * lift)));
  return {shoulder, elbow, wrist, handAngle: fore};
};

/** Six-beat flutter kick: three kicks per leg for each full stroke. */
export const swimLeg = (strokePhase: number, side: 0 | 1) => {
  const k = 2 * Math.PI * (3 * strokePhase + side / 2);
  const hip = {x: 0, y: 0};
  const thighAngle = 180 - 6 - 6 * Math.sin(k);
  const bend = 9 + 8 * Math.sin(k + 1.9);
  const knee = add(hip, polar(thighAngle, SWIM.thigh));
  const ankle = add(knee, polar(thighAngle + bend, SWIM.shank));
  return {hip, knee, ankle, toe: thighAngle + bend - 14 + 10 * Math.sin(k + 0.9)};
};

/** Shoulders roll about 35 degrees each way; from the side that shows as a small rise and fall. */
export const swimRoll = (strokePhase: number) => Math.sin(2 * Math.PI * (strokePhase - 0.5));
