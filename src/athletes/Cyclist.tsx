import {ARM, LEG} from '../motion/skin';
import {AERO_POSE, BIKE, hoodsPose, pedalLeg, pedalMuscles, withSway} from '../motion/cycling';
import {add, type Vec} from '../motion/vec';
import {BikeFrame, BikeWheels, Drivetrain, FarCrank, NearCrank} from './Bike';
import {Glute, Hand, Head, LimbPlanes, MUSCLE, Muscle, Neck, Shoe, TORSO_AERO, Torso, alongLimb, legLimb} from './Body';

export type CyclistProps = {
  /** Degrees from the top of the stroke. Use crankDegrees(cadence, seconds). */
  readonly crank: number;
  /** Degrees. Use wheelDegrees(kmh, seconds). */
  readonly wheel?: number;
  /** Wheel turn per frame in degrees, for spoke blur. */
  readonly wheelBlur?: number;
  readonly showMuscles?: boolean;
  /** aero: triathlon bars, flat back. road: hands on the hoods, for beginners and easy riding. */
  readonly position?: 'aero' | 'road';
  /** How hard the session is, 0 easy to 1 working. Colours the muscles and, on a road bike, lowers the rider slightly. */
  readonly load?: number;
};

const Leg: React.FC<{readonly crank: number; readonly hip: Vec; readonly shoulder: Vec; readonly side: 'near' | 'far'; readonly showMuscles: boolean; readonly load: number}> = ({crank, hip, shoulder, side, showMuscles, load}) => {
  const leg = pedalLeg(crank, hip);
  const limb = legLimb(leg.hip, leg.knee, leg.ankle, LEG, 1.08);
  const effort = pedalMuscles(crank);
  return (
    <g>
      <Shoe ankle={leg.ankle} pitch={leg.pitch} side={side} kind="cycling" />
      <LimbPlanes limb={limb} side={side} suitTo={0.62} />
      {showMuscles && side === 'near' ? (
        <>
          <Glute hip={hip} shoulder={shoulder} limb={limb} effort={effort.glute} load={load} />
          <Muscle limb={limb} band={MUSCLE.hamstring} effort={effort.hamstring} load={load} />
          <Muscle limb={limb} band={MUSCLE.quad} effort={effort.quad} fibres={5} load={load} />
          <Muscle limb={limb} band={MUSCLE.calf} effort={effort.calf} fibres={3} load={load} />
        </>
      ) : null}
    </g>
  );
};

/** Triathlete on a bike, facing right. Origin is the bottom bracket; units are millimetres. */
export const Cyclist: React.FC<CyclistProps> = ({crank, wheel = 0, wheelBlur = 0, showMuscles = true, position = 'aero', load = 1}) => {
  const pose = position === 'road' ? hoodsPose(load) : AERO_POSE;
  const hip = withSway(BIKE.hip, crank);
  const shoulder = withSway(pose.shoulder, crank + 40);
  const farShift = {x: 26, y: -6};
  const nearArm = legLimb(shoulder, pose.elbow, pose.wrist, ARM);
  const farArm = legLimb(add(shoulder, farShift), add(pose.elbow, farShift), add(pose.wrist, farShift), ARM);
  const head = withSway(pose.head, crank + 40);
  const forearm = position === 'road' ? -14 : alongLimb(pose.elbow, pose.wrist);
  return (
    <g>
      <LimbPlanes limb={farArm} side="far" suitTo={0.4} />
      <Hand wrist={farArm.c} angle={forearm} side="far" kind="grip" />
      <BikeWheels angle={wheel} blur={wheelBlur} />
      <FarCrank angle={crank} />
      <Leg crank={crank + 180} hip={add(hip, {x: 8, y: 0})} shoulder={shoulder} side="far" showMuscles={false} load={load} />
      <BikeFrame cockpit={position} />
      <Drivetrain angle={crank} />
      <Neck hip={hip} shoulder={shoulder} head={head} pitch={pose.headPitch} />
      <Torso hip={hip} shoulder={shoulder} shape={TORSO_AERO} />
      <Head at={head} pitch={pose.headPitch} gear={position === 'road' ? 'road-helmet' : 'aero-helmet'} />
      <NearCrank angle={crank} />
      <Leg crank={crank} hip={hip} shoulder={shoulder} side="near" showMuscles={showMuscles} load={load} />
      <Hand wrist={pose.wrist} angle={forearm} side="near" kind="grip" />
      <LimbPlanes limb={nearArm} side="near" suitTo={0.42} />
    </g>
  );
};
