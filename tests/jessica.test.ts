import {existsSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {describe, expect, it} from 'vitest';
import {plan as toBuy} from '../scripts/audio/elevenlabs';
import {originalsDir, otherOriginals} from '../scripts/audio/master';
import {audioScript} from '../scripts/audio/script';
import {IN_PARTS, USES_3D} from '../scripts/lib';
import {soundInfo} from '../src/audio/SoundEffects';
import {audioManifest, spokenWords} from '../src/audio/manifest';
import {MIX} from '../src/audio/mix';
import {fitHeadline} from '../src/brand/fit';
import {grid} from '../src/brand/tokens';
import {acts, feels, livelyActs, livelyFeels} from '../src/jessica/act';
import {blink, FEELING} from '../src/jessica/face';
import {WARDROBE} from '../src/jessica/jessica';
import {MOVING, STANCE} from '../src/jessica/poses';
import {len, sub} from '../src/story/form/v';
import {plan, type Pose} from '../src/story/people/pose';
import {scoreAt} from '../src/story/sound/Score';
import {EPISODES} from '../src/videos/jessica/episodes';
import {episodeArc, episodeSounds} from '../src/videos/jessica/sound';
import {episodeTimeline} from '../src/videos/jessica/timeline';

const root = path.resolve(import.meta.dirname, '..');
const json = (file: string): unknown => JSON.parse(readFileSync(path.join(root, file), 'utf8'));

describe('Jessica', () => {
  const bones = (p: Pose) => p.arms.flatMap((a) => [len(sub(a.elbow, a.shoulder)), len(sub(a.wrist, a.elbow))]);

  it('has arms of the same length in every pose', () => {
    const usual = bones(plan(STANCE.stand));
    for (const [name, p] of Object.entries(STANCE)) bones(plan(p)).forEach((b, i) => expect(b, name).toBeCloseTo(usual[i]!, 2));
  });

  it('has a full wardrobe, and wears a helmet to ride and a cap to swim', () => {
    expect(Object.keys(WARDROBE)).toEqual(expect.arrayContaining(['home', 'lounge', 'everyday', 'work', 'swim', 'poolside', 'ride', 'run']));
    expect(WARDROBE.ride.on).toBe('helmet');
    expect(WARDROBE.swim.on).toBe('cap');
  });

  it('keeps her feelings understated', () => {
    for (const [name, e] of Object.entries(FEELING)) for (const v of [e.smile, e.open, e.browIn, e.browOut, e.skew]) expect(Math.abs(v), name).toBeLessThanOrEqual(1);
  });

  it('blinks, but not all the time', () => {
    const open = Array.from({length: 900}, (_, f) => blink(f / 30, 1));
    expect(Math.min(...open)).toBeLessThan(0.3);
    expect(open.filter((o) => o > 0.95).length / open.length).toBeGreaterThan(0.85);
  });

  it('moves without jumping when a stance or a feeling changes', () => {
    for (let f = 1; f < 90; f++) {
      const at = (t: number) => acts(t, [[0, STANCE.atLaptop], [0.8, STANCE.leanBack]]).arms[0].wrist;
      expect(len(sub(at(f / 30), at((f - 1) / 30)))).toBeLessThan(0.05);
      const smile = (t: number) => feels(t, [[0, 'nervous'], [1, 'happy']]).smile;
      expect(Math.abs(smile(f / 30) - smile((f - 1) / 30))).toBeLessThan(0.25);
    }
  });

  it('acts with life, still without jumping, and is never quite still', () => {
    const arms = (t: number) => livelyActs(t, [[0, STANCE.atLaptop], [0.8, STANCE.leanBack]], 0.5, 1, 3);
    const face = (t: number) => livelyFeels(t, [[0, 'nervous'], [1, 'beaming']], 3, 0.3);
    for (let f = 1; f < 90; f++) {
      const [a, b] = [arms(f / 30), arms((f - 1) / 30)];
      expect(len(sub(a.arms[0].wrist, b.arms[0].wrist))).toBeLessThan(0.06);
      expect(Math.abs(face(f / 30).smile - face((f - 1) / 30).smile)).toBeLessThan(0.25);
    }
    expect(len(sub(arms(2.5).arms[0].wrist, arms(3).arms[0].wrist)) + Math.abs(face(2.5).gaze[0] - face(3).gaze[0])).toBeGreaterThan(0);
  });

  it('keeps her hands clear of her hips when she runs', () => {
    for (let i = 0; i < 24; i++) {
      const p = MOVING.jog(i / 24);
      // Beside her, not in front or behind
      p.arms.filter((a) => Math.abs(a.wrist[0] - p.hips[0]) < 0.1).forEach((a) => expect(Math.abs(a.wrist[2] - p.hips[2])).toBeGreaterThan(0.17));
    }
  });
});

describe.each(Object.entries(EPISODES))('Jessica episode %s', (id, content) => {
  const script = audioScript.parse(json(`content/${id}.audio.json`));
  const words = spokenWords(audioManifest.parse(json(`public/audio/${id}/manifest.json`)));
  const line = episodeTimeline(words, content);
  const product = content.shots.some((s) => s.picture ?? s.screens);

  it('has all its sound already, in Ryan’s voice, so a render never buys anything', () => {
    expect(toBuy(script, originalsDir(id), otherOriginals(id)).jobs.every((j) => j.cached)).toBe(true);
    expect(script.voice.voiceId).toBe('EvfUC5EzfWjmoPWebkXG');
  });

  it('follows the voice, with no gap between shots', () => {
    expect(line.shots[0]!.from).toBe(0);
    line.shots.forEach((s, i) => {
      expect(s.to - s.from, s.name).toBeGreaterThan(0.55);
      const next = line.shots[i + 1];
      if (next) expect(next.from, next.name).toBeCloseTo(s.to - next.melt, 5);
    });
    expect(line.seconds).toBeLessThanOrEqual(46);
    expect(line.seconds - line.spoken).toBeGreaterThan(1.5);
  });

  it('lets people meet her before the product, and says she is fictional', () => {
    expect(content.fictional).toMatch(/fictional/i);
    if (product) expect(line.reveal).toBeGreaterThan(line.seconds * 0.3);
  });

  it('leaves every title up long enough to read, in time with the voice', () => {
    for (const t of line.titles) {
      expect(t.to - Math.max(0, t.at.at(-1)!), t.lines.join(' ')).toBeGreaterThan(1.1);
      expect([...t.at].sort((a, b) => a - b)).toEqual([...t.at]);
      expect(t.at.length === 1 || t.at.length === t.lines.length).toBe(true);
      expect(fitHeadline(t.lines, t.size ?? 108, grid.width), t.lines.join(' ')).toBeGreaterThanOrEqual(74);
    }
  });

  it('shows real pictures of the product, and every touch lands while its screen is up', () => {
    for (const n of content.shots.flatMap((s) => [...(s.picture ? [s.picture] : []), ...(s.screens ?? []).map((x) => x.picture)])) expect(existsSync(path.join(root, 'public/product', `${n}.webp`)), n).toBe(true);
    for (const s of line.shots) s.brief.screens.forEach((x, i) => { if (x.tap) expect(x.at + x.tap[2], `touch ${i + 1}`).toBeLessThan(s.brief.screens[i + 1]?.at ?? s.brief.seconds); });
  });

  it('makes no promise, gives no price and never speaks as a customer', () => {
    for (const all of [JSON.stringify([content.shots, content.titles, content.end]), script.narration.map((n) => n.text).join(' ')]) expect(all).not.toMatch(/£|\$|guarantee|lifetime|forever|#1|thousands|customers|members love|changed my life|cheap/i);
  });

  it('keeps small sounds far under the voice, inside their recordings, and each named once', () => {
    const cues = episodeSounds(line);
    expect(new Set(cues.map((c) => c.name)).size).toBe(cues.length);
    for (const c of cues) {
      expect(c.level, c.name).toBeLessThanOrEqual(MIX.voice - 12);
      expect((c.skip ?? 0) + (c.seconds ?? 0), c.name).toBeLessThanOrEqual(soundInfo(c.sound).seconds + 0.05);
      expect(c.at, c.name).toBeGreaterThanOrEqual(0);
    }
  });

  it('has music to the end, and never lets it jump', () => {
    const arc = episodeArc(line);
    expect(script.music!.arrange!.reduce((n, [a, b]) => n + b - a, 0)).toBeGreaterThanOrEqual(line.seconds);
    for (let f = 1; f < line.seconds * 30; f++) expect(Math.abs(scoreAt(arc, words, f / 30) - scoreAt(arc, words, (f - 1) / 30))).toBeLessThan(1.5);
  });

  it('renders with 3D switched on, in parts', () => {
    expect(USES_3D).toEqual(expect.arrayContaining([id, `${id}Sheet`]));
    expect(IN_PARTS).toContain(id);
  });
});

describe('MeetJessicaV2', () => {
  const words = spokenWords(audioManifest.parse(json('public/audio/MeetJessicaV2/manifest.json')));
  const content = EPISODES.MeetJessicaV2!;
  const line = episodeTimeline(words, content);

  it('has the whole hook on screen within two seconds, and the website within twelve', () => {
    expect(line.titles[0]!.lines.join(' ').replaceAll('*', '')).toMatch(/She’s signed up for a triathlon\. She has no idea where to start\./i);
    expect(line.titles[0]!.at.at(-1)!).toBeLessThan(1.6);
    expect(line.shots.find((s) => s.brief.screens.length > 0)!.from).toBeLessThan(12);
  });

  it('lasts 35 to 40 seconds and never goes out of date', () => {
    expect(line.seconds).toBeGreaterThanOrEqual(35);
    expect(line.seconds).toBeLessThanOrEqual(40);
    expect(JSON.stringify(content)).not.toMatch(/January|2027|launch|coming soon/i);
  });
});
