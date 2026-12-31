import {getStaticFiles, staticFile} from 'remotion';
import {z} from 'zod';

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

/** Music level at a moment: drops under speech and recovers after it. */
export const duck = (tracks: readonly AudioTrack[], seconds: number, low = 0.3, ramp = 0.35) => {
  let level = 1;
  for (const t of tracks) {
    if (t.kind !== 'voice') continue;
    const before = t.startSeconds - seconds;
    const after = seconds - (t.startSeconds + t.durationSeconds);
    const away = Math.max(before, after, 0);
    level = Math.min(level, low + (1 - low) * Math.min(1, away / ramp));
  }
  return level;
};
