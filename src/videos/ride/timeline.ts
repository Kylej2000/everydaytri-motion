import {findCues} from '../../audio/cues';
import type {Word} from '../../audio/manifest';
import {video} from '../../brand/tokens';
import {totalMinutes, type Workout} from '../../data/workout';
import {BIKE} from '../../motion/cycling';
import {clamp, lerp} from '../../motion/vec';
import {EFFORT_ROAD, smoothEffort} from '../../environments/effort';
import type {RideProps} from './schema';

/** Seconds between each round being counted */
export const STEP = 0.17;
/** Seconds a branded wipe takes */
export const WIPE = 0.7;

type CueName = keyof RideProps['cues'];

/** Used only until a narration exists: the pace of a relaxed reader. */
const ESTIMATE: Record<CueName, number> & {end: number} = {
  sweep: 2.1, promise: 3, warmUp: 6, main: 8.9, rounds: 9.6, work: 10.5, recover: 12.6, feel: 14.2, harder: 14.6, control: 16.1, coolDown: 18, simple: 20.9, simpleToo: 22.1, summary: 23.7, save: 26.7, end: 28.6,
};

/** Every moment of the video in seconds, worked out from the recorded voice. */
export const rideTimeline = (words: readonly Word[], phrases: RideProps['cues']) => {
  const order: CueName[] = ['sweep', 'promise', 'warmUp', 'main', 'rounds', 'work', 'recover', 'feel', 'harder', 'control', 'coolDown', 'simple', 'simpleToo', 'summary', 'save'];
  const cue = words.length > 0 ? findCues(words, order.map((k) => [k, phrases[k]] as const)) : ESTIMATE;
  const spoken = words.length > 0 ? words[words.length - 1]!.end : ESTIMATE.end;
  const end = spoken + 0.6;
  return {
    cue,
    spoken,
    /** When each place begins. The picture changes a breath before the words do. */
    shot: {road: 0, effort: cue.warmUp - 0.3, feel: cue.feel - 0.3, away: cue.coolDown - 0.35, room: cue.simple - 0.45, plan: cue.summary - 0.45, end},
    seconds: end + 4.1,
  };
};
export type RideTimeline = ReturnType<typeof rideTimeline>;
export const framesOf = (t: RideTimeline) => Math.round(t.seconds * video.fps);

/** Smooth path through timed values that never overshoots (monotone cubic), so the bike never jerks or rolls back. */
export const through = (points: readonly (readonly [number, number])[], x: number): number => {
  const n = points.length;
  if (x <= points[0]![0]) return points[0]![1];
  if (x >= points[n - 1]![0]) return points[n - 1]![1];
  const slope = points.slice(1).map((p, i) => (p[1] - points[i]![1]) / (p[0] - points[i]![0]));
  const tangent = points.map((_, i) => {
    if (i === 0) return slope[0]!;
    if (i === n - 1) return slope[n - 2]!;
    const [a, b] = [slope[i - 1]!, slope[i]!];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  const i = points.findIndex((p) => p[0] > x) - 1;
  const [p, q] = [points[i]!, points[i + 1]!];
  const h = q[0] - p[0];
  const t = (x - p[0]) / h;
  return (1 + 2 * t) * (1 - t) ** 2 * p[1] + t * (1 - t) ** 2 * h * tangent[i]! + t * t * (3 - 2 * t) * q[1] + t * t * (t - 1) * h * tangent[i + 1]!;
};

/** The minute of the workout the rider has reached while crossing the session. */
export const minuteAt = (w: Workout, {cue, shot}: RideTimeline, seconds: number) => {
  const first = w.warmUp.minutes;
  return through(
    [
      // A short warm-up is joined later, never before it has begun
      [shot.effort, Math.max(0.5, first - 5.4)],
      [cue.main, first - 1.75],
      [cue.work + 0.1, first + 0.15],
      [cue.recover - 0.1, first + w.work.minutes - 0.1],
      [shot.feel, first + w.work.minutes + w.recover.minutes - 0.15],
    ],
    seconds,
  );
};

const SPEED = 24 / 3.6;

/** Metres ridden. Wheels and ground both use it, so tyres never slip. */
export const metresAt = (w: Workout, line: RideTimeline, seconds: number) => {
  const {effort, feel} = line.shot;
  const across = ((minuteAt(w, line, clamp(seconds, effort, feel)) - minuteAt(w, line, effort)) * EFFORT_ROAD.minute) / 1000;
  return SPEED * Math.min(seconds, effort) + across + SPEED * Math.max(0, seconds - feel);
};
export const wheelTurn = (metres: number) => (metres * 1000 * 180) / (Math.PI * BIKE.wheel);

const ease = (t: number) => t * t * (3 - 2 * t);
const between = (seconds: number, from: number, length: number) => ease(clamp((seconds - from) / length, 0, 1));

/** 0 easy to 1 working: lights the muscles and settles the rider a little lower. */
export const loadAt = (w: Workout, line: RideTimeline, seconds: number) => {
  const {shot} = line;
  if (seconds < shot.effort) return 1 - between(seconds, line.cue.sweep + 0.5, 2.5);
  if (seconds < shot.feel - 0.3) {
    const easy = w.recover.rpe[0];
    const level = smoothEffort(w, minuteAt(w, line, seconds)) - easy;
    return clamp((level - 1) / 2.2, 0, 1);
  }
  return lerp(between(seconds, shot.feel - 0.3, 0.5), 0.05, between(seconds, shot.away - 0.1, 1.2));
};

/** Minutes done, for the small session graph in the cool-down. */
export const coolDownMinute = (w: Workout, {shot}: RideTimeline, seconds: number) => {
  const total = totalMinutes(w);
  return lerp(total - w.coolDown.minutes, total, between(seconds, shot.away + 0.5, shot.room - shot.away - 0.9));
};
