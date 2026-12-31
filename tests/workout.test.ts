import {readFileSync, readdirSync, statSync} from 'node:fs';
import path from 'node:path';
import {describe, expect, it} from 'vitest';
import {audioScript} from '../scripts/audio/script';
import {audioManifest} from '../src/audio/manifest';
import {fitHeadline, headlineEm} from '../src/brand/fit';
import {color, grid} from '../src/brand/tokens';
import {formatRpe, mainSetMinutes, segments, totalMinutes, workoutSchema} from '../src/data/workout';
import {BIKE, HOODS, hoodsPose} from '../src/motion/cycling';
import {dist, flexion} from '../src/motion/vec';
import {workoutVideoSchema} from '../src/videos/workout/schema';
import {CUTS, DURATION, SCENES, frameAt, loadAt, minuteAt, roundAt, rpeAt} from '../src/videos/workout/timeline';

const root = path.resolve(import.meta.dirname, '..');
const json = (file: string): unknown => JSON.parse(readFileSync(path.join(root, file), 'utf8'));
const content = workoutVideoSchema.parse(json('content/FirstBikeWorkout.json'));
const w = content.workout;
const frames = Array.from({length: DURATION}, (_, i) => i);

describe('first bike workout', () => {
  it('is the session in the brief: 8 easy, 3 x (3 moderate + 2 easy), 7 easy, 30 minutes', () => {
    expect([w.warmUp.minutes, w.rounds, w.work.minutes, w.recover.minutes, w.coolDown.minutes]).toEqual([8, 3, 3, 2, 7]);
    expect(mainSetMinutes(w)).toBe(15);
    expect(totalMinutes(w)).toBe(30);
    expect([w.warmUp, w.work, w.recover, w.coolDown].map((b) => formatRpe(b.rpe))).toEqual(['2–3', '5–6', '2–3', '2–3']);
  });

  it('states the same total everywhere', () => {
    expect(content.promise.join(' ')).toContain(`${totalMinutes(w)} minutes`);
  });

  it('draws bars that join up with no gaps', () => {
    const list = segments(w);
    expect(list).toHaveLength(8);
    list.reduce((at, s) => {
      expect(s.start).toBe(at);
      return s.start + s.minutes;
    }, 0);
  });

  it('rejects impossible sessions', () => {
    expect(() => workoutSchema.parse({...w, rounds: 0})).toThrow();
    expect(() => workoutSchema.parse({...w, work: {...w.work, rpe: [6, 5]}})).toThrow();
    expect(() => workoutSchema.parse({...w, work: {...w.work, rpe: [5, 11]}})).toThrow();
  });
});

describe('workout timeline', () => {
  it('is 35 seconds with no gaps between scenes', () => {
    expect(DURATION).toBe(35 * 30);
    const end = Object.values(SCENES).reduce((at, s) => {
      expect(s.from).toBe(at);
      return s.from + s.duration;
    }, 0);
    expect(end).toBe(DURATION);
    expect(CUTS).toHaveLength(5);
  });

  it('keeps the plan on screen for five seconds or more', () => {
    expect(SCENES.summary.duration / 30).toBeGreaterThanOrEqual(5);
  });

  it('moves through the workout in order, and each part plays in its own scene', () => {
    frames.reduce((last, f) => {
      const now = minuteAt(w, f);
      expect(now).toBeGreaterThanOrEqual(last);
      return now;
    }, 0);
    expect(minuteAt(w, SCENES.main.from - 5)).toBeLessThan(8);
    expect(minuteAt(w, SCENES.coolDown.from)).toBe(23);
    expect(minuteAt(w, SCENES.summary.from)).toBe(30);
  });

  it('shows effort in step with the graph', () => {
    for (const s of segments(w)) {
      if (s.phase !== 'work' && s.phase !== 'recover') continue;
      const middle = frameAt(w, s.start + s.minutes / 2);
      expect(minuteAt(w, middle)).toBeCloseTo(s.start + s.minutes / 2, 6);
      expect(loadAt(w, middle), `${s.phase} ${s.round}`).toBeCloseTo(s.phase === 'work' ? 1 : 0, 1);
      expect(roundAt(w, minuteAt(w, middle)).round).toBe(s.round);
    }
    for (const f of frames) expect(loadAt(w, f)).toBeGreaterThanOrEqual(-1e-9);
    for (const f of frames) expect(loadAt(w, f)).toBeLessThanOrEqual(1 + 1e-9);
    expect(rpeAt(w, 0)).toBe(2);
    expect(rpeAt(w, 7.99)).toBeCloseTo(3, 1);
    expect(rpeAt(w, 30)).toBe(2);
  });
});

describe('narration', () => {
  const script = audioScript.parse(json('content/FirstBikeWorkout.audio.json'));

  it('is the approved script, word for word', () => {
    expect(script.narration.map((n) => n.text).join(' ')).toBe(
      'Training for your first triathlon? Try this simple thirty-minute bike session. Start with eight minutes of easy cycling. Then complete three rounds of three minutes at a moderate effort, followed by two minutes easy. You should be working, but always in control. Finish with seven minutes of relaxed cycling. No power meter, no complicated numbers. Just thirty minutes of structured training. Save this workout for your next ride.',
    );
  });

  it('leaves room for each line at a calm reading speed', () => {
    const scenes = [SCENES.hook, SCENES.warmUp, SCENES.main, SCENES.coolDown, SCENES.summary, SCENES.end];
    script.narration.forEach((n, i) => {
      const ends = n.startSeconds + n.text.length / 15;
      expect(ends, n.id).toBeLessThan(script.narration[i + 1]?.startSeconds ?? DURATION / 30);
      // Each line starts while its own scene is on screen
      expect(n.startSeconds * 30, n.id).toBeGreaterThanOrEqual(scenes[i]!.from);
      expect(n.startSeconds * 30, n.id).toBeLessThan(scenes[i]!.from + scenes[i]!.duration);
    });
  });

  it('has no paid audio yet, and its placeholder is present', () => {
    const manifest = audioManifest.parse(json('public/audio/FirstBikeWorkout/manifest.json'));
    for (const t of manifest.tracks) {
      expect(readFileSync(path.join(root, 'public', t.file)).length).toBeGreaterThan(1000);
      expect(t.startSeconds + t.durationSeconds).toBeLessThanOrEqual(DURATION / 30 + 0.01);
    }
  });
});

describe('riding on the brake hoods', () => {
  const poses = Array.from({length: 11}, (_, i) => hoodsPose(i / 10));

  it('keeps the hands still and every bone its own length', () => {
    for (const p of poses) {
      expect(p.wrist).toEqual(HOODS.wrist);
      expect(dist(BIKE.hip, p.shoulder)).toBeCloseTo(HOODS.torso, 3);
      expect(dist(p.shoulder, p.elbow)).toBeCloseTo(HOODS.upperArm, 3);
      expect(dist(p.elbow, p.wrist)).toBeCloseTo(HOODS.forearm, 3);
    }
  });

  it('bends the elbows softly, and a little more when working', () => {
    const bends = poses.map((p) => flexion(p.shoulder, p.elbow, p.wrist));
    for (const b of bends) {
      expect(b).toBeGreaterThan(15);
      expect(b).toBeLessThan(70);
    }
    expect(bends.at(-1)!).toBeGreaterThan(bends[0]!);
  });
});

describe('brand', () => {
  const sources = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(path.join(dir, f)).isDirectory() ? sources(path.join(dir, f)) : [path.join(dir, f)]));
  const files = sources(path.join(root, 'src')).filter((f) => !f.includes('cadence-demo'));

  it('uses the colours measured from the reference video', () => {
    const close = (hex: string, target: string) =>
      [1, 3, 5].every((i) => Math.abs(parseInt(hex.slice(i, i + 2), 16) - parseInt(target.slice(i, i + 2), 16)) <= 12);
    expect(close(color.coral, '#EF6946')).toBe(true);
    expect(close(color.teal, '#51B5B1')).toBe(true);
    expect(close(color.base, '#202D33')).toBe(true);
    expect(close(color.chalk, '#F5F5F3')).toBe(true);
  });

  it('keeps the first demo and its old three-bar logo out of everything else', () => {
    for (const f of files) {
      const code = readFileSync(f, 'utf8');
      if (!f.endsWith('Root.tsx')) expect(code, f).not.toMatch(/cadence-demo/);
      expect(code, f).not.toMatch(/splitBar|SplitWipe|SPLITS|archivo/i);
    }
  });

  it('takes every colour in the shared library from the tokens', () => {
    for (const f of files.filter((x) => /components|charts|videos/.test(x))) {
      expect(readFileSync(f, 'utf8').match(/#[0-9A-Fa-f]{6}\b/g) ?? [], f).toEqual([]);
    }
  });

  it('fits headlines inside the margins, shrinking only when it must', () => {
    expect(headlineEm('*Bike workout.')).toBeCloseTo(headlineEm('BIKE WORKOUT.'));
    expect(fitHeadline(content.hookLines, 112, grid.width)).toBe(112);
    const long = ['Swim workout for everyone.'];
    expect(headlineEm(long[0]!) * fitHeadline(long, 112, grid.width)).toBeLessThanOrEqual(grid.width);
  });
});
