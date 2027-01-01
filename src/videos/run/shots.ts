import {RUN_CAMERAS as view} from '../../environments/runCameras';
import {breathe, cameraAt, type Camera, type Keyframe} from '../../space/space';
import type {RunPlace, RunTimeline} from './timeline';

const from = (base: Camera, change: Partial<Camera>): Camera => ({...base, ...change});
const steady = (t: number) => t;
const release = (t: number) => (t * t * (3 - 2 * t) + 1 - (1 - t) ** 3) / 2;

/** The watch has its own camera, which follows the wrist. Every other place has one unbroken move. */
const keyframes = ({cue, shot, seconds}: RunTimeline): Record<Exclude<RunPlace, 'watch'>, readonly Keyframe[]> => ({
  // Hook: they run towards you, then the camera swings alongside
  hook: [
    {at: 0, camera: from(view.threeQuarter, {azimuth: 58, distance: 4050, centre: {x: 540, y: 1345}})},
    {at: cue.offer - 0.1, camera: from(view.threeQuarter, {azimuth: 50, distance: 4350, centre: {x: 540, y: 1340}}), ease: steady},
    {at: cue.offer + 1.5, camera: from(view.side, {azimuth: 12, distance: 4700, centre: {x: 540, y: 1350}})},
    {at: shot.ease + 0.8, camera: from(view.side, {azimuth: 4, distance: 4900, centre: {x: 540, y: 1350}}), ease: steady},
  ],
  // Running eases into walking, and the camera comes round to meet them
  ease: [
    {at: shot.ease, camera: from(view.side, {azimuth: -18, elevation: 2, distance: 5000, centre: {x: 540, y: 1330}})},
    {at: shot.warm + 0.8, camera: from(view.side, {azimuth: 30, elevation: 1, distance: 4300, centre: {x: 540, y: 1330}}), ease: steady},
  ],
  // A wide morning lane, then closer
  warm: [
    {at: shot.warm, camera: from(view.wide, {azimuth: 34, distance: 8600, centre: {x: 540, y: 1460}})},
    {at: cue.brisk - 0.1, camera: from(view.wide, {azimuth: 38, distance: 7600, centre: {x: 540, y: 1460}}), ease: steady},
    {at: shot.main + 0.8, camera: from(view.threeQuarter, {azimuth: 56, elevation: 2, distance: 5300, centre: {x: 540, y: 1440}})},
  ],
  // Main set: shoes first, up to the runner, then round behind as they walk
  main: [
    {at: shot.main, camera: from(view.feet, {distance: 1380, centre: {x: 560, y: 1400}})},
    {at: cue.rounds - 0.1, camera: from(view.feet, {azimuth: 30, distance: 1500, centre: {x: 560, y: 1400}}), ease: steady},
    {at: cue.run + 0.25, camera: from(view.threeQuarter, {azimuth: 44, distance: 5600, centre: {x: 540, y: 1440}}), ease: release},
    {at: cue.walk, camera: from(view.threeQuarter, {azimuth: 34, distance: 5700, centre: {x: 540, y: 1440}}), ease: steady},
    {at: shot.watch + 0.2, camera: from(view.rear, {azimuth: -58, elevation: 6, distance: 5900, centre: {x: 540, y: 1450}})},
  ],
  effort: [
    {at: shot.effort, camera: from(view.upperBody, {azimuth: 62, distance: 3000, centre: {x: 540, y: 1310}})},
    {at: shot.cool + 0.8, camera: from(view.upperBody, {azimuth: 34, distance: 2650, centre: {x: 540, y: 1300}}), ease: steady},
  ],
  // Following at a distance, falling back as they slow
  cool: [
    {at: shot.cool, camera: from(view.rear, {azimuth: -62, elevation: 7, distance: 5600, centre: {x: 540, y: 1450}})},
    {at: shot.card + 0.8, camera: from(view.rear, {azimuth: -76, elevation: 9, distance: 7400, centre: {x: 540, y: 1450}}), ease: steady},
  ],
  // The card and the ending share one long look, with the athlete low in the frame
  card: [
    {at: shot.card, camera: from(view.wide, {azimuth: 20, elevation: 4, distance: 10800, centre: {x: 540, y: 1655}})},
    {at: shot.end, camera: from(view.wide, {azimuth: 30, elevation: 4, distance: 10600, centre: {x: 540, y: 1655}}), ease: steady},
    {at: seconds, camera: from(view.threeQuarter, {azimuth: 44, elevation: 3, distance: 7300, centre: {x: 540, y: 1565}}), ease: (t) => 1 - (1 - t) ** 2},
  ],
});

export const cameraFor = (line: RunTimeline, place: Exclude<RunPlace, 'watch'>, seconds: number) => breathe(cameraAt(keyframes(line)[place], seconds), seconds);
