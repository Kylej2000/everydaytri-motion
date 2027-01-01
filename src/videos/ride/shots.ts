import {breathe, cameraAt, v3, type Camera, type Keyframe} from '../../space/space';
import {mainSetMinutes, type Workout} from '../../data/workout';
import type {RideTimeline} from './timeline';

const shot = (target: readonly [number, number, number], azimuth: number, elevation: number, distance: number, focal: number, y: number, x = 540): Camera => ({
  target: v3(...target),
  azimuth,
  elevation,
  distance,
  focal,
  centre: {x, y},
});

/** Lets go gently, moves early, lands softly */
const release = (t: number) => (t * t * (3 - 2 * t) + 1 - (1 - t) ** 3) / 2;
const steady = (t: number) => t;
const push = (t: number) => t ** 2.4;

/** Close on the cranks. The picture cuts between two places here, while the pedals keep turning. */
const PEDALS = shot([20, -40, 60], 15, 4, 1750, 2900, 1080);
const KNEE = shot([70, -400, 60], 24, 2, 1750, 2900, 1180);

export type Place = 'road' | 'effort' | 'feel' | 'room' | 'plan';

/** The whole film as camera positions. Each place has one unbroken move. */
const keyframes = ({cue, shot: at, seconds}: RideTimeline, wide: number): Record<Place, readonly Keyframe[]> => ({
  // Hook: the rider comes at you, then the camera swings round to travel alongside
  road: [
    {at: 0, camera: shot([220, -640, 0], 56, 3, 3700, 2900, 1275, 560)},
    {at: cue.sweep - 0.1, camera: shot([210, -620, 0], 47, 3, 4050, 2900, 1280, 555), ease: steady},
    {at: cue.sweep + 1.7, camera: shot([90, -450, 0], 4, 4, 5250, 3000, 1290)},
    {at: at.effort - 0.55, camera: shot([90, -440, 0], -2, 4, 5000, 3000, 1290), ease: steady},
    {at: at.effort, camera: PEDALS, ease: push},
  ],
  // Warm-up to the first round: out from the pedals, back to see all three rounds, in again to ride one
  effort: [
    {at: at.effort, camera: PEDALS},
    {at: at.effort + 1.6, camera: shot([150, -330, 0], -4, 7, 7600, 3000, 1100, 500), ease: release},
    {at: cue.main - 0.1, camera: shot([300, -330, 0], -14, 8, 8200, 2900, 1090, 480), ease: steady},
    {at: cue.rounds - 0.1, camera: shot([8200 * wide, -100, 0], -52, 17, 22500 * wide, 1500, 1180, 585)},
    {at: cue.work, camera: shot([7300 * wide, -100, 0], -50, 16.5, 21800 * wide, 1500, 1180, 585), ease: steady},
    {at: cue.work + 0.95, camera: shot([300, -420, 0], -10, 7, 8600, 2900, 1070, 520)},
    {at: at.feel - 0.5, camera: shot([350, -380, 0], 6, 7, 8300, 2900, 1070, 520), ease: steady},
    {at: at.feel, camera: KNEE, ease: push},
  ],
  // Effort: up from the working leg to a calm face, then round behind as the rider goes
  feel: [
    {at: at.feel, camera: KNEE},
    {at: cue.control - 0.45, camera: shot([60, -420, 60], 36, 2, 1800, 2900, 1180, 560), ease: steady},
    {at: cue.control + 0.45, camera: shot([300, -830, 0], 50, 1, 2850, 3000, 1290, 560)},
    {at: at.away - 0.3, camera: shot([300, -820, 0], 46, 1.5, 2950, 3000, 1290, 550), ease: steady},
    {at: at.away + 0.75, camera: shot([90, -420, 0], -60, 9, 5400, 3000, 1290, 540)},
    {at: at.room + 0.7, camera: shot([90, -420, 0], -70, 11, 7400, 3000, 1250, 540), ease: steady},
  ],
  room: [
    {at: at.room, camera: shot([150, -470, 0], 33, 7, 6300, 3000, 1270, 560)},
    {at: at.plan + 0.7, camera: shot([150, -470, 0], 20, 6, 5700, 3000, 1270, 550), ease: steady},
  ],
  // The plan and the ending share one long look at the road, with the rider low in the frame
  plan: [
    {at: at.plan, camera: shot([90, -440, 0], -24, 2, 14200, 3000, 1690, 540)},
    {at: at.end, camera: shot([90, -440, 0], -8, 2, 13400, 3000, 1688, 540), ease: steady},
    {at: seconds, camera: shot([90, -440, 0], 14, 2, 10400, 3000, 1672, 540), ease: (t) => 1 - (1 - t) ** 2},
  ],
});

/** The wide shot was composed for a 15-minute main set. Longer sets are seen from further back, so every round fits. */
const WIDE_SHOT_MINUTES = 15;

export const cameraFor = (line: RideTimeline, place: Place, seconds: number, workout: Workout) =>
  breathe(cameraAt(keyframes(line, mainSetMinutes(workout) / WIDE_SHOT_MINUTES)[place], seconds), seconds);
