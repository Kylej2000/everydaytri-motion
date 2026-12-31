import {interpolate} from 'remotion';
import {segments, totalMinutes, type Workout} from '../../data/workout';
import {progress} from '../../motion/ease';

/** Frames at 30 fps. Shared by the picture and the sound, so they cannot drift apart. */
export const DURATION = 1050;
export const SCENES = {
  hook: {from: 0, duration: 120},
  warmUp: {from: 120, duration: 150},
  main: {from: 270, duration: 330},
  coolDown: {from: 600, duration: 150},
  // One second longer than the ending, so the whole plan can be read or screenshotted
  summary: {from: 750, duration: 180},
  end: {from: 930, duration: 120},
} as const;
export const CUTS = [SCENES.warmUp.from, SCENES.main.from, SCENES.coolDown.from, SCENES.summary.from, SCENES.end.from] as const;

/** Which minute of the workout the video has reached at a frame. */
export const minuteAt = (w: Workout, frame: number) => {
  const total = totalMinutes(w);
  const mainEnds = total - w.coolDown.minutes;
  return interpolate(
    frame,
    [SCENES.warmUp.from + 26, SCENES.main.from + 18, SCENES.coolDown.from - 8, SCENES.coolDown.from + 10, SCENES.summary.from - 14],
    [0, w.warmUp.minutes, mainEnds, mainEnds, total],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
  );
};

/** First frame at or after a minute of the main set. */
export const frameAt = (w: Workout, minute: number) =>
  interpolate(minute, [w.warmUp.minutes, totalMinutes(w) - w.coolDown.minutes], [SCENES.main.from + 18, SCENES.coolDown.from - 8]);

/** 0 easy to 1 working, easing in and out around each work interval. */
export const loadAt = (w: Workout, frame: number) =>
  segments(w)
    .filter((s) => s.phase === 'work')
    .reduce((sum, s) => sum + progress(frame, frameAt(w, s.start) - 6, 16) - progress(frame, frameAt(w, s.start + s.minutes) - 4, 18), 0);

/** Effort (RPE) the athlete feels at a minute. */
export const rpeAt = (w: Workout, minute: number) => {
  const list = segments(w);
  const s = list.find((x) => minute < x.start + x.minutes) ?? list[list.length - 1]!;
  return s.from + ((s.to - s.from) * Math.min(minute - s.start, s.minutes)) / s.minutes;
};

export const roundAt = (w: Workout, minute: number) => {
  const length = w.work.minutes + w.recover.minutes;
  const done = Math.max(0, minute - w.warmUp.minutes) / length;
  const round = Math.min(w.rounds, Math.floor(done) + 1);
  return {round, within: Math.min(1, done - (round - 1))};
};
