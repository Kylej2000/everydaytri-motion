/**
 * Builds the shared sound library from the recordings in audio/originals/library.
 *   npm run audio:library        free: nothing is sent anywhere
 */
import {copyFileSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {RATE, amplify, extend, faster, filter, limit, load, loudness, peak, save} from './dsp';
import {root} from '../lib';
import {originalsDir} from './master';

type Source = {id: string; use: string; source: string; prompt?: string; /** A continuous sound, joined into one long bed */ steady?: boolean; /** Made from another recording, played faster so the note rises */ copy?: string; pitch?: number; /** Decibels to raise a recording that arrived too quiet */ lift?: number};

const from = originalsDir('library');
const dir = path.join(root, 'public/audio/library');
mkdirSync(dir, {recursive: true});
const sources = JSON.parse(readFileSync(path.join(from, 'sources.json'), 'utf8')) as Source[];
const entries = sources.map(({id, use, source, prompt, steady, copy, pitch, lift}) => {
  const original = path.join(from, `${copy ?? id}.mp3`);
  const file = path.join(dir, `${id}.mp3`);
  let sound = load(original, steady ? 1 : 2);
  if (steady) {
    // Rumble below this cannot be heard on a phone, but it eats headroom
    const bed = extend(filter(sound, ['highpass', 120, 0.707]), 40);
    const quiet = loudness(bed);
    sound = limit(bed.map((ch) => ch.map((v) => v * 10 ** ((-24 - quiet) / 20))), -3);
    save(sound, file, 96);
  } else if (pitch) {
    sound = faster(sound, pitch);
    save(sound, file, 128);
  } else if (lift) {
    sound = limit(amplify(sound, lift), -3);
    save(sound, file, 128);
  } else copyFileSync(original, file);
  const entry = {id, use, file: `audio/library/${id}.mp3`, seconds: Number((sound[0]!.length / RATE).toFixed(2)), lufs: Number(loudness(sound).toFixed(1)), peak: Number(peak(sound).toFixed(1)), source, ...(prompt ? {prompt} : {})};
  console.log(`${id.padEnd(12)} ${entry.seconds}s  ${entry.lufs} LUFS  peak ${entry.peak} dB`);
  return entry;
});
writeFileSync(path.join(dir, 'library.json'), `${JSON.stringify(entries, null, 2)}\n`);
