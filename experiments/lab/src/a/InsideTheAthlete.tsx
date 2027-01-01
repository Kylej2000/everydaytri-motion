import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {useMemo} from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {Matrix4, Mesh, PlaneGeometry, ShaderMaterial, Vector3, type Group, type PerspectiveCamera} from 'three';
import {fontFamily} from '../../../../src/brand/fonts';
import {color} from '../../../../src/brand/tokens';
import {progress} from '../../../../src/motion/ease';
import {GAITS, mixGait} from '../../../../src/motion/gait';
import {clamp, lerp, mod} from '../../../../src/motion/vec';
import {runnerPose} from '../../../../src/space/runnerPose';
import {add3, cross3, mul3} from '../../../../src/space/space';
import {LabMark, Note, Say, SignOff, Stage} from '../identity/Lab';
import {Scale} from '../identity/Scale';
import {LabSound} from '../identity/Sound';
import {makeBody, p3} from './body';
import {makeHeart, makeLungs} from './heart';
import {AFTER, BEFORE, makeMuscle} from './muscle';
import {VESSEL_LENS, followOxygen, makeVessel} from './vessel';

/**
 * Prototype A. One dive through seven orders of magnitude and back: the
 * athlete, the heart, the blood, the muscle fibre, and the athlete again.
 */
export const A_FRAMES = 448;
const T = {push: 62, heart: 112, dive: 166, blood: 184, muscle: 246, back: 362} as const;
const io = Easing.inOut(Easing.cubic);
const sweep = Easing.bezier(0.65, 0, 0.2, 1);

const Aim: React.FC<{readonly set: (camera: PerspectiveCamera) => void}> = ({set}) => {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  set(camera);
  return null;
};
/** One drawing surface. `lift` slides the picture up, which leaves room for words underneath. */
const Scene: React.FC<{readonly object: Group; readonly fov: number; readonly lift?: number; readonly near?: number; readonly opacity?: number; readonly blur?: number; readonly zoom?: number; readonly aim: (camera: PerspectiveCamera) => void}> = ({object, fov, lift = 0, near = 0.02, opacity = 1, zoom = 1, aim}) => (
  <AbsoluteFill style={{opacity, scale: String(zoom), transformOrigin: '50% 42%'}}>
    <ThreeCanvas width={1080} height={1920}>
      <Aim
        set={(camera) => {
          camera.fov = fov;
          camera.near = near;
          camera.far = 80;
          camera.setViewOffset(1080, 1920, 0, lift, 1080, 1920);
          aim(camera);
          camera.updateProjectionMatrix();
        }}
      />
      <primitive object={object} />
    </ThreeCanvas>
  </AbsoluteFill>
);

/** Strides slow almost to a stop while the camera is inside, so the chest holds still */
const strides = (f: number) => {
  let phase = 0.02;
  for (let i = 0; i < f; i++) phase += lerp(1, 0.05, progress(i, T.push, 44, io)) * ((GAITS.easyJog.cadence * 0.7) / 120 / 30);
  return phase;
};

const shadow = () => {
  const m = new Mesh(
    new PlaneGeometry(2.6, 1.3),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);}',
      fragmentShader: 'varying vec2 vUv; void main(){float d = length((vUv - 0.5) * 2.0); gl_FragColor = vec4(0.02, 0.035, 0.045, 0.62 * pow(max(0.0, 1.0 - d), 1.6));}',
    }),
  );
  m.rotation.x = -Math.PI / 2;
  return m;
};

const Athlete: React.FC<{readonly part: 'in' | 'out'}> = ({part}) => {
  const f = useCurrentFrame();
  const world = useMemo(() => {
    const [body, heart, lungs] = [makeBody(), makeHeart(), makeLungs()];
    const chest = heart.group.clone(false).add(heart.group, lungs.group);
    chest.matrixAutoUpdate = false;
    body.group.add(chest, shadow());
    return {body, heart, lungs, chest};
  }, []);
  const out = part === 'out';
  const g = f - T.back;
  const quick = mixGait(GAITS.steadyRun, GAITS.fastRun, 0.15);
  const pose = out ? runnerPose(quick, 0.3 + (g * quick.cadence * 0.74) / 120 / 30) : runnerPose(GAITS.easyJog, strides(f));
  world.body.pose(pose);

  // The heart sits a little to the athlete's left, and moves with the chest
  const frame = pose.frame(0.72);
  const left = mul3(frame.right, -1);
  const up = cross3(left, frame.belly);
  const axis = up.y < 0 ? up : mul3(up, -1);
  const seat = add3(add3(add3(pose.hips, mul3(pose.axis, 352)), mul3(frame.belly, 16)), mul3(left, 6));
  const v = (d: {x: number; y: number; z: number}) => new Vector3(d.x, -d.y, d.z);
  world.chest.matrix.copy(new Matrix4().makeBasis(v(left), v(axis), v(frame.belly)).scale(new Vector3(1.12, 1.12, 1.12)).setPosition(...p3(seat)));
  world.heart.beat(mod(f / 30 / 0.8, 1));
  const heartAt = new Vector3(...p3(seat)).add(v(left).multiplyScalar(0.008));

  const near = out ? 1 - progress(f, T.back - 4, 38, io) : progress(f, T.push, 54, sweep);
  const dive = out ? 0 : progress(f, T.dive - 8, 26, Easing.in(Easing.quad));
  const open = out ? 0.095 * (1 - progress(f, T.back + 2, 26, io)) : 0.095 * progress(f, T.push + 12, 38, Easing.out(Easing.cubic));
  const orbit = out ? lerp(72, 32, progress(f, T.back - 2, 56, io)) : lerp(26, 40, clamp(f / T.push, 0, 1)) + 30 * near + 5 * progress(f, T.heart, 60, io);
  const target = new Vector3(0.02, 0.98, 0).lerp(heartAt, near);
  const distance = lerp(Math.exp(lerp(Math.log(6.25), Math.log(0.72), near)), 0.16, dive);
  const [az, el] = [(orbit * Math.PI) / 180, (lerp(4, 9, near) * Math.PI) / 180];
  const along = new Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  const eye = target.clone().add(along.clone().multiplyScalar(distance));
  const sight = eye.clone().sub(heartAt).normalize();
  for (const m of Object.values(world.body.materials)) {
    m.uniforms.uCut!.value = open;
    (m.uniforms.uCutAt!.value as Vector3).copy(heartAt).add(sight.clone().multiplyScalar(-0.02));
    (m.uniforms.uCutAlong!.value as Vector3).copy(sight);
  }
  world.chest.visible = open > 0.002;
  return (
    <Scene
      object={world.body.group}
      fov={30}
      lift={lerp(215, 165, near)}
      opacity={out ? 1 : 1 - progress(f, T.blood - 8, 10, io)}
      aim={(camera) => {
        camera.position.copy(eye);
        camera.lookAt(target);
      }}
    />
  );
};

const Blood: React.FC = () => {
  const f = useCurrentFrame();
  const vessel = useMemo(makeVessel, []);
  const time = (frame: number) => (frame - T.blood + 12) / 30;
  const t = time(f);
  const spot = useMemo(() => followOxygen(vessel, time(T.blood + 10), time(T.muscle - 4)), [vessel])(t);
  return (
    <>
      <Scene object={vessel.group} fov={VESSEL_LENS} opacity={progress(f, T.blood - 10, 10, io) * (1 - progress(f, T.muscle - 4, 14, io))} zoom={1 + 0.5 * progress(f, T.muscle - 10, 20, Easing.in(Easing.cubic))} aim={(camera) => vessel.update(t, camera)} />
      <Label text="Oxygen" at={[950, 1000]} to={[spot.x, spot.y]} from={T.blood + 10} until={T.muscle - 4} />
    </>
  );
};

const weeksAt = (f: number) => progress(f, T.muscle + 34, 62, Easing.inOut(Easing.sin));
const Muscle: React.FC = () => {
  const f = useCurrentFrame();
  const muscle = useMemo(makeMuscle, []);
  const t = (f - T.muscle) / 30;
  muscle.update(t, weeksAt(f));
  const settle = progress(f, T.muscle - 8, 46);
  return (
    <Scene
      object={muscle.group}
      fov={34}
      lift={170}
      opacity={progress(f, T.muscle - 6, 14, io) * (1 - progress(f, T.back - 10, 12, io))}
      zoom={1 + 1.4 * progress(f, T.back - 12, 14, Easing.in(Easing.quad))}
      aim={(camera) => {
        const turn = lerp(-0.34, 0.2, progress(f, T.muscle - 8, 130, Easing.inOut(Easing.sin)));
        const far = lerp(9, 21, settle);
        camera.position.set(Math.sin(turn) * far, lerp(1.6, 0.5, settle), Math.cos(turn) * far);
        camera.lookAt(0, 0, 0);
      }}
    />
  );
};

const words = {fontFamily, letterSpacing: '-0.02em'} as const;
/** A name and a fine line to the thing it names */
const Label: React.FC<{readonly text: string; readonly at: readonly [number, number]; readonly to: readonly [number, number]; readonly from: number; readonly until: number}> = ({text, at, to, from, until}) => {
  const f = useCurrentFrame();
  const p = progress(f, from, 18) * (1 - progress(f, until - 8, 8));
  // The line leaves from the side of the word that faces the thing, never through the letters
  const inward = to[0] < at[0] ? -1 : 1;
  const [x, y] = [at[0] + inward * (text.length * 21 + 14), at[1] - 12];
  return p <= 0 ? null : (
    <svg width={1080} height={1920} style={{position: 'absolute', opacity: Math.min(1, p * 1.5), filter: `drop-shadow(0 0 14px ${color.ink})`}}>
      <path d={`M${x} ${y}L${lerp(x, to[0], p)} ${lerp(y, to[1], p)}`} stroke={color.chalk} strokeWidth={2.5} strokeLinecap="round" />
      <circle cx={to[0]} cy={to[1]} r={7 * p} fill={color.chalk} />
      <text x={at[0]} y={at[1]} textAnchor={to[0] < at[0] ? 'end' : 'start'} fill={color.chalk} style={{...words, fontWeight: 600, fontSize: 36}}>{text}</text>
    </svg>
  );
};

/** Words stay readable over a full picture: the dark comes up from below */
const Floor: React.FC<{readonly opacity: number}> = ({opacity}) => <AbsoluteFill style={{opacity, background: `linear-gradient(to bottom, ${color.ink} 0%, rgba(22,30,37,0.86) 14%, rgba(22,30,37,0.45) 19%, rgba(22,30,37,0) 27%, rgba(22,30,37,0) 52%, rgba(22,30,37,0.9) 68%, ${color.ink} 78%)`}} />;

export const InsideTheAthlete: React.FC<{readonly audio?: boolean}> = ({audio = true}) => {
  const f = useCurrentFrame();
  const inside = progress(f, T.push + 16, 30, io) * (1 - progress(f, T.back + 14, 30, io));
  // Width of the picture in metres, on a log scale
  const metres = 10 ** interpolate(f, [0, T.push, T.push + 50, T.dive + 2, T.blood + 4, T.muscle - 6, T.muscle + 30, T.back - 10, T.back + 2, T.back + 34], [0.25, 0.25, -0.66, -0.68, -4.3, -4.34, -5.14, -5.15, -0.6, 0.25], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad)});
  const later = progress(f, T.muscle + 46, 14);
  const showWeek = progress(f, T.muscle + 26, 14) * (1 - progress(f, T.back - 14, 10));
  return (
    <AbsoluteFill>
      <Stage y={760} warm={0.5 * progress(f, T.push, 50) * (1 - progress(f, T.muscle - 10, 20))} />
      {f < T.blood + 3 ? <Athlete part="in" /> : null}
      {f >= T.muscle - 6 && f < T.back + 3 ? <Muscle /> : null}
      {f >= T.blood - 10 && f < T.muscle + 11 ? <Blood /> : null}
      {f >= T.back - 6 ? <AbsoluteFill style={{opacity: progress(f, T.back - 6, 12, io)}}><Athlete part="out" /></AbsoluteFill> : null}
      <Floor opacity={inside} />
      <AbsoluteFill style={{opacity: inside, background: `linear-gradient(to right, rgba(22,30,37,0.82) 0%, rgba(22,30,37,0.55) 16%, rgba(22,30,37,0) 30%)`}} />
      <AbsoluteFill style={{opacity: showWeek, background: `linear-gradient(to bottom, ${color.ink} 0%, rgba(22,30,37,0.94) 19%, rgba(22,30,37,0.7) 23%, rgba(22,30,37,0) 30%)`}} />
      <Scale metres={metres} opacity={progress(f, T.push - 6, 20) * (1 - progress(f, T.back + 28, 12))} />
      <Label text="Heart" at={[905, 560]} to={[640, 735]} from={T.heart + 2} until={T.dive + 4} />
      <svg width={1080} height={1920} style={{position: 'absolute', opacity: showWeek}}>
        <text x={950} y={420} textAnchor="end" fill={color.chalk} style={{...words, fontWeight: 300, fontSize: 64, fontVariantNumeric: 'tabular-nums'}}>
          <tspan opacity={1 - later}>Week 1</tspan>
        </text>
        <text x={950} y={420} textAnchor="end" fill={color.chalk} opacity={later} style={{...words, fontWeight: 300, fontSize: 64}}>
          Weeks <tspan style={{fontWeight: 700}}>later</tspan>
        </text>
      </svg>
      <LabMark />
      <Note opacity={progress(f, T.heart - 8, 14) * (1 - progress(f, T.muscle + 20, 10))}>Simplified anatomy</Note>
      <Note opacity={showWeek}>{`Average gain in studies ${Math.round((AFTER / BEFORE - 1) * 100)}%: Mølmen et al., 2025`}</Note>
      <SignOff from={T.back + 44} />
      <Say
        lines={[
          {text: 'Why running *slower*', from: 0, to: T.push + 6},
          {text: 'can help you run *faster*', from: 8, to: T.push + 8},
          {text: 'Regular easy running helps', from: T.push + 34, to: T.dive + 8, size: 62},
          {text: 'your heart pump *more per beat*', from: T.push + 42, to: T.dive + 10, size: 55},
          {text: 'That blood carries *oxygen*', from: T.blood + 2, to: T.muscle - 2, size: 62},
          {text: 'to the muscles doing the work', from: T.blood + 10, to: T.muscle, size: 55},
          {text: 'Muscle builds more *mitochondria*', from: T.muscle + 14, to: T.back - 8, size: 52},
          {text: 'They use oxygen to release energy', from: T.muscle + 30, to: T.back - 6, size: 38, gap: 14, tone: color.mist},
          {text: 'In time, the *same effort*', from: T.back + 27, to: 9999, size: 62},
          {text: 'can carry you *faster*', from: T.back + 35, to: 9999, size: 62},
        ]}
      />
      {audio ? <LabSound cues={[{name: 'push', sound: 'whoosh-low', at: 2.2, level: -29}, {name: 'dive', sound: 'whoosh', at: 5.6, level: -30}, {name: 'blood', sound: 'underwater', at: 6, seconds: 2.4, level: -31, fadeIn: 0.4, fadeOut: 0.6}, {name: 'weeks', sound: 'chime', at: 9.3, level: -28}, {name: 'weeks-end', sound: 'chime-3', at: 11.3, level: -29}, {name: 'back', sound: 'swish', at: 11.9, level: -31}]} /> : null}
    </AbsoluteFill>
  );
};
