import {getStaticFiles, staticFile} from 'remotion';
import {z} from 'zod';
import {MIX, gain} from './mix';

const word = z.object({text: z.string(), start: z.number(), end: z.number()});
export type Word = z.infer<typeof word>;

export const audioTrack = z.object({
  id: z.string(),
  kind: z.enum(['voice', 'music', 'sfx']),
  /** Path inside public/ */
  file: z.string(),
  startSeconds: z.number().min(0),
  durationSeconds: z.number().positive(),
  volume: z.number().min(0).max(1),
  /** Seconds from the start of this file */
  words: z.array(word).optional(),
});
export type AudioTrack = z.infer<typeof audioTrack>;

export const audioManifest = z.object({
  source: z.enum(['placeholder', 'elevenlabs']),
  tracks: z.array(audioTrack),
});
export type AudioManifest = z.infer<typeof audioManifest>;

/** Reads public/audio/<id>/manifest.json, or nothing if this video has no audio yet. */
export const loadAudio = async (id: string): Promise<AudioManifest | null> => {
  const name = `audio/${id}/manifest.json`;
  if (!getStaticFiles().some((f) => f.name === name)) return null;
  const res = await fetch(staticFile(name));
  return audioManifest.parse(await res.json());
};

/** Every spoken word, timed from the start of the video: feed this to <Subtitles>. */
export const spokenWords = (manifest: AudioManifest | null): Word[] =>
  (manifest?.tracks ?? [])
    .filter((t) => t.kind === 'voice')
    .flatMap((t) => (t.words ?? []).map((w) => ({text: w.text, start: w.start + t.startSeconds, end: w.end + t.startSeconds})))
    .sort((a, b) => a.start - b.start);

/** Stretches of speech. Short gaps between words or sentences count as speech, so the music does not pump. */
export const phrases = (tracks: readonly AudioTrack[], hold: number = MIX.holdSeconds): {start: number; end: number}[] => {
  const spoken = tracks
    .filter((t) => t.kind === 'voice')
    .flatMap((t) => (t.words?.length ? t.words.map((w) => ({start: w.start + t.startSeconds, end: w.end + t.startSeconds})) : [{start: t.startSeconds, end: t.startSeconds + t.durationSeconds}]))
    .sort((a, b) => a.start - b.start);
  return spoken.reduce<{start: number; end: number}[]>((list, w) => {
    const last = list[list.length - 1];
    if (!last || w.start - last.end > hold) return [...list, {...w}];
    return [...list.slice(0, -1), {start: last.start, end: Math.max(last.end, w.end)}];
  }, []);
};

const LOW = gain(-MIX.musicLift);

/** Music level at a moment: drops under speech and recovers after it. */
export const duck = (tracks: readonly AudioTrack[], seconds: number, low: number = LOW, ramp: number = MIX.rampSeconds) =>
  phrases(tracks).reduce((level, p) => {
    const away = Math.max(p.start - seconds, seconds - p.end, 0);
    const t = Math.min(1, away / ramp);
    return Math.min(level, low + (1 - low) * t * t * (3 - 2 * t));
  }, 1);
