import {lerp3, v3, type Camera} from '../space/space';

/**
 * Camera positions round a swimmer, for any swimming video. Origin is the hips
 * and the surface is y = 0, so a camera with its eye above 0 is out of the water.
 * `y` is where the swimmer sits on screen; words normally need the space above 950.
 */
const camera = (target: readonly [number, number, number], azimuth: number, elevation: number, distance: number, focal: number, y: number, x = 540): Camera => ({target: v3(...target), azimuth, elevation, distance, focal, centre: {x, y}});

export const SWIM_CAMERAS = {
  /** Side-on, under the water */
  underwaterSide: camera([170, 200, 0], 0, -2.5, 5600, 2350, 1210),
  /** Coming towards you, from a little below */
  threeQuarter: camera([260, 170, 0], 54, -5, 4300, 2350, 1230, 560),
  /** Going away, from behind and below */
  behind: camera([0, 190, 0], -48, -4, 4700, 2350, 1220, 530),
  /** Out of the water, from the side of the pool */
  poolside: camera([170, 0, 0], 16, 19, 5700, 2500, 1230),
  /** Straight down the lane */
  overhead: camera([180, 60, 0], -90, 80, 6000, 2350, 1270),
  /** High and wide, with the hall behind */
  wide: camera([900, 0, 0], -38, 15, 9200, 2000, 1260),
  /** Face and breathing, at the surface */
  face: camera([690, 10, 40], 30, 11, 1850, 2500, 1220, 560),
  /** The hand catching and pulling the water */
  pull: camera([640, 300, 150], 22, -2, 2300, 2350, 1200, 560),
} as const satisfies Record<string, Camera>;

/** Moves a camera along with something that has moved, such as a swimmer standing up at the wall */
export const follow = (c: Camera, to: Camera['target'], share = 1): Camera => ({...c, target: lerp3(c.target, to, share)});
