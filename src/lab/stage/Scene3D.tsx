import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill} from 'remotion';
import type {Group, PerspectiveCamera} from 'three';
import {video} from '../../brand/tokens';
import type {Lens} from './lens';

/** Points a Three.js camera exactly where a Lab lens looks, so 3D and grains share one space */
export const aimWith = (lens: Lens) => (camera: PerspectiveCamera) => {
  camera.fov = lens.fov;
  camera.up.set(0, 1, 0);
  camera.position.set(...lens.eye);
  camera.lookAt(...lens.target);
  camera.setViewOffset(video.width, video.height, -(lens.shift ?? 0), lens.lift, video.width, video.height);
};

const Aim: React.FC<{readonly set: (camera: PerspectiveCamera) => void}> = ({set}) => {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  camera.near = 0.02;
  camera.far = 80;
  set(camera);
  camera.updateProjectionMatrix();
  return null;
};

/** One Three.js picture. Keep it for moments that need real volume: every frame costs several times a grain frame. */
export const Scene3D: React.FC<{readonly object: Group; readonly aim: (camera: PerspectiveCamera) => void; readonly opacity?: number; readonly zoom?: number}> = ({object, aim, opacity = 1, zoom = 1}) =>
  opacity <= 0 ? null : (
    <AbsoluteFill style={{opacity, scale: String(zoom), transformOrigin: '50% 42%'}}>
      <ThreeCanvas width={video.width} height={video.height}>
        <Aim set={aim} />
        <primitive object={object} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
