import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {root} from '../lib';

/** Sound as numbers: one Float64Array per channel, at 48 kHz. */
export const RATE = 48000;
export type Sound = readonly Float64Array[];

export const db = (gain: number) => 20 * Math.log10(Math.max(gain, 1e-9));
export const gain = (decibels: number) => 10 ** (decibels / 20);

const ffmpeg = (...args: string[]) => execFileSync('npx', ['remotion', 'ffmpeg', '-y', '-loglevel', 'error', ...args], {cwd: root, stdio: ['ignore', 'inherit', 'inherit']});
const scratch = <T>(work: (file: string) => T): T => {
  const dir = mkdtempSync(path.join(tmpdir(), 'edt-audio-'));
  try {
    return work(path.join(dir, 'sound.wav'));
  } finally {
    rmSync(dir, {recursive: true});
  }
};

export const load = (file: string, channels = 2): Sound =>
  scratch((wav) => {
    ffmpeg('-i', file, '-vn', '-ac', String(channels), '-ar', String(RATE), '-c:a', 'pcm_s16le', wav);
    const bytes = readFileSync(wav);
    const at = bytes.indexOf('data') + 8;
    const length = Math.floor((bytes.length - at) / 2 / channels);
    return Array.from({length: channels}, (_, c) => Float64Array.from({length}, (_v, i) => bytes.readInt16LE(at + (i * channels + c) * 2) / 32768));
  });

export const save = (sound: Sound, file: string, kbps: number) =>
  scratch((wav) => {
    const [channels, length] = [sound.length, sound[0]!.length];
    const size = length * channels * 2;
    const out = Buffer.alloc(44 + size);
    out.write('RIFF', 0);
    out.writeUInt32LE(36 + size, 4);
    out.write('WAVEfmt ', 8);
    out.writeUInt32LE(16, 16);
    out.writeUInt16LE(1, 20);
    out.writeUInt16LE(channels, 22);
    out.writeUInt32LE(RATE, 24);
    out.writeUInt32LE(RATE * channels * 2, 28);
    out.writeUInt16LE(channels * 2, 32);
    out.writeUInt16LE(16, 34);
    out.write('data', 36);
    out.writeUInt32LE(size, 40);
    sound.forEach((ch, c) => ch.forEach((v, i) => out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + (i * channels + c) * 2)));
    writeFileSync(wav, out);
    ffmpeg('-i', wav, '-b:a', `${kbps}k`, file);
  });

type Biquad = readonly [number, number, number, number, number];
/** Standard audio filters (RBJ cookbook). */
const biquad = (kind: 'highpass' | 'peak' | 'highshelf', hz: number, q: number, boost = 0): Biquad => {
  const w = (2 * Math.PI * hz) / RATE;
  const [c, a] = [Math.cos(w), Math.sin(w) / (2 * q)];
  const A = 10 ** (boost / 40);
  if (kind === 'highpass') {
    const n = 1 + a;
    return [(1 + c) / 2 / n, -(1 + c) / n, (1 + c) / 2 / n, (-2 * c) / n, (1 - a) / n];
  }
  if (kind === 'peak') {
    const n = 1 + a / A;
    return [(1 + a * A) / n, (-2 * c) / n, (1 - a * A) / n, (-2 * c) / n, (1 - a / A) / n];
  }
  const s = 2 * Math.sqrt(A) * a;
  const n = A + 1 - (A - 1) * c + s;
  return [(A * (A + 1 + (A - 1) * c + s)) / n, (-2 * A * (A - 1 + (A + 1) * c)) / n, (A * (A + 1 + (A - 1) * c - s)) / n, (2 * (A - 1 - (A + 1) * c)) / n, (A + 1 - (A - 1) * c - s) / n];
};
const run = (x: Float64Array, [b0, b1, b2, a1, a2]: Biquad) => {
  const y = new Float64Array(x.length);
  let [x1, x2, y1, y2] = [0, 0, 0, 0];
  for (let i = 0; i < x.length; i++) {
    const v = b0 * x[i]! + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    [x2, x1, y2, y1] = [x1, x[i]!, y1, v];
    y[i] = v;
  }
  return y;
};
export const filter = (sound: Sound, ...bands: Parameters<typeof biquad>[]): Sound => sound.map((ch) => bands.reduce((x, b) => run(x, biquad(...b)), ch));
export const amplify = (sound: Sound, decibels: number): Sound => sound.map((ch) => ch.map((v) => v * gain(decibels)));
export const peak = (sound: Sound) => db(sound.reduce((m, ch) => ch.reduce((n, v) => Math.max(n, Math.abs(v)), m), 0));

/** Loudness as streaming platforms measure it (ITU-R BS.1770, gated), in LUFS. Mono counts as it plays from two speakers. */
export const loudness = (sound: Sound): number => {
  const two = sound.length === 1 ? [sound[0]!, sound[0]!] : sound;
  const k = filter(two, ['highshelf', 1681.97, 0.7072, 4], ['highpass', 38.135, 0.5003]);
  const [size, hop] = [0.4 * RATE, 0.1 * RATE];
  const length = k[0]!.length;
  // A sound shorter than one window is measured whole
  const starts = Array.from({length: Math.max(1, Math.floor((length - size) / hop) + 1)}, (_, i) => i * hop);
  const power = starts.map((s) => {
    const end = Math.min(length, s + size);
    return k.reduce((sum, ch) => {
      let e = 0;
      for (let i = s; i < end; i++) e += ch[i]! ** 2;
      return sum + e / (end - s);
    }, 0);
  });
  const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);
  const lufs = (p: number) => -0.691 + 10 * Math.log10(Math.max(p, 1e-12));
  const loud = power.filter((p) => lufs(p) > -70);
  const gate = lufs(mean(loud)) - 10;
  return lufs(mean(loud.filter((p) => lufs(p) > gate)));
};

/** Evens out loud and quiet words, so speech stays clear on a phone speaker. */
export const compress = (sound: Sound, {threshold, ratio, attack = 0.008, release = 0.16}: {threshold: number; ratio: number; attack?: number; release?: number}): Sound => {
  const [up, down] = [Math.exp(-1 / (attack * RATE)), Math.exp(-1 / (release * RATE))];
  const length = sound[0]!.length;
  const level = new Float64Array(length);
  let held = 0;
  for (let i = 0; i < length; i++) {
    const now = Math.max(...sound.map((ch) => Math.abs(ch[i]!)));
    held = now > held ? up * held + (1 - up) * now : down * held + (1 - down) * now;
    const over = Math.max(0, db(held) - threshold);
    level[i] = gain(-over * (1 - 1 / ratio));
  }
  return sound.map((ch) => ch.map((v, i) => v * level[i]!));
};

/** Takes the edge off sharp "s" and "sh" sounds, which phone speakers exaggerate. Everything else passes untouched. */
export const soften = (sound: Sound, threshold = -25, ratio = 3): Sound => {
  const sharp = filter(sound, ['highpass', 5200, 0.707]);
  const tamed = compress(sharp, {threshold, ratio, attack: 0.001, release: 0.04});
  return sound.map((ch, c) => ch.map((v, i) => v - sharp[c]![i]! + tamed[c]![i]!));
};

/** Catches the last few peaks a few milliseconds ahead, so nothing ever clips. */
export const limit = (sound: Sound, ceiling: number): Sound => {
  const top = gain(ceiling);
  const ahead = Math.round(0.004 * RATE);
  const length = sound[0]!.length;
  const need = new Float64Array(length).map((_, i) => Math.min(1, top / Math.max(1e-9, ...sound.map((ch) => Math.abs(ch[i]!)))));
  const hold = new Float64Array(length).fill(1);
  need.forEach((g, i) => {
    if (g < 1) for (let j = Math.max(0, i - ahead); j <= i; j++) hold[j] = Math.min(hold[j]!, g);
  });
  const release = Math.exp(-1 / (0.06 * RATE));
  const attack = Math.exp(-1 / (0.0011 * RATE));
  let g = 1;
  const smooth = hold.map((h) => (g = h < g ? attack * g + (1 - attack) * h : release * g + (1 - release) * h));
  return sound.map((ch) => ch.map((v, i) => Math.max(-top, Math.min(top, v * smooth[i]!))));
};

/** A quiet join every `length - overlap` seconds, so a short recording becomes one long steady one. */
export const extend = (sound: Sound, seconds: number, overlap = 1.5): Sound => {
  const n = sound[0]!.length;
  const o = Math.round(overlap * RATE);
  return sound.map((ch) => {
    const out = new Float64Array(Math.round(seconds * RATE));
    for (let start = 0; start < out.length; start += n - o) {
      for (let i = 0; i < n && start + i < out.length; i++) {
        const rise = start === 0 ? 1 : Math.min(1, i / o);
        const fall = Math.min(1, (n - i) / o);
        out[start + i]! += ch[i]! * Math.sin((Math.min(rise, fall) * Math.PI) / 2);
      }
    }
    return out;
  });
};

/** Plays a sound faster, which also raises its note. */
export const faster = (sound: Sound, rate: number): Sound =>
  sound.map((ch) =>
    Float64Array.from({length: Math.floor((ch.length - 1) / rate)}, (_, i) => {
      const at = i * rate;
      const n = Math.floor(at);
      return ch[n]! + (ch[n + 1]! - ch[n]!) * (at - n);
    }),
  );
