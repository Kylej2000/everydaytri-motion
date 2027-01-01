import {findCues} from '../../audio/cues';
import type {Word} from '../../audio/manifest';
import {video} from '../../brand/tokens';
import {journey} from '../../motion/gait';
import {CUE_ORDER, type CueName, type LabEpisode01Props} from './schema';

/** Used only if a narration is missing: about when each phrase would be spoken */
const ESTIMATE: Record<CueName, number> = {slow: 2.1, start: 4.6, easy: 9, over: 13, deliver: 15.1, oxygen: 16.5, energy: 17.4, sustain: 20, become: 22.7, harder: 26.5, notEvery: 28.4, howSlow: 31.9, aim: 34.3, talk: 35.9, walk: 37.8, smarter: 40.9, brand: 44.1, simple: 45.6};

/** Every moment of the film in seconds, worked out from the recorded voice */
export const labTimeline = (words: readonly Word[], phrases: LabEpisode01Props['cues']) => {
  const cue = words.length > 0 ? findCues(words, CUE_ORDER.map((k) => [k, phrases[k]] as const)) : ESTIMATE;
  const spoken = words.at(-1)?.end ?? 47.2;
  return {
    cue,
    spoken,
    /** When each picture begins. Pictures lead the words by a breath. */
    shot: {
      hook: 0,
      pair: cue.start - 0.5,
      dive: cue.over - 1.25,
      vessel: cue.deliver - 0.55,
      muscle: cue.oxygen - 0.1,
      build: cue.become + 0.55,
      stand: cue.howSlow - 1.05,
      close: cue.brand - 1.15,
    },
    seconds: Math.max(spoken + 2.9, cue.brand + 5.2),
  };
};
export type LabTimeline = ReturnType<typeof labTimeline>;
export const framesOf = (t: LabTimeline) => Math.round(t.seconds * video.fps);

/** The film plays movement a little slower than life, so a step can be enjoyed */
export const SLOW = 0.74;
/** One heartbeat in the film, in seconds */
export const BEAT = 0.92;

/** Seconds of movement at a moment of the film. Inside the chest the runner almost holds still. */
export const moved = ({shot}: LabTimeline, t: number) => {
  const over = 1.5;
  const u = Math.min(1, Math.max(0, (t - shot.dive) / over));
  const slowed = over * (u - 0.95 * (u ** 3 - u ** 4 / 2)) + 0.05 * Math.max(0, t - shot.dive - over);
  return SLOW * (Math.min(t, shot.dive) + slowed);
};

/** Who moves how. `film` seconds are turned into movement seconds by `moved` or SLOW before they get here. */
export const journeysOf = (line: LabTimeline) => {
  const {cue, shot, seconds} = line;
  const m = (t: number) => t * SLOW;
  return {
    /** Starts quick, is told to slow down, then tries too hard */
    hard: journey([{at: 0, gait: 'steadyRun'}, {at: m(cue.slow + 0.5), gait: 'easyJog', over: 0.9}, {at: m(cue.start + 0.5), gait: 'fastRun', over: 1}], 0, m(shot.dive + 3), 0.33),
    easy: journey([{at: 0, gait: 'easyJog'}], 0, m(shot.vessel + 2), 0.12),
    /** On the ground that training built: a comfortable run, a walk, and a run again */
    after: journey([{at: 0, gait: 'easyJog'}, {at: m(cue.walk + 0.3), gait: 'relaxedWalk', over: 1}, {at: m(cue.smarter + 0.2), gait: 'easyJog', over: 1}], 0, m(seconds), 0.2),
  };
};
