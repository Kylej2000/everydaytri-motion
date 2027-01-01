import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {useMemo} from 'react';
import {AbsoluteFill} from 'remotion';
import type {PerspectiveCamera} from 'three';
import {GAITS} from '../../../../src/motion/gait';
import {runnerPose} from '../../../../src/space/runnerPose';
import {Stage} from '../identity/Lab';
import {makeBody} from './body';
import {makeHeart, makeLungs} from './heart';

const Aim: React.FC<{readonly from: [number, number, number]; readonly to: [number, number, number]; readonly fov: number}> = ({from, to, fov}) => {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  camera.position.set(...from);
  camera.lookAt(...to);
  camera.fov = fov;
  camera.near = 0.02;
  camera.updateProjectionMatrix();
  return null;
};
/** The sculptures on a bench: body from two sides, heart up close */
export const Bench: React.FC = () => {
  const {a, b, heart} = useMemo(() => {
    const [one, two] = [makeBody(), makeBody()];
    one.pose(runnerPose(GAITS.easyJog, 0.1));
    two.pose(runnerPose(GAITS.steadyRun, 0.72));
    two.group.position.set(0, -2.05, 0);
    const h = makeHeart();
    h.beat(0.7);
    return {a: one.group, b: two.group, heart: h.group.add(makeLungs().group)};
  }, []);
  const canvas = {width: 1080, height: 1920, style: {position: 'absolute'} as const};
  return (
    <AbsoluteFill>
      <Stage />
      <div style={{position: 'absolute', left: -260}}>
        <ThreeCanvas {...canvas}><Aim from={[3.2, 0.3, 6]} to={[0, -0.1, 0]} fov={36} /><primitive object={a} /><primitive object={b} /></ThreeCanvas>
      </div>
      <div style={{position: 'absolute', left: 290}}>
        <ThreeCanvas {...canvas}><Aim from={[-0.08, 0.06, 0.75]} to={[0, 0.03, 0]} fov={42} /><primitive object={heart} /></ThreeCanvas>
      </div>
    </AbsoluteFill>
  );
};
