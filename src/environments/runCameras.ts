import {DEG} from '../motion/vec';
import type {RunnerPose} from '../space/runnerPose';
import {add3, mul3, sub3, v3, type Camera} from '../space/space';

/**
 * Camera positions round a runner, for any run video. The ground is y = 261 and
 * the hips are near y = -640. `y` is where the target sits on screen; words
 * normally need the space above 900.
 */
const camera = (target: readonly [number, number, number], azimuth: number, elevation: number, distance: number, focal: number, y: number, x = 540): Camera => ({target: v3(...target), azimuth, elevation, distance, focal, centre: {x, y}});

export const RUN_CAMERAS = {
  /** Side-on, whole body */
  side: camera([0, -560, 0], 0, 1.5, 5200, 2350, 1330),
  /** Coming towards you */
  threeQuarter: camera([0, -560, 0], 52, 1, 4700, 2350, 1320),
  /** Following from behind */
  rear: camera([0, -560, 0], -70, 6, 5200, 2350, 1320),
  /** Small in the landscape */
  wide: camera([0, -520, 0], 26, 5, 9800, 2100, 1400),
  /** Shoes on the ground, as each foot lands and lifts */
  feet: camera([10, 110, 0], 24, 9, 1600, 2350, 1400),
  /** Head, shoulders and arms */
  upperBody: camera([20, -960, 0], 42, 2, 2700, 2350, 1300),
} as const satisfies Record<string, Camera>;

/** Looking down at the watch through the runner's own eyes. Use it with `glance` in runnerPose. */
export const watchCamera = (pose: RunnerPose): Camera => {
  const [, left] = pose.arms;
  const at = add3(left.elbow, mul3(sub3(left.wrist, left.elbow), 0.86));
  const eye = add3(pose.head.ear, add3(mul3(pose.head.face, 90), v3(0, -40, 0)));
  const out = sub3(eye, at);
  const distance = Math.hypot(out.x, out.y, out.z);
  return {target: at, azimuth: Math.atan2(out.x, out.z) / DEG, elevation: Math.asin(-out.y / distance) / DEG, distance, focal: 1500, centre: {x: 540, y: 1250}};
};
