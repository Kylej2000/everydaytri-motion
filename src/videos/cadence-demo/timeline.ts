import {crankDegrees} from '../../motion/cycling';

/** Frames at 30 fps. Shared by the video and the sound, so they cannot drift apart. */
export const DURATION = 450;
export const SCENES = {
  hook: {from: 0, duration: 92},
  compare: {from: 92, duration: 146},
  graph: {from: 238, duration: 116},
  end: {from: 354, duration: 96},
} as const;
export const CUTS = [SCENES.compare.from, SCENES.graph.from, SCENES.end.from] as const;

/** Second panel of the comparison arrives this many frames into the scene. */
export const SECOND_PANEL = 38;

export const HOOK_START = 48;
export const hookCrank = (rpm: number, seconds: number) => crankDegrees(rpm, seconds, HOOK_START);
