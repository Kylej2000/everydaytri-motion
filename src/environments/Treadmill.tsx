import {AbsoluteFill} from 'remotion';
import {color, scenery, video} from '../brand/tokens';
import {Runner3D, RunnerShadow, type WatchScreen} from '../space/Runner3D';
import {RUNNER, type RunnerPose} from '../space/runnerPose';
import {face, v3, viewFrom, type Camera, type View} from '../space/space';
import {TurboRoom} from './TurboRoom';
import {Weave} from './Weave';

const TOP = RUNNER.ground;
/** Millimetres. The belt is level with the ground outdoors, so the runner needs no change. */
const DECK = {back: -920, front: 900, half: 255, rail: 345, height: 170} as const;
const box = (view: View, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => ({
  top: face(view, [v3(x0, y0, z0), v3(x1, y0, z0), v3(x1, y0, z1), v3(x0, y0, z1)]),
  sides: [z0, z1].map((z) => face(view, [v3(x0, y0, z), v3(x1, y0, z), v3(x1, y1, z), v3(x0, y1, z)])),
  ends: [x0, x1].map((x) => face(view, [v3(x, y0, z0), v3(x, y0, z1), v3(x, y1, z1), v3(x, y1, z0)])),
});

const Post: React.FC<{readonly view: View; readonly side: 1 | -1}> = ({view, side}) => {
  const z = side * (DECK.rail - 20);
  const p = (x: number, y: number) => v3(x, y, z);
  return (
    <g>
      <path d={face(view, [p(800, TOP), p(890, TOP), p(790, TOP - 1120), p(700, TOP - 1120)])} fill={color.carbonLight} />
      <path d={face(view, [p(790, TOP - 1000), p(790, TOP - 930), p(330, TOP - 890), p(330, TOP - 945)])} fill={color.carbon} />
    </g>
  );
};

/** The runner on a treadmill in the training room, for rainy-day episodes. `metres` moves the belt. */
export const RunIndoors: React.FC<{readonly camera: Camera; readonly pose: RunnerPose; readonly metres: number; readonly load: number; readonly screen?: WatchScreen}> = ({camera, pose, metres, load, screen}) => {
  const view = viewFrom(camera);
  // The room's floor is one deck lower than the belt
  const room = viewFrom({...camera, target: v3(camera.target.x, camera.target.y - DECK.height, camera.target.z)});
  const deck = box(view, DECK.back, DECK.front, TOP + 4, TOP + DECK.height, -DECK.rail, DECK.rail);
  const near = view.eye.z >= 0 ? 1 : -1;
  const gap = 460;
  const marks = Array.from({length: 5}, (_, i) => DECK.front - 60 - ((((metres * 1000) % gap) + gap) % gap) - i * gap).filter((x) => x > DECK.back + 40);
  return (
    <AbsoluteFill style={{backgroundColor: color.base}}>
      <TurboRoom view={room} />
      <Weave strength={0.35} />
      <svg width={video.width} height={video.height} style={{position: 'absolute'}}>
        <path d={[...deck.sides, ...deck.ends].join('')} fill={color.carbon} />
        <path d={deck.top} fill={scenery.sill} />
        <path d={face(view, [v3(DECK.back, TOP, -DECK.half), v3(DECK.front - 90, TOP, -DECK.half), v3(DECK.front - 90, TOP, DECK.half), v3(DECK.back, TOP, DECK.half)])} fill={color.ink} />
        <path d={marks.map((x) => face(view, [v3(x, TOP, -DECK.half), v3(x + 14, TOP, -DECK.half), v3(x + 14, TOP, DECK.half), v3(x, TOP, DECK.half)])).join('')} fill={color.line} />
        <Post view={view} side={near === 1 ? -1 : 1} />
        <path d={face(view, [v3(800, TOP - 1110, -DECK.rail), v3(800, TOP - 1110, DECK.rail), v3(700, TOP - 1290, DECK.rail), v3(700, TOP - 1290, -DECK.rail)])} fill={color.carbon} />
        <path d={face(view, [v3(786, TOP - 1135, -210), v3(786, TOP - 1135, 210), v3(716, TOP - 1262, 210), v3(716, TOP - 1262, -210)])} fill={color.tealInk} />
        <RunnerShadow view={view} pose={pose} strength={0.6} sun={v3(0.06, -0.99, 0.1)} />
        <Runner3D view={view} pose={pose} load={load} screen={screen} />
        <Post view={view} side={near} />
      </svg>
    </AbsoluteFill>
  );
};
