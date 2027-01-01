import {mkdirSync, mkdtempSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {describe, expect, it} from 'vitest';
import {plan} from '../scripts/audio/elevenlabs';
import {originalsDir, otherOriginals} from '../scripts/audio/master';
import {audioScript} from '../scripts/audio/script';
import {audioManifest, spokenWords} from '../src/audio/manifest';
import {MIX} from '../src/audio/mix';
import {color} from '../src/brand/tokens';
import {RIDES} from '../src/videos/ride/rides';
import {rideSchema} from '../src/videos/ride/schema';
import {cameraFor, type Place} from '../src/videos/ride/shots';
import {rideSounds} from '../src/videos/ride/sound';
import {STEP, WIPE, rideTimeline} from '../src/videos/ride/timeline';

const root = path.resolve(import.meta.dirname, '..');
const json = (file: string): unknown => JSON.parse(readFileSync(path.join(root, file), 'utf8'));
const approved = RIDES.FirstBikeWorkoutV2!;
const scriptOf = (id: string) => audioScript.parse(json(`content/${id}.audio.json`));

/**
 * The owner approved this look and sound as the permanent template. If a test
 * here fails, a change has altered every video made from it: undo it, unless
 * the owner asked for it, and only then update the snapshot.
 */
describe('approved template', () => {
  it('keeps its palette', () => {
    expect(color).toMatchSnapshot();
  });

  it('keeps its sound balance', () => {
    expect(MIX).toMatchSnapshot();
  });

  it('keeps its camera angles, pace and sound cues', () => {
    const line = rideTimeline([], approved.cues);
    const at: [Place, number][] = [
      ['road', 0], ['road', line.cue.sweep + 1.7], ['road', line.shot.effort],
      ['effort', line.shot.effort + 1.6], ['effort', line.cue.rounds], ['effort', line.cue.work + 1],
      ['feel', line.shot.feel], ['feel', line.cue.control + 0.45], ['feel', line.shot.room],
      ['room', line.shot.room], ['plan', line.shot.plan], ['plan', line.seconds],
    ];
    const round = (_: string, v: unknown) => (typeof v === 'number' ? Number(v.toFixed(2)) : v);
    const tidy = (v: unknown) => JSON.parse(JSON.stringify(v, round)) as unknown;
    expect(tidy({STEP, WIPE, shots: line.shot, cameras: at.map(([place, t]) => ({place, ...cameraFor(line, place, t, approved.workout)}))})).toMatchSnapshot();
    expect(tidy(rideSounds(line, approved.workout.rounds))).toMatchSnapshot();
  });
});

describe('every video made from the template', () => {
  for (const [id, content] of Object.entries(RIDES)) {
    it(`${id}: has a script in the brand voice, and sound that fits once recorded`, () => {
      const script = scriptOf(id);
      expect(script.voice).toEqual(scriptOf('FirstBikeWorkoutV2').voice);
      const file = `public/audio/${id}/manifest.json`;
      let manifest;
      try {
        manifest = audioManifest.parse(json(file));
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code === 'ENOENT') return; // Not recorded yet
        throw e;
      }
      // Throws, naming the phrase, if a cue is not in the recording
      const line = rideTimeline(spokenWords(manifest), content.cues);
      const music = manifest.tracks.find((t) => t.kind === 'music');
      if (music) expect(music.durationSeconds, 'music must outlast the video').toBeGreaterThanOrEqual(line.seconds);
    });
  }

  it('refuses words that disagree with the workout, and sessions it cannot show', () => {
    const errors = (change: object) => rideSchema.safeParse({...approved, ...change}).error?.issues.map((i) => i.message).join() ?? '';
    const w = approved.workout;
    expect(errors({})).toBe('');
    expect(errors({workout: {...w, rounds: 4}})).toMatch(/says 30, but the workout is 35.*says 3, but the workout has 4/);
    expect(errors({workout: {...w, rounds: 4}, promise: '35 minutes.', mainTitle: ['2. *Four rounds.']})).toBe('');
    expect(errors({workout: {...w, rounds: 7}})).toMatch(/2 to 5 rounds/);
    expect(errors({workout: {...w, sport: 'run'}})).toMatch(/cyclist/);
  });

  it('sees longer main sets from further back', () => {
    const line = rideTimeline([], approved.cues);
    const far = (rounds: number) => cameraFor(line, 'effort', line.cue.rounds - 0.1, {...approved.workout, rounds}).distance;
    expect(far(4) / far(3)).toBeCloseTo(4 / 3, 2);
  });
});

describe('credits', () => {
  it('buys only the narration for a new video: music already made is reused', () => {
    const script = scriptOf('FirstBikeWorkoutV2');
    const fresh = {...script, narration: [{...script.narration[0]!, text: 'A new workout.', pauses: []}]};
    const p = plan(fresh, originalsDir('SomeNewRide'), otherOriginals('SomeNewRide'));
    expect([p.characters, p.musicSeconds, p.effectSeconds]).toEqual([14, 0, 0]);
    expect(p.jobs.find((j) => j.kind === 'music')).toMatchObject({cached: true, dir: originalsDir('FirstBikeWorkoutV2')});
  });

  it('does not reuse half a recording', () => {
    const shelf = mkdtempSync(path.join(tmpdir(), 'shelf-'));
    mkdirSync(path.join(shelf, 'other'));
    const script = {...scriptOf('FirstBikeWorkoutV2'), music: null};
    const stem = plan(script, path.join(shelf, 'mine')).jobs[0]!.stem;
    writeFileSync(path.join(shelf, 'other', `${stem}.mp3`), 'sound without its word timings');
    expect(plan(script, path.join(shelf, 'mine'), [path.join(shelf, 'other')]).jobs[0]!.cached).toBe(false);
  });
});
