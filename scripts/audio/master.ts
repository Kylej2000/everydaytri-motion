import {copyFileSync, mkdirSync, readdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {MIX} from '../../src/audio/mix';
import type {AudioManifest, AudioTrack, Word} from '../../src/audio/manifest';
import {root} from '../lib';
import {RATE, amplify, compress, filter, gain, limit, load, loudness, peak, save, soften, type Sound} from './dsp';
import type {AudioScript} from './script';

/** Paid recordings, exactly as ElevenLabs returned them. Never edited, never deleted. */
export const originalsDir = (id: string) => path.join(root, 'audio/originals', id);

/** Recordings made for every other video, where an identical request is found and reused. */
export const otherOriginals = (id: string) => {
  const all = path.join(root, 'audio/originals');
  return readdirSync(all).filter((d) => d !== id && d !== 'library').map((d) => path.join(all, d));
};

type Pause = {readonly after: string; readonly seconds: number};

/** Adds breath between sentences by opening up the quietest moment after a word. Words after it move later by the same amount. */
export const addPauses = (sound: Sound, words: readonly Word[], pauses: readonly Pause[]): {sound: Sound; words: Word[]} => {
  let from = 0;
  const cuts = pauses.map(({after, seconds}) => {
    const i = words.findIndex((w, n) => n >= from && w.text === after);
    if (i === -1) throw new Error(`Pause after "${after}": that word is not in the narration, or the pauses are out of order`);
    from = i + 1;
    const start = Math.round((words[i]!.start + (words[i]!.end - words[i]!.start) * 0.4) * RATE);
    const end = Math.min(sound[0]!.length, Math.round(((words[i + 1]?.start ?? words[i]!.end) + 0.02) * RATE));
    const size = Math.round(0.03 * RATE);
    let [best, quiet] = [end - size, Infinity];
    for (let s = start; s + size <= end; s += size / 3) {
      let e = 0;
      for (let k = 0; k < size; k++) e += sound[0]![s + k]! ** 2;
      // Later is better when equally quiet: it leaves the word's natural tail alone
      if (e <= quiet * 1.02) [best, quiet] = [s, Math.min(e, quiet)];
    }
    return {word: i, at: best + Math.round(size / 2), length: Math.round(seconds * RATE)};
  });
  const added = cuts.reduce((n, c) => n + c.length, 0);
  const edge = Math.round(0.004 * RATE);
  const out = sound.map((ch) => {
    const y = new Float64Array(ch.length + added);
    let [read, write] = [0, 0];
    for (const c of [...cuts, {at: ch.length, length: 0}]) {
      const n = c.at - read;
      for (let i = 0; i < n; i++) {
        const soft = Math.min(1, read === 0 ? 1 : i / edge, c.at === ch.length ? 1 : (n - i) / edge);
        y[write + i] = ch[read + i]! * soft;
      }
      read = c.at;
      write += n + c.length;
    }
    return y;
  });
  const shifted = words.map((w, i) => {
    const later = cuts.filter((c) => c.word < i).reduce((n, c) => n + c.length, 0) / RATE;
    return {text: w.text, start: Number((w.start + later).toFixed(3)), end: Number((w.end + later).toFixed(3))};
  });
  return {sound: out, words: shifted};
};

export type Part = {readonly say: string; readonly from?: number | undefined; readonly to?: number | undefined};

/** The quietest moment between two times. With `late`, the later of two that are as quiet as each other. */
const quietest = (ch: Float64Array, from: number, to: number, late: boolean) => {
  const size = Math.round(0.012 * RATE);
  const [a, b] = [Math.max(0, Math.round(from * RATE)), Math.min(ch.length, Math.round(to * RATE))];
  let [best, quiet] = [a, Infinity];
  for (let s = a; s + size <= b; s += size / 3) {
    let e = 0;
    for (let k = 0; k < size; k++) e += ch[Math.round(s) + k]! ** 2;
    if (e < quiet * (late ? 1.05 : 0.95)) [best, quiet] = [s, Math.min(e, quiet)];
  }
  return (best + size / 2) / RATE;
};

/** Re-edits speech: keeps the parts named, in the order given, and times their words again. */
export const recut = (sound: Sound, words: readonly Word[], parts: readonly Part[]): {sound: Sound; words: Word[]} => {
  const fade = Math.round(0.008 * RATE);
  const pieces = parts.map(({say, from, to}) => {
    const want = say.split(/\s+/);
    const i = words.findIndex((_, n) => want.every((x, k) => words[n + k]?.text === x));
    if (i === -1) throw new Error(`The recording never says "${say}". Copy the words and their punctuation from the text.`);
    const j = i + want.length - 1;
    const [first, last, before, after] = [words[i]!, words[j]!, words[i - 1], words[j + 1]];
    return {
      i, j,
      a: from ?? (before ? quietest(sound[0]!, before.end, first.start + 0.01, true) : Math.max(0, first.start - 0.15)),
      b: to ?? (after ? quietest(sound[0]!, last.end - 0.02, Math.max(after.start, last.end + 0.02), false) : sound[0]!.length / RATE),
    };
  });
  const size = (p: (typeof pieces)[number]) => Math.round((p.b - p.a) * RATE);
  const total = pieces.reduce((n, p) => n + size(p), 0);
  const out = sound.map((ch) => {
    const y = new Float64Array(total);
    let write = 0;
    for (const p of pieces) {
      const [n, read] = [size(p), Math.round(p.a * RATE)];
      for (let i = 0; i < n; i++) y[write + i] = (ch[read + i] ?? 0) * Math.min(1, (i + 1) / fade, (n - i) / fade);
      write += n;
    }
    return y;
  });
  let start = 0;
  const timed = pieces.flatMap((p) => {
    const move = start - p.a;
    start += size(p) / RATE;
    return words.slice(p.i, p.j + 1).map((w) => ({text: w.text, start: Number((Math.max(p.a, w.start) + move).toFixed(3)), end: Number((Math.min(p.b, w.end) + move).toFixed(3))}));
  });
  return {sound: out, words: timed};
};

/** Puts parts of a recording in a new order. Each part rings on for a moment under the start of the next, as it would in a room. */
export const arrange = (sound: Sound, parts: readonly (readonly [from: number, to: number, decibels?: number])[], ring = 0.09): Sound => {
  const total = Math.round(parts.reduce((n, [a, b]) => n + b - a, 0) * RATE);
  const r = Math.round(ring * RATE);
  return sound.map((ch) => {
    const y = new Float64Array(total);
    let start = 0;
    parts.forEach(([a, b, decibels = 0], k) => {
      const level = gain(decibels);
      const [from, n] = [Math.round(a * RATE), Math.round((b - a) * RATE)];
      const last = k === parts.length - 1;
      for (let i = 0; i < n + (last ? 0 : r); i++) {
        if (start + i >= total) break;
        const fadeIn = k === 0 ? Math.min(1, i / (r * 4)) : Math.sin((Math.min(1, i / r) * Math.PI) / 2);
        const fadeOut = i < n ? 1 : Math.cos((((i - n) / r) * Math.PI) / 2);
        y[start + i]! += (ch[from + i] ?? 0) * fadeIn * fadeOut * level;
      }
      start += n;
    });
    return y;
  });
};

/** Speech: rumble out, a touch of clarity for phone speakers, evened out, then set to one loudness with no peak above the ceiling. */
export const polishVoice = (raw: Sound): Sound => {
  const clean = filter(raw, ['highpass', 78, 0.707], ['peak', 260, 1, -1.5], ['peak', 3300, 0.9, 2]);
  const level = (s: Sound) => amplify(s, MIX.voice - loudness(s));
  let out = level(soften(compress(level(clean), {threshold: -18, ratio: 2.6})));
  for (let i = 0; i < 3; i++) out = limit(level(out), MIX.voicePeak);
  return out;
};

/** Writes public/audio/<id>/ from the originals. Free: it only processes files that are already here. */
export const masterVideo = (id: string, script: AudioScript, tracks: readonly AudioTrack[]): AudioManifest => {
  const dir = path.join(root, 'public/audio', id);
  mkdirSync(dir, {recursive: true});
  const done = tracks.map((t): AudioTrack => {
    const file = `audio/${id}/${t.id}.mp3`;
    const source = path.join(root, 'public', t.file);
    if (t.kind === 'voice') {
      const line = script.narration.find((l) => l.id === t.id);
      const said = {sound: load(source, 1), words: [...(t.words ?? [])]};
      const cut = line?.parts ? recut(said.sound, said.words, line.parts) : said;
      const spoken = addPauses(cut.sound, cut.words, line?.pauses ?? []);
      const voice = polishVoice(spoken.sound);
      save(voice, path.join(root, 'public', file), 160);
      console.log(`${t.id}: ${loudness(voice).toFixed(1)} LUFS, peak ${peak(voice).toFixed(1)} dB, ${(voice[0]!.length / RATE).toFixed(2)} s`);
      return {...t, file, volume: 1, durationSeconds: Number((voice[0]!.length / RATE).toFixed(3)), words: spoken.words};
    }
    const parts = t.kind === 'music' ? script.music?.arrange : undefined;
    const joined = parts ? arrange(load(source), parts) : load(source);
    // Raising a quiet part also raises its sharpest ticks, so those are rounded off
    const raw = parts?.some(([, , d = 0]) => d > 0) ? limit(joined, -2) : joined;
    if (parts) save(raw, path.join(root, 'public', file), 192);
    else copyFileSync(source, path.join(root, 'public', file));
    const lufs = loudness(raw);
    console.log(`${t.id}: ${lufs.toFixed(1)} LUFS, peak ${peak(raw).toFixed(1)} dB`);
    // `volume` is the level when nobody is speaking; the player dips it further under speech
    const target = t.kind === 'music' ? MIX.voice - MIX.musicBelowVoice + MIX.musicLift : MIX.voice - 14;
    return {...t, file, volume: Number(Math.min(1, gain(target - lufs)).toFixed(4)), durationSeconds: Number((raw[0]!.length / RATE).toFixed(3))};
  });
  const manifest: AudioManifest = {source: 'elevenlabs', tracks: done};
  writeFileSync(path.join(dir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  return manifest;
};
