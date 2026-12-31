import {ARM, LEG} from '../../../../motion/skin';
import {BIKE, pedalLeg, pedalMuscles, withSway} from '../../../../motion/cycling';
import {add, type Vec} from '../../../../motion/vec';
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
};

const Leg: React.FC<{readonly crank: number; readonly hip: Vec; readonly shoulder: Vec; readonly side: 'near' | 'far'; readonly showMuscles: boolean}> = ({crank, hip, shoulder, side, showMuscles}) => {
  const leg = pedalLeg(crank, hip);
  const limb = legLimb(leg.hip, leg.knee, leg.ankle, LEG, 1.08);
  const effort = pedalMuscles(crank);
  return (
    <g>
      <Shoe ankle={leg.ankle} pitch={leg.pitch} side={side} kind="cycling" />
      <LimbPlanes limb={limb} side={side} suitTo={0.62} />
      {showMuscles && side === 'near' ? (
        <>
          <Glute hip={hip} shoulder={shoulder} limb={limb} effort={effort.glute} />
          <Muscle limb={limb} band={MUSCLE.hamstring} effort={effort.hamstring} />
          <Muscle limb={limb} band={MUSCLE.quad} effort={effort.quad} fibres={5} />
          <Muscle limb={limb} band={MUSCLE.calf} effort={effort.calf} fibres={3} />
        </>
      ) : null}
    </g>
  );
};

/** Triathlete on the aero bars, facing right. Origin is the bottom bracket; units are millimetres. */
export const Cyclist: React.FC<CyclistProps> = ({crank, wheel = 0, wheelBlur = 0, showMuscles = true}) => {
  const hip = withSway(BIKE.hip, crank);
  const shoulder = withSway(BIKE.shoulder, crank + 40);
  const farShift = {x: 26, y: -6};
  const nearArm = legLimb(shoulder, BIKE.elbow, BIKE.wrist, ARM);
  const farArm = legLimb(add(shoulder, farShift), add(BIKE.elbow, farShift), add(BIKE.wrist, farShift), ARM);
  const head = add(shoulder, {x: 192, y: -78});
  const forearm = alongLimb(BIKE.elbow, BIKE.wrist);
  return (
    <g>
      <LimbPlanes limb={farArm} side="far" suitTo={0.4} />
      <Hand wrist={farArm.c} angle={forearm} side="far" kind="grip" />
      <BikeWheels angle={wheel} blur={wheelBlur} />
      <FarCrank angle={crank} />
      <Leg crank={crank + 180} hip={add(hip, {x: 8, y: 0})} shoulder={shoulder} side="far" showMuscles={false} />
      <BikeFrame />
      <Drivetrain angle={crank} />
      <Neck hip={hip} shoulder={shoulder} head={head} pitch={7} />
      <Torso hip={hip} shoulder={shoulder} shape={TORSO_AERO} />
      <Head at={head} pitch={7} gear="aero-helmet" />
      <NearCrank angle={crank} />
      <Leg crank={crank} hip={hip} shoulder={shoulder} side="near" showMuscles={showMuscles} />
      <Hand wrist={BIKE.wrist} angle={forearm} side="near" kind="grip" />
      <LimbPlanes limb={nearArm} side="near" suitTo={0.42} />
    </g>
  );
};
