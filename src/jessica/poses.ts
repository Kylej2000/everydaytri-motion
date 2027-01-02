import {GAITS} from '../motion/gait';
import {add, type V} from '../story/form/v';
import {gaitPose, plan, ridePose, swimPose, type Hand, type Plan, type Pose} from '../story/people/pose';
import type {Feeling} from './face';

/**
 * How Jessica stands, sits and moves. Measured from the ground below her hips:
 * [forward, up, out to that side]. Every pose can be blended into another with
 * `between`, and moved anywhere with `hips` and `facing`.
 */
const FEET = [{at: [0.01, 0.078, 0.095] as V, turn: 9}, {at: [-0.02, 0.078, 0.1] as V, turn: 11}] as const;
const rest: Hand = {at: [0.06, 0.82, 0.25], curl: 0.42};
const typing = (x: number): Hand => ({at: [0.35 + x, 0.795, 0.105], pole: [-0.5, -0.45, 0.75], fingers: [0.93, -0.12, -0.3], palm: [0, -1, 0], curl: 0.42});
const SIT = {hips: [0, 0.515, 0] as V, facing: 0, feet: [{at: [0.36, 0.078, 0.1] as V, turn: 6}, {at: [0.27, 0.078, 0.11] as V, turn: 9}]} as const;

export const STANCE = {
  stand: {hips: [0, 0.93, 0], facing: 0, lean: 2, tip: 1, nod: 3, hands: [rest, {...rest, at: [0.08, 0.83, 0.245]}], feet: FEET},
  /** At a table 0.74 m high whose edge is 0.27 m in front of her hips */
  atLaptop: {...SIT, lean: 11, nod: 17, hands: [typing(0), typing(0.012)]},
  /** The same chair, leaning back to take it in */
  leanBack: {...SIT, lean: -4, nod: 9, hands: [{at: [0.33, 0.785, 0.12], pole: [-0.5, -0.4, 0.8], fingers: [0.8, 0, -0.6], palm: [0, -1, 0], curl: 0.3}, {at: [0.3, 0.785, 0.09], pole: [-0.5, -0.4, 0.8], fingers: [0.55, 0, -0.85], palm: [0, -1, 0], curl: 0.3}]},
  /** Chin on her hand, elbow on the table */
  chinOnHand: {...SIT, lean: 19, nod: 11, cock: 5, hands: [{at: [0.305, 1.05, 0.05], pole: [0.1, -1, 0.3], fingers: [-0.35, 0.75, -0.3], palm: [-0.8, 0.2, -0.3], curl: 0.72}, {at: [0.37, 0.785, 0.02], pole: [-0.4, -0.5, 0.8], fingers: [0.35, 0, -1], palm: [0, -1, 0], curl: 0.35}]},
  /** Both hands in her hair */
  headInHands: {...SIT, lean: 24, nod: 20, hands: [{at: [0.3, 1.13, 0.125], pole: [0.25, -1, 0.5], fingers: [-0.45, 0.8, -0.15], palm: [-0.2, 0, -1], curl: 0.35}, {at: [0.3, 1.13, 0.125], pole: [0.25, -1, 0.5], fingers: [-0.45, 0.8, -0.15], palm: [-0.2, 0, -1], curl: 0.35}]},
  phone: {hips: [0, 0.93, 0], facing: 0, lean: 2, tip: 1, nod: 23, look: -6, hands: [{at: [0.255, 1.135, 0.055], pole: [-0.35, -0.8, 0.45], fingers: [0.42, 0.85, -0.3], palm: [-0.85, 0.42, -0.1], curl: 0.5}, {at: [0.09, 0.84, 0.23], curl: 0.5}], feet: FEET},
  /** One arm across, a hand near her chin */
  unsure: {hips: [0, 0.93, 0], facing: 0, lean: 0, tip: 2, nod: 5, cock: 6, hands: [{at: [0.19, 1.325, 0.035], pole: [0.1, -1, 0.25], fingers: [-0.1, 0.85, -0.45], palm: [-0.9, 0, -0.35], curl: 0.75}, {at: [0.2, 1.06, -0.1], pole: [-0.3, -0.7, 0.8], fingers: [0.1, 0.1, -1], palm: [-1, 0, 0], curl: 0.4}], feet: FEET},
  excited: {hips: [0, 0.94, 0], facing: 0, lean: -1, nod: -3, shrug: 0.022, hands: [{at: [0.19, 1.27, 0.1], pole: [-0.2, -0.9, 0.55], fingers: [0.05, 0.95, -0.25], palm: [-0.3, 0, -1], curl: 0.95}, {at: [0.19, 1.27, 0.1], pole: [-0.2, -0.9, 0.55], fingers: [0.05, 0.95, -0.25], palm: [-0.3, 0, -1], curl: 0.95}], feet: FEET},
  /** A hand on her chest, letting the breath go */
  relieved: {hips: [0, 0.925, 0], facing: 0, lean: 1, nod: 6, cock: 3, shrug: -0.008, hands: [{at: [0.165, 1.2, -0.015], pole: [-0.1, -0.8, 0.7], fingers: [-0.1, 0.25, -1], palm: [-1, 0, 0.1], curl: 0.2}, rest], feet: FEET},
  /** Hands on hips, ready */
  ready: {hips: [0, 0.93, 0], facing: 0, lean: 0, nod: -2, hands: [{at: [0.0, 0.985, 0.172], pole: [-0.35, 0, 1], fingers: [0.8, -0.35, -0.5], palm: [-0.3, 0, -1], curl: 0.45}, {at: [0.0, 0.985, 0.172], pole: [-0.35, 0, 1], fingers: [0.8, -0.35, -0.5], palm: [-0.3, 0, -1], curl: 0.45}], feet: [{at: [0, 0.078, 0.14], turn: 12}, {at: [0, 0.078, 0.14], turn: 12}]},
  /** One knee down, doing up a shoe */
  laces: {hips: [0, 0.42, 0], facing: 0, lean: 38, nod: 24, hands: [{at: [0.36, 0.25, 0.03], pole: [-0.5, 0.1, 0.9], fingers: [0.45, -0.75, -0.4], palm: [-0.4, -0.3, -0.8], curl: 0.55, pinch: 0.8}, {at: [0.36, 0.25, -0.13], pole: [-0.5, 0.1, 0.9], fingers: [0.45, -0.75, -0.4], palm: [-0.4, -0.3, -0.8], curl: 0.55, pinch: 0.8}], feet: [{at: [0.4, 0.078, 0.1], turn: 0, pole: [0.6, 1, 0.1]}, {at: [-0.34, 0.095, 0.11], pitch: 58, pole: [1, -0.3, 0.1]}]},
  /** Both hands holding something small in front of her, such as goggles */
  holding: {hips: [0, 0.93, 0], facing: 0, lean: 4, nod: 27, hands: [{at: [0.27, 1.13, 0.085], pole: [-0.35, -0.8, 0.5], fingers: [0.7, 0.35, -0.5], palm: [-0.35, 0.35, -0.85], curl: 0.55, pinch: 0.9}, {at: [0.27, 1.13, 0.085], pole: [-0.35, -0.8, 0.5], fingers: [0.7, 0.35, -0.5], palm: [-0.35, 0.35, -0.85], curl: 0.55, pinch: 0.9}], feet: FEET},
} as const satisfies Record<string, Plan>;
export type Stance = keyof typeof STANCE;
/** The expression that usually goes with each */
export const MOOD: Record<Stance, Feeling> = {stand: 'content', atLaptop: 'concentrating', leanBack: 'nervous', chinOnHand: 'puzzled', headInHands: 'overwhelmed', phone: 'content', unsure: 'unsure', excited: 'excited', relieved: 'relieved', ready: 'confident', laces: 'concentrating', holding: 'calm'};

/** She is never perfectly still: breathing, and a slow shift of weight */
export const alive = (p: Plan, t: number, much = 1): Pose => {
  const b = Math.sin(t * 1.55);
  return plan({...p, lean: (p.lean ?? 3) + (b * 0.35 + Math.sin(t * 0.47) * 0.5) * much, tip: (p.tip ?? 0) + Math.sin(t * 0.61 + 1) * 0.5 * much, shrug: (p.shrug ?? 0) + b * 0.0035 * much, nod: (p.nod ?? 4) + Math.sin(t * 0.83) * 0.9 * much, look: (p.look ?? 0) + Math.sin(t * 0.53 + 2) * 1.6 * much, cock: (p.cock ?? 0) + Math.sin(t * 0.71) * 0.7 * much});
};

/** Her training, from the solved movement of the workout films: a walk, a gentle jog, a seated ride and an unhurried front crawl */
/** Arms a little further from her sides, so they clear a loose top */
const roomy = (p: Pose, by = 0.035): Pose => ({...p, arms: p.arms.map((a) => ({...a, elbow: add(a.elbow, [0, 0, a.side * by * 0.5]), wrist: add(a.wrist, [0, 0, a.side * by])})) as unknown as Pose['arms']});
export const MOVING = {
  walk: (phase: number) => gaitPose(GAITS.relaxedWalk, phase),
  briskWalk: (phase: number) => gaitPose(GAITS.briskWalk, phase),
  jog: (phase: number) => roomy(gaitPose(GAITS.easyJog, phase), 0.05),
  ride: (crank: number, effort = 0.2) => ridePose(crank, effort),
  /** Water at y = 0 */
  swim: (phase: number) => swimPose(phase),
} as const;
/** Loose hair swinging with each step, for `pose(..., swing)` */
export const bounce = (phase: number, much = 1): V => [-0.018 * much, 0.012 * Math.sin(phase * Math.PI * 4) * much, 0.02 * Math.sin(phase * Math.PI * 2) * much];
