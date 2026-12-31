/**
 * Free, synthesised stand-in audio for the demo: a soft pulse on every pedal
 * push, a low pad and a sweep on each cut. It proves the audio pipeline and
 * the sync without using ElevenLabs.
 */
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import type {AudioManifest} from '../../src/audio/manifest';
import {cadenceDemoSchema} from '../../src/videos/cadence-demo/schema';
import {CUTS, DURATION, HOOK_START, SCENES, SECOND_PANEL} from '../../src/videos/cadence-demo/timeline';
import {contentFor, root} from '../lib';

const RATE = 48000;
const FPS = 30;
const seconds = DURATION / FPS;
const {slowRpm, fastRpm} = cadenceDemoSchema.parse(contentFor('CadenceDemo'));
const dir = path.join(root, 'public/audio/CadenceDemo');
const manifestFile = path.join(dir, 'manifest.json');
if (existsSync(manifestFile) && (JSON.parse(readFileSync(manifestFile, 'utf8')) as AudioManifest).source === 'elevenlabs') {
  throw new Error('This video already has ElevenLabs audio. Refusing to replace it with the placeholder.');
}

const mix = new Float64Array(Math.ceil(seconds * RATE));
const add = (at: number, length: number, sample: (t: number) => number) => {
  const start = Math.round(at * RATE);
  for (let i = 0; i < length * RATE; i++) {
    const n = start + i;
    if (n >= 0 && n < mix.length) mix[n]! += sample(i / RATE);
  }
};

/** Times when either pedal is at its hardest push (crank level), while a cadence is on screen. */
export const pushTimes = (rpm: number, crankAtStart: number, from: number, to: number, origin: number) => {
  const degPerSecond = rpm * 6;
  const times: number[] = [];
  const first = (((90 - crankAtStart) % 180) + 180) % 180;
  for (let t = origin + first / degPerSecond; t < to; t += 180 / degPerSecond) if (t >= from) times.push(t);
  return times;
};

const at = (frame: number) => frame / FPS;
const slow = at(SCENES.compare.from);
const second = at(SCENES.compare.from + SECOND_PANEL);
const pulses = [
  ...pushTimes(fastRpm, HOOK_START, 0, slow, 0),
  ...pushTimes(slowRpm, 0, slow, second, slow),
  ...pushTimes(fastRpm, 0, second, at(SCENES.graph.from), slow),
];
for (const t of pulses) {
  add(t, 0.22, (x) => 0.5 * Math.sin(2 * Math.PI * (46 * x + (62 / 34) * (1 - Math.exp(-34 * x)))) * Math.exp(-x * 19) * Math.min(1, x * 700));
  add(t, 0.03, (x) => 0.05 * Math.sin(2 * Math.PI * 2600 * x) * Math.exp(-x * 190));
}

// Pad: an open fifth that lifts by a tone for the graph and settles on the end card
const chords = [
  {from: 0, to: 8.2, notes: [110, 164.81, 220, 246.94]},
  {from: 7.7, to: 12.1, notes: [87.31, 174.61, 220, 261.63]},
  {from: 11.6, to: 15, notes: [98, 196, 246.94, 293.66]},
];
for (const {from, to, notes} of chords) {
  const len = to - from;
  notes.forEach((hz, k) => {
    add(from, len, (x) => {
      const env = Math.min(1, x / 0.9) * Math.min(1, (len - x) / 0.6);
      const drift = 1 + 0.18 * Math.sin(2 * Math.PI * (0.13 + k * 0.05) * x + k);
      return (0.055 / (1 + k * 0.35)) * env * drift * (Math.sin(2 * Math.PI * hz * x) + 0.35 * Math.sin(2 * Math.PI * hz * 1.003 * x) + 0.12 * Math.sin(4 * Math.PI * hz * x));
    });
  });
}

// Sweep on each cut: noise through a filter that opens and closes with the wipe
let seed = 7;
const noise = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed / 2147483647) * 2 - 1;
};
for (const cut of CUTS) {
  let low = 0;
  let band = 0;
  add(at(cut) - 0.42, 0.84, (x) => {
    const p = x / 0.84;
    const shape = Math.sin(Math.PI * p) ** 2;
    const f = 2 * Math.sin((Math.PI * (300 + 2400 * shape)) / RATE);
    low += f * band;
    band += f * (noise() - low - 0.7 * band);
    return 0.16 * shape * band;
  });
}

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
  tracks: [{id: 'placeholder', kind: 'music', file: 'audio/CadenceDemo/placeholder.mp3', startSeconds: 0, durationSeconds: seconds, volume: 0.9}],
};
writeFileSync(manifestFile, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Placeholder audio: ${pulses.length} pedal pulses over ${seconds}s`);
