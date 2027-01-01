import {BIKE, HOODS, hoodsPose, pedalLeg, riderRock} from '../motion/cycling';
import {solveJoint} from '../motion/vec';
import {v3, type Vec3} from './space';

/** Half-widths of the body and bike, in millimetres from the centre line. */
export const WIDTH = {
  hip: 84,
  knee: 92,
  ankle: 116,
  /** Middle of the shoe and of the pedal platform */
  pedal: 122,
  crank: 74,
  shoulder: 168,
  elbow: 218,
  hand: 210,
} as const;

export type Leg3 = {readonly side: 1 | -1; readonly hip: Vec3; readonly knee: Vec3; readonly ankle: Vec3; readonly pedal: Vec3; readonly pitch: number; readonly crank: number};
export type Arm3 = {readonly side: 1 | -1; readonly shoulder: Vec3; readonly elbow: Vec3; readonly wrist: Vec3};
export type Pose3 = {readonly legs: readonly [Leg3, Leg3]; readonly arms: readonly [Arm3, Arm3]; readonly hips: Vec3; readonly chest: Vec3; readonly head: Vec3; readonly headPitch: number; readonly roll: number};

/**
 * The rider in space. The side view is the same solved pose as the flat figure;
 * this adds body width and the small sideways movement you see from the front.
 * Feet stay on the pedals and hands on the hoods whatever the body does.
 */
export const riderPose = (crankDeg: number, load: number): Pose3 => {
  const rock = riderRock(crankDeg, load);
  const body = hoodsPose(load);
  const leg = (side: 1 | -1): Leg3 => {
    const crank = side === 1 ? crankDeg : crankDeg + 180;
    const hip2 = {x: BIKE.hip.x, y: BIKE.hip.y + 0.3 * rock.bob + side * 0.5 * rock.roll};
    const p = pedalLeg(crank, hip2);
    return {
      side,
      crank,
      hip: v3(hip2.x, hip2.y, side * WIDTH.hip + rock.hips),
      knee: v3(p.knee.x, p.knee.y, side * WIDTH.knee),
      ankle: v3(p.ankle.x, p.ankle.y, side * WIDTH.ankle),
      pedal: v3(p.pedal.x, p.pedal.y, side * WIDTH.pedal),
      pitch: p.pitch,
    };
  };
  const arm = (side: 1 | -1): Arm3 => {
    const s = {x: body.shoulder.x, y: body.shoulder.y + rock.bob + side * rock.roll};
    const e = solveJoint(s, HOODS.wrist, HOODS.upperArm, HOODS.forearm, -1);
    return {
      side,
      shoulder: v3(s.x, s.y, side * WIDTH.shoulder + rock.shoulders),
      elbow: v3(e.x, e.y, side * WIDTH.elbow + rock.shoulders * 0.4),
      wrist: v3(HOODS.wrist.x, HOODS.wrist.y, side * WIDTH.hand),
    };
  };
  return {
    legs: [leg(1), leg(-1)],
    arms: [arm(1), arm(-1)],
    hips: v3(BIKE.hip.x, BIKE.hip.y + 0.3 * rock.bob, rock.hips),
    chest: v3(body.shoulder.x, body.shoulder.y + rock.bob, rock.shoulders),
    head: v3(body.head.x, body.head.y + rock.bob * rock.head, rock.shoulders * rock.head),
    headPitch: body.headPitch,
    roll: rock.roll,
  };
};
