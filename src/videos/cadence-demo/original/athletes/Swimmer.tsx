import {useId} from 'react';
import {color} from '../brand/tokens';
import {ARM, LEG, smoothPath} from '../../../../motion/skin';
import {SWIM, swimArm, swimLeg, swimRoll} from '../../../../motion/swimming';
import {add, polar} from '../../../../motion/vec';
import {BareFoot, Hand, Head, LimbPlanes, Neck, TORSO_UPRIGHT, Torso, legLimb} from './Body';

const surfacePoints = (seconds: number, half: number) =>
  Array.from({length: 41}, (_, i) => {
    const x = -half + (i / 40) * half * 2;
    return {
      x,
      y: SWIM.surface + 11 * Math.sin(x / 210 + seconds * 3.1) + 7 * Math.sin(x / 93 + seconds * 4.7),
    };
  });

/** Front crawl, swimming right. Origin is the hip; units are millimetres. Phase 0-1 is one stroke of both arms. */
export const Swimmer: React.FC<{
  readonly phase: number;
  /** Drives the water surface, so it keeps moving independently of the stroke. */
  readonly seconds: number;
  /** Half-width of the water in millimetres. */
  readonly water?: number;
}> = ({phase, seconds, water = 1500}) => {
  const id = useId();
  const roll = swimRoll(phase);
  const shoulder = add({x: 0, y: 0}, polar(-2, SWIM.torso));
  const head = add(shoulder, {x: 178, y: 2 + 4 * roll});
  const near = swimArm(phase, add(shoulder, {x: 14 * roll, y: 22 * roll}));
  const far = swimArm(phase + 0.5, add(shoulder, {x: -14 * roll, y: -22 * roll}));
  const nearLeg = swimLeg(phase, 0);
  const farLeg = swimLeg(phase, 1);
  const surface = surfacePoints(seconds, water);
  const top = smoothPath(surface, false);
  const under = `${top}L${water} 900L${-water} 900Z`;
  return (
    <g>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color.teal} stopOpacity={0.34} />
          <stop offset="0.5" stopColor={color.tealDeep} stopOpacity={0.42} />
          <stop offset="1" stopColor={color.tealInk} stopOpacity={0} />
        </linearGradient>
      </defs>
      <Hand wrist={far.wrist} angle={far.handAngle} side="far" kind="paddle" />
      <LimbPlanes limb={legLimb(far.shoulder, far.elbow, far.wrist, ARM)} side="far" />
      <BareFoot ankle={farLeg.ankle} toe={farLeg.toe} side="far" />
      <LimbPlanes limb={legLimb(farLeg.hip, farLeg.knee, farLeg.ankle, LEG, 0.94)} side="far" suitTo={0.45} />
      <BareFoot ankle={nearLeg.ankle} toe={nearLeg.toe} side="near" />
      <LimbPlanes limb={legLimb(nearLeg.hip, nearLeg.knee, nearLeg.ankle, LEG, 0.94)} side="near" suitTo={0.45} />
      <Neck hip={{x: 0, y: 0}} shoulder={shoulder} head={head} pitch={62} />
      <Head at={head} pitch={62} gear="swim-cap" />
      <Torso hip={{x: 0, y: 0}} shoulder={shoulder} shape={TORSO_UPRIGHT} />
      <Hand wrist={near.wrist} angle={near.handAngle} side="near" kind="paddle" />
      <LimbPlanes limb={legLimb(near.shoulder, near.elbow, near.wrist, ARM)} side="near" />
      <path d={under} fill={`url(#${id})`} />
      <path d={top} fill="none" stroke={color.tealLight} strokeWidth={6} strokeLinecap="round" />
    </g>
  );
};
