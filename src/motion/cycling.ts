import {add, polar, rotate, solveJoint, sub, type Vec} from './vec';
import {burst} from './curves';

/**
 * Pedalling, in millimetres around the bottom bracket (0,0).
 * The foot is fixed to the pedal and the knee is solved from it, so the
 * movement stays correct at any cadence.
 */
export const BIKE = {
  crank: 170,
  thigh: 430,
  shank: 425,
  hip: {x: -185, y: -772},
  shoulder: {x: 292, y: -916},
  elbow: {x: 388, y: -634},
  wrist: {x: 634, y: -690},
  /** Ankle to pedal axle, measured with the foot flat */
  foot: {x: 125, y: 95},
  rearHub: {x: -398, y: -75},
  frontHub: {x: 600, y: -75},
  wheel: 336,
  ground: 261,
} as const;

/** Toe-down angle of the foot: flattest while pushing, steepest on the way up. */
export const footPitch = (crankDeg: number) => 20 + 13 * Math.cos(((crankDeg - 285) * Math.PI) / 180);

export type LegPose = {hip: Vec; knee: Vec; ankle: Vec; pedal: Vec; pitch: number};

/** crankDeg: 0 is top of the stroke, 90 is pedal forward. */
export const pedalLeg = (crankDeg: number, hip: Vec = BIKE.hip): LegPose => {
  const pedal = polar(crankDeg - 90, BIKE.crank);
  const pitch = footPitch(crankDeg);
  const ankle = sub(pedal, rotate(BIKE.foot, pitch));
  return {hip, knee: solveJoint(hip, ankle, BIKE.thigh, BIKE.shank, 1), ankle, pedal, pitch};
};

/** Upper body on a road bike with hands on the brake hoods. */
export const HOODS = {
  torso: 498,
  upperArm: 298,
  forearm: 252,
  wrist: {x: 548, y: -662},
} as const;

export type RiderPose = {shoulder: Vec; elbow: Vec; wrist: Vec; head: Vec; headPitch: number};

/** Aero position: forearms on the pads, back flat. */
export const AERO_POSE: RiderPose = {
  shoulder: BIKE.shoulder,
  elbow: BIKE.elbow,
  wrist: BIKE.wrist,
  head: add(BIKE.shoulder, {x: 192, y: -78}),
  headPitch: 7,
};

/**
 * Hands on the hoods. `load` 0 is relaxed and more upright; 1 is working, a
 * little lower with softer elbows. The hands never move, so the pose can glide
 * between efforts. The elbow is solved from the arm bones.
 */
export const hoodsPose = (load: number): RiderPose => {
  const lean = -36 + 5 * load;
  const shoulder = add(BIKE.hip, polar(lean, HOODS.torso));
  return {
    shoulder,
    elbow: solveJoint(shoulder, HOODS.wrist, HOODS.upperArm, HOODS.forearm, -1),
    wrist: HOODS.wrist,
    head: add(shoulder, {x: 138 + 8 * load, y: -150 + 8 * load}),
    headPitch: 4,
  };
};

/** Which muscles work, 0-1, at a crank angle. Simplified from published EMG patterns. */
export const pedalMuscles = (crankDeg: number) => {
  const p = crankDeg / 360;
  return {
    glute: burst(p, 0.2, 0.16),
    quad: burst(p, 0.13, 0.17),
    hamstring: burst(p, 0.42, 0.18),
    calf: burst(p, 0.35, 0.16),
  };
};

/** Tiny upper-body sway, twice per turn, so the rider never looks frozen. */
export const riderSway = (crankDeg: number): Vec => ({
  x: 0,
  y: 2.5 * Math.sin((2 * crankDeg * Math.PI) / 180),
});

export const crankDegrees = (cadence: number, seconds: number, start = 0) => start + cadence * 6 * seconds;

export const wheelDegrees = (kmh: number, seconds: number) =>
  ((kmh / 3.6) * seconds * 1000 * 180) / (Math.PI * BIKE.wheel);

export const withSway = (v: Vec, crankDeg: number): Vec => add(v, riderSway(crankDeg));

/**
 * How the upper body answers the legs, in millimetres and degrees. Small on
 * purpose: a comfortable beginner is quiet on the bike, not rocking. The body
 * leans a little over the leg that pushes, and harder work shows slightly more.
 */
export const riderRock = (crankDeg: number, load: number) => {
  const turn = (crankDeg * Math.PI) / 180;
  const size = 0.75 + 0.5 * load;
  return {
    /** Sideways, towards the pushing leg */
    shoulders: 9 * size * Math.sin(turn - 0.25),
    hips: -4 * size * Math.sin(turn),
    /** One shoulder dips as the other lifts */
    roll: 5 * size * Math.sin(turn - 0.25),
    /** Twice per turn, as each leg pushes */
    bob: 3.5 * size * Math.sin(2 * turn - 0.6),
    head: 0.35,
    /** The bike leans the other way, in degrees */
    lean: -0.55 * size * Math.sin(turn),
  };
};
