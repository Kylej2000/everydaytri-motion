import {existsSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {describe, expect, it} from 'vitest';
import {plan} from '../scripts/audio/elevenlabs';
import {originalsDir} from '../scripts/audio/master';
import {audioScript} from '../scripts/audio/script';
import {IN_PARTS, USES_3D} from '../scripts/lib';
import {soundInfo} from '../src/audio/SoundEffects';
import {audioManifest, spokenWords} from '../src/audio/manifest';
import {MIX} from '../src/audio/mix';
import {fitHeadline} from '../src/brand/fit';
import {grid} from '../src/brand/tokens';
import {scoreAt} from '../src/story/sound/Score';
import {PROMOS} from '../src/videos/promo/promos';
import {promoArc, promoSounds} from '../src/videos/promo/sound';
import {only, promoTimeline} from '../src/videos/promo/timeline';

const root = path.resolve(import.meta.dirname, '..');
const json = (file: string): unknown => JSON.parse(readFileSync(path.join(root, file), 'utf8'));

describe.each(Object.entries(PROMOS))('Promotional film %s', (id, content) => {
  const script = audioScript.parse(json(`content/${id}.audio.json`));
  const words = spokenWords(audioManifest.parse(json(`public/audio/${id}/manifest.json`)));
  const line = promoTimeline(words, content);
  const titles = line.scenes.flatMap((s) => s.titles);

  it('has all its sound already, in Ryan’s voice, so a render never buys anything', () => {
    expect(plan(script, originalsDir(id)).jobs.every((j) => j.cached)).toBe(true);
    expect(script.voice.voiceId).toBe('EvfUC5EzfWjmoPWebkXG');
  });

  it('follows the voice, with no gap between scenes and none too short to read', () => {
    expect(line.scenes[0]!.from).toBe(0);
    line.scenes.forEach((s, i) => {
      expect(s.to - s.from, s.scene.kind).toBeGreaterThan(1.4);
      const next = line.scenes[i + 1];
      if (next) expect(next.from).toBe(s.to);
    });
    expect(line.seconds).toBeLessThanOrEqual(40.5);
    expect(line.seconds - line.spoken).toBeGreaterThan(1.5);
  });

  it('shows the product early, and leaves every title up long enough to read', () => {
    expect(line.reveal).toBeGreaterThan(0);
    expect(line.reveal).toBeLessThan(line.seconds * 0.3);
    for (const t of titles) {
      expect(t.to - Math.max(0, t.at[0]!), t.lines.join(' ')).toBeGreaterThan(1.1);
      expect([...t.at].sort((a, b) => a - b)).toEqual([...t.at]);
      expect(t.at.length === 1 || t.at.length === t.lines.length).toBe(true);
      expect(fitHeadline(t.lines, t.size ?? 118, grid.width), t.lines.join(' ')).toBeGreaterThanOrEqual(76);
    }
  });

  it('shows real pictures of the product, and every touch lands while its screen is up', () => {
    const names = content.scenes.flatMap((s) => (s.kind === 'phone' ? s.screens.map((x) => x.picture) : s.kind === 'athlete' ? [s.session] : s.kind === 'laptop' || s.kind === 'ready' ? [s.picture] : []));
    expect(names.length).toBeGreaterThan(0);
    for (const n of names) expect(existsSync(path.join(root, 'public/product', `${n}.webp`)), n).toBe(true);
    for (const m of only(line, 'phone'))
      m.scene.screens.forEach((s, i) => {
        const next = m.scene.screens[i + 1];
        const until = next ? m.when(next.on, next.late ?? 0) : m.to;
        if (s.tap) expect(m.when(s.on, s.late ?? 0) + s.tap[2], `touch ${i + 1}`).toBeLessThan(until);
      });
  });

  it('only says what everydaytri.com says: no prices, promises, numbers of customers or lifetime access', () => {
    const shown = JSON.stringify(content.scenes);
    for (const all of [shown, script.narration.map((n) => n.text).join(' ')]) expect(all).not.toMatch(/£|\$|guarantee|lifetime|forever|best|#1|free|thousands|customers|members love|cheap/i);
  });

  it('keeps small sounds far under the voice, inside their recordings, and each named once', () => {
    const cues = promoSounds(line);
    expect(new Set(cues.map((c) => c.name)).size).toBe(cues.length);
    for (const c of cues) {
      expect(c.level, c.name).toBeLessThanOrEqual(MIX.voice - 12);
      expect((c.skip ?? 0) + (c.seconds ?? 0), c.name).toBeLessThanOrEqual(soundInfo(c.sound).seconds + 0.05);
      expect(c.at, c.name).toBeGreaterThanOrEqual(0);
    }
  });

  it('has music to the end, and never lets it jump', () => {
    const arc = promoArc(line);
    expect(script.music!.arrange!.reduce((n, [a, b]) => n + b - a, 0)).toBeGreaterThanOrEqual(line.seconds);
    for (let f = 1; f < line.seconds * 30; f++) expect(Math.abs(scoreAt(arc, words, f / 30) - scoreAt(arc, words, (f - 1) / 30))).toBeLessThan(1.5);
  });

  it('renders with 3D switched on, in parts', () => {
    expect(USES_3D).toContain(id);
    expect(USES_3D).toContain(`${id}Sheet`);
    expect(IN_PARTS).toContain(id);
  });
});
