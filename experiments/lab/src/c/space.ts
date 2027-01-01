import gsap from 'gsap';
import {GAITS, mixGait, type Gait} from '../../../../src/motion/gait';
import {RUNNER} from '../../../../src/space/runnerPose';
import {v3, type Camera} from '../../../../src/space/space';

/** The lab floor, in millimetres. Runner x is forward, z is towards the camera. */
export const GROUND = RUNNER.ground;
export const LANE = {easy: 1750, hard: -1750, /** In front of the finished plan */ last: 2700, half: 430} as const;

export const EASY: Gait = mixGait(GAITS.easyJog, GAITS.steadyRun, 0.15);
export const HARD: Gait = GAITS.fastRun;

/**
 * One example runner whose maximum heart rate is 190. Easy settles near 70% of
 * it and hard climbs to about 90%, inside the ACSM bands for moderate and
 * vigorous work.
 */
export const MAX_HEART = 190;
export const heartRate = (kind: 'easy' | 'hard', seconds: number) => (kind === 'easy' ? 96 + 37 * (1 - Math.exp(-seconds / 0.9)) : 96 + 75 * (1 - Math.exp(-seconds / 1.25)));

/** The example week, shared with the other prototypes: three easy runs and one harder one. Minutes. */
export const WEEK = [
  {day: 1, minutes: 30, hard: false},
  {day: 2, minutes: 20, hard: true},
  {day: 4, minutes: 30, hard: false},
  {day: 6, minutes: 45, hard: false},
] as const;
export const WEEKS = 8;

type Shot = {x: number; y: number; z: number; azimuth: number; elevation: number; distance: number; focal: number; cx: number; cy: number};
/**
 * One unbroken camera move, written as a GSAP timeline. Remotion asks for a
 * frame, and the paused timeline is moved to that exact time, so GSAP never
 * runs on a clock of its own.
 */
export const C = {split: 2.5, demand: 3.5, week: 7.5, build: 9.5, end: 11.7, total: 14.6} as const;
const shot: Shot = {x: -150, y: -560, z: LANE.easy, azimuth: 4, elevation: 1, distance: 5200, focal: 2500, cx: 590, cy: 800};
const camera = gsap
  .timeline({paused: true, defaults: {ease: 'power2.inOut'}})
  .to(shot, {azimuth: -6, x: -60, duration: 2.1, ease: 'none'}, 0)
  .to(shot, {x: -420, z: 0, y: -420, azimuth: 13, elevation: 27, distance: 11500, focal: 2950, cx: 690, cy: 815, duration: 1.8, ease: 'power3.inOut'}, 1.9)
  .to(shot, {azimuth: 22, elevation: 25, focal: 3080, cx: 680, duration: 4, ease: 'sine.inOut'}, 3.7)
  .to(shot, {x: 0, y: GROUND, z: 900, azimuth: 0, elevation: 58, distance: 11500, focal: 2300, cx: 540, cy: 840, duration: 1.9, ease: 'power3.inOut'}, C.week - 0.35)
  .to(shot, {azimuth: 20, elevation: 33, distance: 13500, focal: 2150, z: -1300, cy: 800, duration: 2.1, ease: 'power2.inOut'}, C.build - 0.2)
  .to(shot, {x: -260, y: -500, z: LANE.last, azimuth: 15, elevation: 13, distance: 6600, focal: 2250, cx: 560, cy: 880, duration: 2.1, ease: 'power3.inOut'}, C.end - 0.75)
  .to(shot, {azimuth: 19, duration: 1, ease: 'sine.out'}, '>-0.25');
export const cameraOn = (seconds: number): Camera => {
  camera.seek(seconds);
  return {target: v3(shot.x, shot.y, shot.z), azimuth: shot.azimuth, elevation: shot.elevation, distance: shot.distance, focal: shot.focal, centre: {x: shot.cx, y: shot.cy}};
};
