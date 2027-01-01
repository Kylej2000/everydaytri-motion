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
      const pauses = script.narration.find((l) => l.id === t.id)?.pauses ?? [];
      const spoken = addPauses(load(source, 1), t.words ?? [], pauses);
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
