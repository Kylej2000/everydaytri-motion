import {findCues} from '../../audio/cues';
import type {Word} from '../../audio/manifest';
import {video} from '../../brand/tokens';
import {CUE_ORDER, type CueName, type WhatIfYouDidProps} from './schema';

/** Used only if a narration is missing: about when each phrase would be spoken */
const ESTIMATE: Record<CueName, number> = {maybe: 3.15, something: 6.6, first: 10.4, fastest: 12.6, equipment: 14.7, certainly: 16.55, journey: 19.7, later: 26.3, imagine: 27.3, ask: 33.2, make: 35.2, brand: 39.4, line: 40.9};

export const SHOTS = ['windowAtDawn', 'shoesByDoor', 'gogglesOnTable', 'bikeInGarage', 'onTheStairs', 'tyingLaces', 'gogglesOn', 'helmetOn', 'doorOpens', 'firstSteps', 'oneLength', 'atTheWall', 'openRoad', 'catchingBreath', 'walkingBreak', 'anotherDay', 'lastStretch', 'overTheLine', 'headland'] as const;
export type ShotName = (typeof SHOTS)[number];

/** How long a picture takes to melt into the next, in seconds. The rest are straight cuts. */
const MELT: Partial<Record<ShotName, number>> = {shoesByDoor: 0.5, gogglesOnTable: 0.3, bikeInGarage: 0.3, onTheStairs: 0.4, tyingLaces: 0.3, firstSteps: 0.5, lastStretch: 0.6, headland: 1.1};

/** Every moment of the film in seconds, worked out from the recorded voice */
export const storyTimeline = (words: readonly Word[], phrases: WhatIfYouDidProps['cues']) => {
  const cue = words.length > 0 ? findCues(words, CUE_ORDER.map((k) => [k, phrases[k]] as const)) : ESTIMATE;
  const spoken = words.at(-1)?.end ?? 49.3;
  // Seven moments of trying, in the long pause after "that's what the journey is for". The two hard ones get the longest looks.
  const months = [['firstSteps', 1], ['oneLength', 0.95], ['atTheWall', 1.35], ['openRoad', 0.9], ['catchingBreath', 1.75], ['walkingBreak', 1.05], ['anotherDay', 1]] as const;
  const [go, arrive] = [cue.journey - 0.15, cue.imagine - 0.1];
  const all = months.reduce((n, [, share]) => n + share, 0);
  const month = (name: (typeof months)[number][0]) => go + ((arrive - go) * months.slice(0, months.findIndex(([m]) => m === name)).reduce((n, [, share]) => n + share, 0)) / all;
  const at: Record<ShotName, number> = {
    windowAtDawn: 0,
    shoesByDoor: cue.maybe - 0.1,
    gogglesOnTable: (cue.maybe + cue.something) / 2,
    bikeInGarage: cue.something - 0.15,
    onTheStairs: cue.first - 1.35,
    tyingLaces: cue.fastest - 0.3,
    gogglesOn: cue.equipment - 0.2,
    helmetOn: (cue.equipment + cue.certainly) / 2 - 0.1,
    doorOpens: cue.certainly - 0.15,
    firstSteps: month('firstSteps'), oneLength: month('oneLength'), atTheWall: month('atTheWall'), openRoad: month('openRoad'), catchingBreath: month('catchingBreath'), walkingBreak: month('walkingBreak'), anotherDay: month('anotherDay'),
    lastStretch: arrive,
    /** So that she crosses just as the sentence ends and the music opens up */
    overTheLine: cue.ask - 4.2,
    headland: cue.ask - 0.55,
  };
  const seconds = spoken + 2.3;
  const shots = SHOTS.map((name, i) => {
    const next = SHOTS[i + 1];
    const melt = i === 0 ? 0 : (MELT[name] ?? 0);
    const from = at[name] - melt / 2;
    const to = next ? at[next] + (MELT[next] ?? 0) / 2 : seconds;
    return {name, from, to, melt};
  });
  return {cue, spoken, at, shots, seconds, /** The sky at the end starts to darken here */ dusk: cue.brand - 0.45};
};
export type StoryTimeline = ReturnType<typeof storyTimeline>;
export const framesOf = (t: StoryTimeline) => Math.round(t.seconds * video.fps);
