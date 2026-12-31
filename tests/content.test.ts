import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {describe, expect, it} from 'vitest';
import {audioManifest} from '../src/audio/manifest';
import {toLines} from '../src/components/Subtitles';
import {HEART_ZONES, formatPace, pedalPushKg, timeInZones, torque, zoneOf} from '../src/data/physics';
import {cadenceDemoSchema} from '../src/videos/cadence-demo/schema';
import {CUTS, DURATION, SCENES} from '../src/videos/cadence-demo/timeline';
import {audioScript} from '../scripts/audio/script';
import {checkSpec, type Probe} from '../scripts/spec';

const root = path.resolve(import.meta.dirname, '..');
const json = (file: string): unknown => JSON.parse(readFileSync(path.join(root, file), 'utf8'));

describe('sports maths', () => {
  it('matches torque = power / angular speed', () => {
    expect(torque(200, 60)).toBeCloseTo(31.83, 2);
    expect(torque(200, 90)).toBeCloseTo(21.22, 2);
    expect(pedalPushKg(200, 60, 170)).toBeCloseTo(19.09, 2);
  });

  it('formats pace and assigns zones', () => {
    expect(formatPace(368)).toBe('6:08');
    expect(formatPace(299.6)).toBe('5:00');
    expect(zoneOf(100, 170, HEART_ZONES)).toBe(1);
    expect(zoneOf(175, 170, HEART_ZONES)).toBe(5);
    expect(timeInZones([100, 100, 175, 175], 170, HEART_ZONES)).toEqual([0.5, 0, 0, 0, 0.5]);
  });
});

describe('CadenceDemo', () => {
  const content = cadenceDemoSchema.parse(json('content/CadenceDemo.json'));

  it('is 15 seconds with no gaps between scenes', () => {
    expect(DURATION).toBe(450);
    const list = Object.values(SCENES);
    list.reduce((at, s) => {
      expect(s.from).toBe(at);
      return s.from + s.duration;
    }, 0);
    expect(list.at(-1)!.from + list.at(-1)!.duration).toBe(DURATION);
    expect(CUTS).toHaveLength(3);
  });

  it('makes a claim its own numbers support', () => {
    // On screen: "A third less push per turn"
    const drop = 1 - pedalPushKg(content.watts, content.fastRpm, content.crankMm) / pedalPushKg(content.watts, content.slowRpm, content.crankMm);
    if (/third/i.test(content.graphTitle.join(' '))) expect(drop).toBeCloseTo(1 / 3, 1);
  });

  it('has a valid audio script and manifest, with the audio file present', () => {
    audioScript.parse(json('content/CadenceDemo.audio.json'));
    const manifest = audioManifest.parse(json('public/audio/CadenceDemo/manifest.json'));
    for (const t of manifest.tracks) {
      expect(readFileSync(path.join(root, 'public', t.file)).length).toBeGreaterThan(1000);
      expect(t.startSeconds + t.durationSeconds).toBeLessThanOrEqual(DURATION / 30 + 0.01);
    }
  });
});

describe('subtitles', () => {
  it('breaks into short lines and starts a new one after a full stop', () => {
    const words = 'Same power. Slow pedalling means a heavier push every turn.'.split(' ').map((text, i) => ({text, start: i, end: i + 0.8}));
    const lines = toLines(words).map((l) => l.map((w) => w.text).join(' '));
    expect(lines[0]).toBe('Same power.');
    for (const l of lines) expect(l.length).toBeLessThanOrEqual(25);
    expect(lines.join(' ')).toBe(words.map((w) => w.text).join(' '));
  });
});

describe('platform spec check', () => {
  const good: Probe = {
    streams: [
      {codec_type: 'video', codec_name: 'h264', width: 1080, height: 1920, r_frame_rate: '30/1', pix_fmt: 'yuv420p'},
      {codec_type: 'audio', codec_name: 'aac'},
    ],
    format: {duration: '15.0'},
  };
  const want = {width: 1080, height: 1920, fps: 30, seconds: 15};

  it('passes a good file and names what is wrong with a bad one', () => {
    expect(checkSpec(good, want)).toEqual([]);
    expect(checkSpec({...good, streams: [{...good.streams[0]!, width: 1920, height: 1080}]}, want)).toHaveLength(2);
    expect(checkSpec({streams: [], format: {duration: '0'}}, want)).toEqual(['no video stream']);
  });
});

describe('cloud workflows', () => {
  const dir = path.join(root, '.github/workflows');
  const files = Object.fromEntries(readdirSync(dir).map((f) => [f, readFileSync(path.join(dir, f), 'utf8')]));

  it('gives the ElevenLabs key to the audio workflow only', () => {
    for (const [name, text] of Object.entries(files)) {
      expect(/secrets\./.test(text), name).toBe(name === 'audio.yml');
    }
  });

  it('never pastes typed input straight into a shell command', () => {
    for (const [name, text] of Object.entries(files)) {
      const commands = text.split('\n').filter((l) => /^\s*(- )?run:|^\s{10,}\S/.test(l) && !/^\s*[A-Z_a-z-]+: /.test(l.replace(/^\s*(- )?run: /, 'RUN ')));
      for (const l of commands) expect(l, name).not.toMatch(/\$\{\{\s*inputs\./);
    }
  });

  it('offers only videos that exist', () => {
    const videos = readdirSync(path.join(root, 'content')).filter((f) => !f.includes('.audio.')).map((f) => f.replace('.json', ''));
    for (const name of ['render.yml', 'audio.yml']) {
      const options = /video:[\s\S]*?options:\n((?:\s+- \w+\n)+)/.exec(files[name]!)![1]!;
      expect([...options.matchAll(/- (\w+)/g)].map((m) => m[1]).sort()).toEqual(videos.sort());
    }
  });
});
