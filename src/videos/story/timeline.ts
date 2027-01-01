import {findCues} from '../../audio/cues';
import type {Word} from '../../audio/manifest';
import {video} from '../../brand/tokens';
import {CUE_ORDER, type CueName, type WhatIfYouDidProps} from './schema';

/** Used only if a narration is missing: about when each phrase would be spoken */
const ESTIMATE: Record<CueName, number> = {maybe: 4.3, something: 8.2, first: 12.4, fastest: 15.4, equipment: 17.6, certainly: 19.55, journey: 23.1, later: 31.5, ask: 38.3, make: 41, brand: 46, line: 47.5};

export const SHOTS = ['windowAtDawn', 'shoesByDoor', 'gogglesOnTable', 'bikeInGarage', 'onTheStairs', 'tyingLaces', 'gogglesOn', 'helmetOn', 'doorOpens', 'firstSteps', 'oneLength', 'openRoad', 'longGrass', 'walkingBreak', 'anotherDay', 'lastStretch', 'overTheLine', 'headland'] as const;
export type ShotName = (typeof SHOTS)[number];

/** How long a picture takes to melt into the next, in seconds. The rest are straight cuts. */
const MELT: Partial<Record<ShotName, number>> = {shoesByDoor: 0.7, gogglesOnTable: 0.4, bikeInGarage: 0.4, onTheStairs: 0.5, tyingLaces: 0.3, firstSteps: 0.6, lastStretch: 0.7, headland: 1.1};

/** Every moment of the film in seconds, worked out from the recorded voice */
export const storyTimeline = (words: readonly Word[], phrases: WhatIfYouDidProps['cues']) => {
  const cue = words.length > 0 ? findCues(words, CUE_ORDER.map((k) => [k, phrases[k]] as const)) : ESTIMATE;
  const spoken = words.at(-1)?.end ?? 49.3;
  // Six moments of trying, in the long pause after "that's what the journey is for"
  const [go, arrive] = [cue.journey - 0.15, cue.later - 0.2];
  const month = (i: number) => go + ((arrive - go) * i) / 6;
  const at: Record<ShotName, number> = {
    windowAtDawn: 0,
    shoesByDoor: cue.maybe - 0.1,
    gogglesOnTable: (cue.maybe + cue.something) / 2,
    bikeInGarage: cue.something - 0.15,
    onTheStairs: cue.first - 1.2,
    tyingLaces: cue.fastest - 0.3,
    gogglesOn: cue.equipment - 0.2,
    helmetOn: (cue.equipment + cue.certainly) / 2 - 0.1,
    doorOpens: cue.certainly - 0.15,
    firstSteps: month(0), oneLength: month(1), openRoad: month(2), longGrass: month(3), walkingBreak: month(4), anotherDay: month(5),
    lastStretch: arrive,
    overTheLine: cue.later + 2.05,
    headland: cue.ask - 0.9,
  };
  const seconds = spoken + 3.45;
  const shots = SHOTS.map((name, i) => {
    const next = SHOTS[i + 1];
    const melt = i === 0 ? 0 : (MELT[name] ?? 0);
    const from = at[name] - melt / 2;
    const to = next ? at[next] + (MELT[next] ?? 0) / 2 : seconds;
    return {name, from, to, melt};
  });
  return {cue, spoken, at, shots, seconds, /** The sky at the end starts to darken here */ dusk: cue.brand - 0.5};
};
export type StoryTimeline = ReturnType<typeof storyTimeline>;
export const framesOf = (t: StoryTimeline) => Math.round(t.seconds * video.fps);
