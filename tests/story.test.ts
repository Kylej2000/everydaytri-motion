import {readFileSync} from 'node:fs';
import path from 'node:path';
import {describe, expect, it} from 'vitest';
import {plan} from '../scripts/audio/elevenlabs';
import {RATE, load} from '../scripts/audio/dsp';
import {originalsDir} from '../scripts/audio/master';
import {audioScript} from '../scripts/audio/script';
import {audioManifest, spokenWords} from '../src/audio/manifest';
import {MIX} from '../src/audio/mix';
import {soundInfo} from '../src/audio/SoundEffects';
import {CROSSING} from '../src/story/shots/outside';
import {STORY_MIX, scoreAt, speech} from '../src/story/sound/Score';
import {fitStory} from '../src/story/type/Words';
import {whatIfYouDidSchema} from '../src/videos/story/schema';
import {storyArc, storySounds} from '../src/videos/story/sound';
import {storyTimeline} from '../src/videos/story/timeline';

const root = path.resolve(import.meta.dirname, '..');
const json = (file: string): unknown => JSON.parse(readFileSync(path.join(root, file), 'utf8'));
const content = whatIfYouDidSchema.parse(json('content/WhatIfYouDid.json'));
const script = audioScript.parse(json('content/WhatIfYouDid.audio.json'));
const words = spokenWords(audioManifest.parse(json('public/audio/WhatIfYouDid/manifest.json')));
const line = storyTimeline(words, content.cues);
const arc = storyArc(line);

describe('What If You Actually Did It?', () => {
  it('has all its sound already, in Ryan’s voice, so a render never buys anything', () => {
    expect(plan(script, originalsDir('WhatIfYouDid')).jobs.every((j) => j.cached)).toBe(true);
    expect(script.voice.voiceId).toBe('EvfUC5EzfWjmoPWebkXG');
  });

  it('follows the voice, with no gap between pictures and none too short to read', () => {
    const cues = Object.values(line.cue);
    expect([...cues].sort((a, b) => a - b)).toEqual(cues);
    line.shots.forEach((s, i) => {
      expect(s.to - s.from, s.name).toBeGreaterThan(0.8);
      const next = line.shots[i + 1];
      if (next) expect(next.from, next.name).toBeLessThanOrEqual(s.to + 1e-6);
    });
    expect(line.shots.at(-1)!.to).toBe(line.seconds);
    expect(line.seconds - line.spoken).toBeGreaterThan(2);
    expect(line.seconds).toBeLessThan(45.5);
  });

  it('lets the music speak in the pauses, and steps it back gently under words', () => {
    const spoken = speech(words);
    const quiet = spoken[0]!;
    expect(scoreAt(arc, words, (quiet.start + quiet.end) / 2)).toBeLessThan(scoreAt(arc, words, 0) - 3);
    const {at} = line;
    // The wordless months, and the moment after the line
    for (const t of [at.openRoad, at.catchingBreath]) expect(scoreAt(arc, words, t), `music at ${t}`).toBeGreaterThan(scoreAt(arc, words, at.tyingLaces + 1) + 2);
    // Never a jump: less than 1.5 dB from one frame to the next
    for (let f = 1; f < line.seconds * 30; f++) expect(Math.abs(scoreAt(arc, words, f / 30) - scoreAt(arc, words, (f - 1) / 30))).toBeLessThan(1.5);
    expect(STORY_MIX.under).toBeGreaterThan(-9);
  });

  it('saves the loudest music for the finish line, and has enough of it to end softly', () => {
    expect(script.music!.arrange!.reduce((n, [a, b]) => n + b - a, 0)).toBeGreaterThanOrEqual(line.seconds);
    const music = load(path.join(root, 'public/audio/WhatIfYouDid/music.mp3'), 1)[0]!;
    const loud = (second: number) => {
      let sum = 0;
      for (let i = 0; i < RATE; i += 4) sum += (music[second * RATE + i] ?? 0) ** 2;
      return 10 * Math.log10(sum / (RATE / 4) + 1e-9) + scoreAt(arc, words, second + 0.5);
    };
    const all = Array.from({length: Math.floor(line.seconds)}, (_, s) => loud(s));
    const peak = all.indexOf(Math.max(...all));
    expect(peak).toBeGreaterThanOrEqual(Math.floor(line.at.overTheLine + CROSSING));
    expect(peak).toBeLessThan(line.at.headland);
  });

  it('keeps real sounds far under the voice, inside their recordings, and silent at the end', () => {
    const cues = storySounds(line);
    expect(new Set(cues.map((c) => c.name)).size).toBe(cues.length);
    for (const c of cues) {
      expect(c.level, c.name).toBeLessThanOrEqual(MIX.voice - 12);
      expect((c.skip ?? 0) + (c.seconds ?? 0), c.name).toBeLessThanOrEqual(soundInfo(c.sound).seconds + 0.05);
      expect(c.at, c.name).toBeGreaterThanOrEqual(0);
    }
  });

  it('asks and never pushes: no selling, no promises, and every title fits', () => {
    const titles = [content.question, content.wanted, content.figured, content.journey, content.imagine, content.year];
    for (const lines of titles) expect(fitStory(lines, 84)).toBeGreaterThanOrEqual(62);
    expect(fitStory(content.whyNot, 176)).toBeGreaterThanOrEqual(150);
    expect([...titles, content.whyNot, content.endLines].flat().join(' ')).not.toMatch(/£|\$|free|subscribe|sign up|guarantee|no excuses|must/i);
  });
});
