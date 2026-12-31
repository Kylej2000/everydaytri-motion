/**
 * Free, synthesised stand-in soundtracks. They prove the audio pipeline and
 * the sync without using ElevenLabs.
 *   npm run audio:placeholder -- FirstBikeWorkout
 */
import {cadenceDemoSchema} from '../../src/videos/cadence-demo/schema';
import * as demo from '../../src/videos/cadence-demo/timeline';
import {segments} from '../../src/data/workout';
import {workoutVideoSchema} from '../../src/videos/workout/schema';
import * as workout from '../../src/videos/workout/timeline';
import {contentFor} from '../lib';
import {createMix, savePlaceholder, type Mix} from './synth';

const at = (frame: number) => frame / 30;

/** Times when either pedal is at its hardest push (crank level), while a cadence is on screen. */
const pushTimes = (rpm: number, crankAtStart: number, from: number, to: number, origin: number) => {
  const degPerSecond = rpm * 6;
  const times: number[] = [];
  const first = (((90 - crankAtStart) % 180) + 180) % 180;
  for (let t = origin + first / degPerSecond; t < to; t += 180 / degPerSecond) if (t >= from) times.push(t);
  return times;
};

const scores: Record<string, () => Mix> = {
  CadenceDemo: () => {
    const {CUTS, DURATION, HOOK_START, SCENES, SECOND_PANEL} = demo;
    const {slowRpm, fastRpm} = cadenceDemoSchema.parse(contentFor('CadenceDemo'));
    const m = createMix(at(DURATION));
    const slow = at(SCENES.compare.from);
    const second = at(SCENES.compare.from + SECOND_PANEL);
    for (const t of [...pushTimes(fastRpm, HOOK_START, 0, slow, 0), ...pushTimes(slowRpm, 0, slow, second, slow), ...pushTimes(fastRpm, 0, second, at(SCENES.graph.from), slow)]) m.pulse(t);
    m.pad(0, 8.2, [110, 164.81, 220, 246.94]);
    m.pad(7.7, 12.1, [87.31, 174.61, 220, 261.63]);
    m.pad(11.6, 15, [98, 196, 246.94, 293.66]);
    for (const cut of CUTS) m.sweep(at(cut));
    return m;
  },

  /** A steady 90 BPM bed. Work intervals add an off-beat and a brighter chord; it is a mood, not a cadence to copy. */
  FirstBikeWorkout: () => {
    const {CUTS, DURATION, SCENES, frameAt, loadAt} = workout;
    const {workout: w} = workoutVideoSchema.parse(contentFor('FirstBikeWorkout'));
    const m = createMix(at(DURATION));
    const beat = 60 / 90;
    const last = at(SCENES.end.from);
    for (let i = 0; i * beat < last; i++) {
      const t = i * beat;
      const load = loadAt(w, t * 30);
      m.pulse(t, i % 2 ? 0.45 : 0.75 + 0.25 * load);
      if (load > 0.5) m.pulse(t + beat / 2, 0.4);
    }
    const A = [110, 164.81, 220, 277.18];
    const F = [92.5, 185, 220, 277.18];
    const D = [73.42, 146.83, 220, 277.18, 369.99];
    const E = [82.41, 164.81, 207.65, 246.94, 329.63];
    m.pad(0, at(SCENES.warmUp.from) + 0.4, A);
    m.pad(at(SCENES.warmUp.from) - 0.2, at(SCENES.main.from) + 0.4, F);
    m.pad(at(SCENES.main.from) - 0.2, at(SCENES.main.from + 165) + 0.4, D);
    m.pad(at(SCENES.main.from + 165) - 0.2, at(SCENES.coolDown.from) + 0.4, E);
    m.pad(at(SCENES.coolDown.from) - 0.2, at(SCENES.summary.from) + 0.4, F);
    m.pad(at(SCENES.summary.from) - 0.2, last + 0.4, D);
    m.pad(last - 0.2, at(DURATION), A, 1.15);
    // A rising note as each work interval starts, a falling one as it eases
    for (const s of segments(w)) {
      if (s.phase === 'work') m.note(at(frameAt(w, s.start)), 440 + 55 * (s.round ?? 1), 0.13);
      if (s.phase === 'recover') m.note(at(frameAt(w, s.start)), 329.63, 0.1);
    }
    [440, 554.37, 659.26].forEach((hz, i) => m.note(last + 0.2 + i * 0.1, hz, 0.12));
    for (const cut of CUTS) m.sweep(at(cut), 0.6);
    return m;
  },
};

const id = process.argv[2] ?? '';
const score = scores[id];
if (!score) throw new Error(`Choose one of: ${Object.keys(scores).join(', ')}`);
savePlaceholder(id, score());
console.log(`Placeholder audio saved for ${id}`);
