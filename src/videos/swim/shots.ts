import {SWIM_CAMERAS as view} from '../../environments/swimCameras';
import {breathe, cameraAt, v3, type Camera, type Keyframe} from '../../space/space';
import type {SwimPlace, SwimTimeline} from './timeline';

const from = (base: Camera, change: Partial<Camera>): Camera => ({...base, ...change});
const steady = (t: number) => t;
/** Lets go gently, moves early, lands softly */
const release = (t: number) => (t * t * (3 - 2 * t) + 1 - (1 - t) ** 3) / 2;

/** The whole film as camera positions. Each place has one unbroken move. */
const keyframes = ({cue, shot, seconds}: SwimTimeline): Record<SwimPlace, readonly Keyframe[]> => ({
  // Hook: the swimmer comes at you, then the camera swings round to travel alongside
  hook: [
    {at: 0, camera: from(view.threeQuarter, {target: v3(430, 170, 0), azimuth: 60, distance: 3050, centre: {x: 545, y: 1290}})},
    {at: cue.offer - 0.1, camera: from(view.threeQuarter, {target: v3(400, 170, 0), azimuth: 51, distance: 3350, centre: {x: 545, y: 1285}}), ease: steady},
    {at: cue.offer + 1.5, camera: from(view.underwaterSide, {azimuth: 8, distance: 5000, centre: {x: 540, y: 1270}})},
    {at: shot.wall + 0.8, camera: from(view.underwaterSide, {azimuth: 1, distance: 5200, centre: {x: 540, y: 1270}}), ease: steady},
  ],
  // The wall: swim in, touch, stand up, and move closer to a calm face
  wall: [
    {at: shot.wall, camera: from(view.poolside, {target: v3(640, 0, 0), azimuth: -24, elevation: 14, distance: 6400, centre: {x: 540, y: 1290}})},
    {at: cue.oneLength, camera: from(view.poolside, {target: v3(820, -20, 30), azimuth: -16, elevation: 10, distance: 4700, centre: {x: 600, y: 1270}})},
    {at: shot.warm + 0.8, camera: from(view.poolside, {target: v3(860, -60, 50), azimuth: -9, elevation: 7, distance: 3500, centre: {x: 580, y: 1260}}), ease: steady},
  ],
  warm: [
    {at: shot.warm, camera: from(view.underwaterSide, {azimuth: -16, distance: 5600})},
    {at: shot.main + 0.8, camera: from(view.underwaterSide, {azimuth: 14, distance: 4900}), ease: steady},
  ],
  // Main set: straight down the lane, over to the poolside, then in to the face as it turns to breathe
  main: [
    {at: shot.main, camera: from(view.overhead, {target: v3(200, 60, 0), distance: 6700, centre: {x: 540, y: 1400}})},
    {at: cue.steady - 0.1, camera: from(view.overhead, {target: v3(200, 60, 0), distance: 6300, centre: {x: 540, y: 1400}}), ease: steady},
    {at: cue.steady + 1.35, camera: from(view.poolside, {azimuth: 2, centre: {x: 540, y: 1410}})},
    {at: cue.focus - 0.35, camera: from(view.poolside, {azimuth: 14, distance: 5300, centre: {x: 540, y: 1410}}), ease: steady},
    {at: cue.focus + 0.55, camera: from(view.face, {distance: 2150}), ease: release},
    {at: shot.pull + 0.8, camera: from(view.face, {azimuth: 24, distance: 1950}), ease: steady},
  ],
  pull: [
    {at: shot.pull, camera: from(view.pull, {target: v3(600, 330, 130), azimuth: 34, distance: 3200, centre: {x: 540, y: 1180}})},
    {at: shot.cool + 0.8, camera: from(view.pull, {target: v3(430, 330, 130), azimuth: 16, distance: 3050, centre: {x: 540, y: 1180}}), ease: steady},
  ],
  cool: [
    {at: shot.cool, camera: from(view.wide, {azimuth: -50, elevation: 18, distance: 10200, centre: {x: 540, y: 1340}})},
    {at: shot.card + 0.8, camera: from(view.wide, {azimuth: -30, elevation: 13, distance: 8000, centre: {x: 540, y: 1375}}), ease: steady},
  ],
  // The card and the ending share one long look, with the swimmer low in the frame
  card: [
    {at: shot.card, camera: from(view.underwaterSide, {azimuth: -22, distance: 5900, focal: 1750, centre: {x: 540, y: 1655}})},
    {at: shot.end, camera: from(view.underwaterSide, {azimuth: -4, distance: 5800, focal: 1750, centre: {x: 540, y: 1655}}), ease: steady},
    {at: seconds, camera: from(view.underwaterSide, {azimuth: 14, distance: 5300, focal: 1900, centre: {x: 540, y: 1640}}), ease: (t) => 1 - (1 - t) ** 2},
  ],
});

export const cameraFor = (line: SwimTimeline, place: SwimPlace, seconds: number) => breathe(cameraAt(keyframes(line)[place], seconds), seconds);
