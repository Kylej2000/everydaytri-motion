import {ThreeCanvas} from '@remotion/three';
import {useMemo} from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, TubeGeometry, Vector3} from 'three';
import {color} from '../brand/tokens';
import {drive, progress} from '../motion/ease';

export type CoursePoint = {readonly km: number; readonly metres: number};

/**
 * A bike course as a solid ribbon, circled by the camera. This is the one
 * place the studio uses 3D: depth shows a climb in a way a flat profile
 * cannot. It costs several times more to render than SVG, so use it for a
 * scene, never a whole video.
 */
export const CourseRelief: React.FC<{
  readonly points: readonly CoursePoint[];
  readonly width: number;
  readonly height: number;
  /** Vertical exaggeration */
  readonly lift?: number;
}> = ({points, width, height, lift = 1}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();

  const {wall, path} = useMemo(() => {
    const total = points[points.length - 1]!.km;
    const peak = Math.max(...points.map((p) => p.metres));
    const path3 = new CatmullRomCurve3(
      points.map((p) => {
        const a = (p.km / total) * Math.PI * 1.75;
        const r = 2.7 + 0.75 * Math.sin(a * 2 + 0.6);
        return new Vector3(Math.cos(a) * r, (p.metres / peak) * 1.7 * lift + 0.08, Math.sin(a) * r * 0.8);
      }),
    );
    const n = 400;
    const position = new Float32Array((n + 1) * 6);
    const shade = new Float32Array((n + 1) * 6);
    const index: number[] = [];
    const [low, high, foot] = [new Color(color.tealDeep), new Color(color.tealLight), new Color(color.ink)];
    for (let i = 0; i <= n; i++) {
      const p = path3.getPoint(i / n);
      const c = low.clone().lerp(high, Math.min(1, p.y / (1.7 * lift)));
      position.set([p.x, p.y, p.z, p.x, 0, p.z], i * 6);
      shade.set([c.r, c.g, c.b, foot.r, foot.g, foot.b], i * 6);
      if (i < n) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(position, 3));
    geometry.setAttribute('color', new BufferAttribute(shade, 3));
    geometry.setIndex(index);
    return {wall: geometry, path: path3};
  }, [points, lift]);

  const line = useMemo(() => new TubeGeometry(path, 400, 0.028, 8), [path]);
  const drawn = progress(frame, 4, durationInFrames * 0.75, drive);
  const rider = path.getPoint(Math.min(0.9999, drawn));
  const turn = -0.5 + (frame / durationInFrames) * 0.9;

  // Draw only the part of the ribbon the rider has reached
  wall.setDrawRange(0, Math.floor(400 * drawn) * 6);
  line.setDrawRange(0, Math.floor(400 * drawn) * 48);

  return (
    <ThreeCanvas width={width} height={height} camera={{fov: 34, position: [0, 6.2, 10.5]}} onCreated={({camera}) => camera.lookAt(0, 0.4, 0)}>
      <group rotation={[0, turn, 0]}>
        <gridHelper args={[11, 22, color.line, '#14242A']} />
        <mesh geometry={wall}>
          <meshBasicMaterial vertexColors side={2} transparent opacity={0.94} />
        </mesh>
        <mesh geometry={line}>
          <meshBasicMaterial color={color.chalk} />
        </mesh>
        <mesh position={rider}>
          <sphereGeometry args={[0.13, 24, 16]} />
          <meshBasicMaterial color={color.chalk} />
        </mesh>
      </group>
    </ThreeCanvas>
  );
};
