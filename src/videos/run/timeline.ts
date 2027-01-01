import {findCues} from '../../audio/cues';
import type {Word} from '../../audio/manifest';
import {video} from '../../brand/tokens';
import {isRunning} from '../../data/run';
import type {Workout} from '../../data/workout';
import {journey, type GaitName, type Journey, type Leg} from '../../motion/gait';
import {clamp, lerp} from '../../motion/vec';
import type {RunProps} from './schema';

/** Seconds a change of place takes */
export const WIPE = 0.7;
/** Seconds the workout card must be readable, so people can screenshot it */
export const CARD_SECONDS = 5;

type CueName = keyof RunProps['cues'];
const ORDER: readonly CueName[] = ['offer', 'reassure', 'whole', 'warmUp', 'brisk', 'main', 'rounds', 'run', 'walk', 'pace', 'effort', 'talk', 'coolDown', 'relaxed', 'total', 'save', 'follow'];

/** Used only until a narration exists: the pace of a relaxed reader. */
const ESTIMATE: Record<CueName, number> & {end: number} = {
  offer: 2.2, reassure: 6.1, whole: 7.6, warmUp: 9.3, brisk: 10.4, main: 12.5, rounds: 13, run: 13.9, walk: 15.4, pace: 17.8, effort: 19.5, talk: 21.3, coolDown: 22.9, relaxed: 24.1, total: 26, save: 31, follow: 32.6, end: 33.9,
};

/** Every moment of the video in seconds, worked out from the recorded voice. */
export const runTimeline = (words: readonly Word[], phrases: RunProps['cues']) => {
  const cue = words.length > 0 ? findCues(words, ORDER.map((k) => [k, phrases[k]] as const)) : ESTIMATE;
  const spoken = words.length > 0 ? words[words.length - 1]!.end : ESTIMATE.end;
  const card = cue.total - 0.45;
  return {
    cue,
    spoken,
    /** When each place begins. The picture changes a breath before the words do. */
    shot: {
      hook: 0,
      ease: cue.reassure - 0.35,
      warm: cue.warmUp - 0.4,
      main: cue.main - 0.4,
      watch: cue.pace - 0.2,
      effort: cue.effort - 0.2,
      cool: cue.coolDown - 0.45,
      card,
      end: Math.max(cue.follow - 0.25, card + 0.35 + CARD_SECONDS),
    },
    seconds: spoken + 3.1,
  };
};
export type RunTimeline = ReturnType<typeof runTimeline>;
export type RunPlace = Exclude<keyof RunTimeline['shot'], 'end'>;
export const PLACES: readonly RunPlace[] = ['hook', 'ease', 'warm', 'main', 'watch', 'effort', 'cool', 'card'];
export const framesOf = (t: RunTimeline) => Math.round(t.seconds * video.fps);

/** When the place after this one starts */
export const leaves = (line: RunTimeline, place: RunPlace) => line.shot[PLACES[PLACES.indexOf(place) + 1]!] ?? line.seconds;

/** The cycle that matches the words: "brisk walk", "easy run" and so on */
const gaitFor = (effort: string): GaitName => (isRunning(effort) ? (effort.startsWith('fast') ? 'fastRun' : effort.startsWith('steady') ? 'steadyRun' : 'easyJog') : effort.startsWith('brisk') ? 'briskWalk' : 'relaxedWalk');

/**
 * How the athlete moves in each place. They change from running to walking as
 * the narrator says so, and the ground always moves with the planted foot.
 */
const plans = ({cue, shot}: RunTimeline, w: Workout): Record<RunPlace, readonly Leg[]> => {
  const [run, walk] = [gaitFor(w.work.effort), gaitFor(w.recover.effort)];
  return {
    hook: [{at: 0, gait: run}],
    ease: [{at: shot.ease, gait: run}, {at: cue.reassure + 0.75, gait: walk, over: 1.35}],
    warm: [{at: shot.warm, gait: gaitFor(w.warmUp.effort)}],
    main: [{at: shot.main, gait: run}, {at: cue.walk, gait: walk, over: 1.25}],
    watch: [{at: shot.watch, gait: run}],
    effort: [{at: shot.effort, gait: run}],
    cool: [{at: shot.cool, gait: 'briskWalk'}, {at: shot.cool + 0.6, gait: gaitFor(w.coolDown.effort), over: 1.6}],
    card: [{at: shot.card, gait: gaitFor(w.coolDown.effort)}],
  };
};
/** Where in the step each place is joined */
const JOIN: Record<RunPlace, number> = {hook: 0.36, ease: 0.1, warm: 0.2, main: 0.9, watch: 0.3, effort: 0.15, cool: 0.4, card: 0.6};

export type Trips = Record<RunPlace, Journey>;
export const tripsOf = (line: RunTimeline, workout: Workout): Trips => {
  const plan = plans(line, workout);
  // Each place goes on moving while the next one wipes over it
  return Object.fromEntries(PLACES.map((p) => [p, journey(plan[p], line.shot[p], leaves(line, p) + WIPE + 0.2, JOIN[p])])) as Trips;
};

/** How far along its road each place is, in metres, so no two look the same */
export const START: Record<RunPlace, number> = {hook: 212, ease: 640, warm: 1180, main: 2035, watch: 2110, effort: 2560, cool: 3300, card: 4105};

const between = (seconds: number, from: number, length: number) => {
  const t = clamp((seconds - from) / length, 0, 1);
  return t * t * (3 - 2 * t);
};

/** Minutes of the whole workout that have passed, for the timeline: each section fills while it is described. */
export const minuteAt = (line: RunTimeline, w: Workout, part: 'warmUp' | 'coolDown', seconds: number) => {
  const before = part === 'warmUp' ? 0 : w.warmUp.minutes + w.rounds * (w.work.minutes + w.recover.minutes);
  const [from, to] = part === 'warmUp' ? [line.cue.warmUp + 0.5, line.shot.main - 0.1] : [line.cue.coolDown + 0.4, line.shot.card - 0.1];
  return before + w[part].minutes * between(seconds, from, to - from);
};

/** Minutes of the main set that have passed. The first round keeps time with the athlete, then the rest follow on. */
export const mainMinuteAt = (line: RunTimeline, w: Workout, seconds: number) => {
  const {cue, shot} = line;
  const round = w.work.minutes + w.recover.minutes;
  const walked = cue.walk + 0.95;
  if (seconds < cue.walk) return w.work.minutes * clamp((seconds - cue.run) / (cue.walk - cue.run), 0, 1);
  if (seconds < walked) return w.work.minutes + w.recover.minutes * clamp((seconds - cue.walk) / (walked - cue.walk), 0, 1);
  return lerp(round, w.rounds * round, clamp((seconds - walked) / (shot.watch - 0.2 - walked), 0, 1));
};
