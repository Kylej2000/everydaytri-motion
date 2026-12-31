import {ARM, LEG} from '../motion/skin';
import {RUN, hipHeight, runArm, runLeg, runMuscles} from '../motion/running';
import {add, polar, type Vec} from '../motion/vec';
import {Glute, Hand, Head, LimbPlanes, MUSCLE, Muscle, Neck, Shoe, TORSO_UPRIGHT, Torso, alongLimb, legLimb} from './Body';

const Leg: React.FC<{readonly phase: number; readonly hip: Vec; readonly side: 'near' | 'far'; readonly showMuscles: boolean; readonly load: number}> = ({phase, hip, side, showMuscles, load}) => {
  const leg = runLeg(phase);
  const limb = legLimb(hip, add(hip, leg.knee), add(hip, leg.ankle), LEG, 1.06);
  const effort = runMuscles(phase);
  return (
    <g>
      <Shoe ankle={limb.c} pitch={leg.pitch} side={side} kind="running" />
      <LimbPlanes limb={limb} side={side} suitTo={0.5} />
      {showMuscles && side === 'near' ? (
        <>
          <Muscle limb={limb} band={MUSCLE.hamstring} effort={effort.hamstring} load={load} />
          <Muscle limb={limb} band={MUSCLE.quad} effort={effort.quad} fibres={5} load={load} />
          <Muscle limb={limb} band={MUSCLE.calf} effort={effort.calf} fibres={3} load={load} />
        </>
      ) : null}
    </g>
  );
};

const Arm: React.FC<{readonly phase: number; readonly shoulder: Vec; readonly side: 'near' | 'far'}> = ({phase, shoulder, side}) => {
  const arm = runArm(phase, shoulder);
  return (
    <g>
      <Hand wrist={arm.wrist} angle={alongLimb(arm.elbow, arm.wrist)} side={side} kind="fist" />
      <LimbPlanes limb={legLimb(arm.shoulder, arm.elbow, arm.wrist, ARM, 0.95)} side={side} suitTo={0.3} />
    </g>
  );
};

/** Runner facing right. Origin is on the ground under the hips; units are millimetres. */
export const Runner: React.FC<{
  /** 0-1 through one full stride (two steps). */
  readonly phase: number;
  readonly showMuscles?: boolean;
  /** How hard the session is, 0 easy to 1 working: colours the muscles. */
  readonly load?: number;
}> = ({phase, showMuscles = true, load = 1}) => {
  const hip = {x: 0, y: -hipHeight(phase)};
  const shoulder = add(hip, polar(-83, RUN.torso));
  const head = add(shoulder, {x: 56, y: -186});
  const near = runLeg(phase);
  const nearLimb = legLimb(hip, add(hip, near.knee), add(hip, near.ankle), LEG, 1.06);
  return (
    <g>
      <Arm phase={phase + 0.5} shoulder={add(shoulder, {x: 14, y: 4})} side="far" />
      <Leg phase={phase + 0.5} hip={add(hip, {x: 6, y: 0})} side="far" showMuscles={false} load={load} />
      <Neck hip={hip} shoulder={shoulder} head={head} pitch={3} />
      <Leg phase={phase} hip={hip} side="near" showMuscles={showMuscles} load={load} />
      <Torso hip={hip} shoulder={shoulder} shape={TORSO_UPRIGHT} />
      <Head at={head} pitch={3} gear="cap" />
      {showMuscles ? <Glute hip={hip} shoulder={shoulder} limb={nearLimb} effort={runMuscles(phase).glute} load={load} /> : null}
      <Arm phase={phase} shoulder={shoulder} side="near" />
    </g>
  );
};
