import {findCues} from '../../audio/cues';
import type {Word} from '../../audio/manifest';
import {video} from '../../brand/tokens';
import {POOL} from '../../environments/Pool';
import type {Stroke} from '../../environments/Water';
import {clamp, lerp} from '../../motion/vec';
import {crawlPlan, mixPlan, restPlan, solvePose, type SwimmerPose} from '../../space/swimmerPose';
import type {SwimProps} from './schema';

/** Seconds a change of place takes */
export const WIPE = 0.7;
/** Seconds the workout card must be readable, so people can screenshot it */
export const CARD_SECONDS = 5;

type CueName = keyof SwimProps['cues'];
const ORDER: readonly CueName[] = ['offer', 'distance', 'reassure', 'oneLength', 'warmUp', 'warmRest', 'main', 'count', 'steady', 'mainRest', 'focus', 'breathing', 'strokes', 'coolDown', 'coolRest', 'total', 'save', 'follow'];

/** Used only until a narration exists: the pace of a relaxed reader. */
const ESTIMATE: Record<CueName, number> & {end: number} = {
  offer: 2, distance: 3, reassure: 4.9, oneLength: 6.6, warmUp: 9.3, warmRest: 11.7, main: 14.8, count: 15.6, steady: 16.4, mainRest: 18, focus: 20, breathing: 20.5, strokes: 21.6, coolDown: 23.6, coolRest: 25.3, total: 27.4, save: 31.5, follow: 33, end: 34.4,
};

/** Every moment of the video in seconds, worked out from the recorded voice. */
export const swimTimeline = (words: readonly Word[], phrases: SwimProps['cues']) => {
  const cue = words.length > 0 ? findCues(words, ORDER.map((k) => [k, phrases[k]] as const)) : ESTIMATE;
  const spoken = words.length > 0 ? words[words.length - 1]!.end : ESTIMATE.end;
  const card = cue.total - 0.45;
  return {
    cue,
    spoken,
    /** When each place begins. The picture changes a breath before the words do. */
    shot: {
      hook: 0,
      wall: cue.reassure - 0.35,
      warm: cue.warmUp - 0.4,
      main: cue.main - 0.4,
      pull: cue.strokes - 0.4,
      cool: cue.coolDown - 0.45,
      card,
      end: Math.max(cue.follow - 0.25, card + 0.35 + CARD_SECONDS),
    },
    seconds: spoken + 3.1,
  };
};
export type SwimTimeline = ReturnType<typeof swimTimeline>;
export type SwimPlace = Exclude<keyof SwimTimeline['shot'], 'end'>;
export const framesOf = (t: SwimTimeline) => Math.round(t.seconds * video.fps);

/** An easy, unhurried stroke: about 55 arm strokes a minute, just under a metre a second. */
export const RATE = 0.46;
export const SPEED = 950;

const ease = (t: number) => t * t * (3 - 2 * t);
const between = (seconds: number, from: number, length: number) => ease(clamp((seconds - from) / length, 0, 1));

/** From hips to fingertips when the leading hand reaches the wall */
const REACH = 1235;
/** The point in the stroke when that is the left hand, at full stretch */
const TOUCH_PHASE = 0.64;
/** When the leading hand touches the wall */
export const touchAt = ({cue, shot}: SwimTimeline) => Math.min(shot.wall + 1.75, cue.oneLength - 0.15);
/** 0 swimming to 1 standing */
export const restAt = (line: SwimTimeline, seconds: number) => between(seconds, touchAt(line) - 0.05, 1.25);

/** Where in the stroke the swimmer is. Timed so the head turns to breathe as the narrator says so. */
export const phaseAt = (line: SwimTimeline, place: SwimPlace, seconds: number) => {
  if (place === 'hook') return 0.1 + RATE * seconds;
  if (place === 'wall') return 2 + TOUCH_PHASE + RATE * Math.min(0, seconds - touchAt(line));
  return 20 + 0.6 + RATE * (seconds - line.cue.breathing - 0.2);
};

/** Where each scene joins the pool, in millimetres from the start wall */
const JOIN: Record<Exclude<SwimPlace, 'wall'>, number> = {hook: 5600, warm: 6400, main: 5200, pull: 11500, cool: 12500, card: 8200};
export const positionAt = (line: SwimTimeline, place: SwimPlace, seconds: number) =>
  place === 'wall' ? POOL.length - REACH - SPEED * Math.max(0, touchAt(line) - seconds) : JOIN[place] + SPEED * (seconds - line.shot[place]);

export const poseAt = (line: SwimTimeline, place: SwimPlace, seconds: number): SwimmerPose => {
  const swim = crawlPlan(phaseAt(line, place, seconds));
  if (place !== 'wall') return solvePose(swim);
  return solvePose(mixPlan(swim, restPlan(REACH, seconds, POOL.floor), restAt(line, seconds), 62));
};

/** What the water does round the swimmer. It settles once they stand. */
export const strokeAt = (line: SwimTimeline, place: SwimPlace, seconds: number): Stroke | null =>
  place === 'wall' && seconds > touchAt(line) - 0.05 ? null : {phase: phaseAt(line, place, seconds), rate: RATE, speed: SPEED, seconds};

/** 0 easy to 1 working: lights the muscles */
export const loadAt = (line: SwimTimeline, place: SwimPlace, seconds: number) => {
  if (place === 'main') return lerp(0.25, 0.8, between(seconds, line.cue.steady - 0.4, 1));
  return {hook: 0.7, wall: 0.1, warm: 0.1, pull: 0.85, cool: 0.05, card: 0.1}[place];
};

/** Lengths done, as the blocks fill. A whole set passes in the time it takes to describe it. */
export const lengthsAt = (from: number, to: number, count: number, seconds: number) => {
  const t = clamp((seconds - from) / (to - from), 0, 1) * count;
  // Each length is swum, then there is a pause at the wall
  const whole = Math.floor(t);
  return Math.min(count, whole + ease(clamp((t - whole) / 0.72, 0, 1)));
};
