import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import type {AudioManifest} from '../../src/audio/manifest';
import {root} from '../lib';

const RATE = 48000;

/** A small, free synthesiser for placeholder soundtracks. Times are in seconds. */
export const createMix = (seconds: number) => {
  const mix = new Float64Array(Math.ceil(seconds * RATE));
  const add = (at: number, length: number, sample: (t: number) => number) => {
    const start = Math.round(at * RATE);
    for (let i = 0; i < length * RATE; i++) {
      const n = start + i;
      if (n >= 0 && n < mix.length) mix[n]! += sample(i / RATE);
    }
  };
  let seed = 7;
  const noise = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed / 2147483647) * 2 - 1;
  };
  return {
    seconds,
    mix,
    /** Soft low drum with a faint click */
    pulse: (t: number, level = 1) => {
      add(t, 0.22, (x) => level * 0.5 * Math.sin(2 * Math.PI * (46 * x + (62 / 34) * (1 - Math.exp(-34 * x)))) * Math.exp(-x * 19) * Math.min(1, x * 700));
      add(t, 0.03, (x) => level * 0.05 * Math.sin(2 * Math.PI * 2600 * x) * Math.exp(-x * 190));
    },
    /** Rounded mallet note */
    note: (t: number, hz: number, level = 0.12) => add(t, 0.9, (x) => level * Math.exp(-x * 6) * Math.min(1, x * 400) * (Math.sin(2 * Math.PI * hz * x) + 0.25 * Math.sin(4 * Math.PI * hz * x) * Math.exp(-x * 9))),
    /** Slow chord that swells in and out */
    pad: (from: number, to: number, notes: readonly number[], level = 1) => {
      const len = to - from;
      notes.forEach((hz, k) => {
        add(from, len, (x) => {
          const env = Math.min(1, x / 0.9) * Math.min(1, (len - x) / 0.6);
          const drift = 1 + 0.18 * Math.sin(2 * Math.PI * (0.13 + k * 0.05) * x + k);
          return level * (0.055 / (1 + k * 0.35)) * env * drift * (Math.sin(2 * Math.PI * hz * x) + 0.35 * Math.sin(2 * Math.PI * hz * 1.003 * x) + 0.12 * Math.sin(4 * Math.PI * hz * x));
        });
      });
    },
    /** Airy sweep centred on a cut: noise through a filter that opens and closes */
    sweep: (cut: number, level = 1) => {
      let low = 0;
      let band = 0;
      add(cut - 0.42, 0.84, (x) => {
        const shape = Math.sin(Math.PI * (x / 0.84)) ** 2;
        const f = 2 * Math.sin((Math.PI * (300 + 2400 * shape)) / RATE);
        low += f * band;
        band += f * (noise() - low - 0.7 * band);
        return level * 0.16 * shape * band;
      });
    },
  };
};
export type Mix = ReturnType<typeof createMix>;

/** Refuses to touch a video that already has paid audio. */
export const assertNoPaidAudio = (id: string) => {
  const file = path.join(root, 'public/audio', id, 'manifest.json');
  if (existsSync(file) && (JSON.parse(readFileSync(file, 'utf8')) as AudioManifest).source === 'elevenlabs') {
    throw new Error('This video already has ElevenLabs audio. Refusing to replace it with the placeholder.');
  }
};

/** Normalises the mix and saves it with a manifest the video can play. */
export const savePlaceholder = (id: string, {mix, seconds}: Mix) => {
  assertNoPaidAudio(id);
  const dir = path.join(root, 'public/audio', id);
  const fade = 0.35 * RATE;
  let peak = 0;
  mix.forEach((v, i) => {
    mix[i] = v * Math.min(1, (mix.length - i) / fade);
    peak = Math.max(peak, Math.abs(mix[i]!));
  });
  const pcm = Buffer.alloc(44 + mix.length * 2);
  pcm.write('RIFF', 0);
  pcm.writeUInt32LE(36 + mix.length * 2, 4);
  pcm.write('WAVEfmt ', 8);
  pcm.writeUInt32LE(16, 16);
  pcm.writeUInt16LE(1, 20);
  pcm.writeUInt16LE(1, 22);
  pcm.writeUInt32LE(RATE, 24);
  pcm.writeUInt32LE(RATE * 2, 28);
  pcm.writeUInt16LE(2, 32);
  pcm.writeUInt16LE(16, 34);
  pcm.write('data', 36);
  pcm.writeUInt32LE(mix.length * 2, 40);
  mix.forEach((v, i) => pcm.writeInt16LE(Math.round((v / peak) * 0.8 * 32767), 44 + i * 2));
  mkdirSync(dir, {recursive: true});
  const wav = path.join(dir, 'placeholder.wav');
  writeFileSync(wav, pcm);
  execFileSync('npx', ['remotion', 'ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-b:a', '128k', path.join(dir, 'placeholder.mp3')], {cwd: root, stdio: 'inherit'});
  rmSync(wav);
  const manifest: AudioManifest = {
    source: 'placeholder',
    tracks: [{id: 'placeholder', kind: 'music', file: `audio/${id}/placeholder.mp3`, startSeconds: 0, durationSeconds: seconds, volume: 0.9}],
  };
  writeFileSync(path.join(dir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
};
