import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import type {AudioManifest, AudioTrack, Word} from '../../src/audio/manifest';
import type {AudioScript} from './script';

const API = 'https://api.elevenlabs.io';
// 192 kbps and above needs a higher ElevenLabs plan; 128 is accepted on all of them.
const FORMAT = 'mp3_44100_128';

/** Hard ceiling for a single run, so a typo in a script cannot become a large bill. */
export const LIMITS = {characters: 3000, musicSeconds: 120, effectSeconds: 60} as const;

type Job = {
  id: string;
  kind: AudioTrack['kind'];
  url: string;
  body: Record<string, unknown>;
  startSeconds: number;
  durationSeconds: number;
  volume: number;
  characters: number;
};

export const buildJobs = (script: AudioScript): Job[] => {
  const {voice, narration, music, effects} = script;
  return [
    ...narration.map((line): Job => ({
      id: line.id,
      kind: 'voice',
      url: `/v1/text-to-speech/${encodeURIComponent(voice.voiceId)}/with-timestamps`,
      body: {
        text: line.text,
        model_id: voice.modelId,
        voice_settings: {stability: voice.stability, similarity_boost: voice.similarityBoost, speed: voice.speed},
      },
      startSeconds: line.startSeconds,
      durationSeconds: 0,
      volume: 1,
      characters: line.text.length,
    })),
    ...(music
      ? [
          {
            id: 'music',
            kind: 'music',
            url: '/v1/music',
            body: {prompt: music.prompt, music_length_ms: Math.round(music.durationSeconds * 1000), force_instrumental: true},
            startSeconds: 0,
            durationSeconds: music.durationSeconds,
            volume: music.volume,
            characters: 0,
          } satisfies Job,
        ]
      : []),
    ...effects.map((fx): Job => ({
      id: fx.id,
      kind: 'sfx',
      url: '/v1/sound-generation',
      body: {text: fx.prompt, duration_seconds: fx.durationSeconds},
      startSeconds: fx.startSeconds,
      durationSeconds: fx.durationSeconds,
      volume: fx.volume,
      characters: 0,
    })),
  ];
};

/** Same request, same file name: anything already paid for is found on disk and never bought again. */
export const fileStem = (job: Job) =>
  `${job.id}-${createHash('sha256').update(JSON.stringify([job.url, job.body, FORMAT])).digest('hex').slice(0, 12)}`;

type Alignment = {characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[]};

export const wordsFromAlignment = (a: Alignment): Word[] => {
  const words: Word[] = [];
  let open: Word | null = null;
  let direction = false;
  a.characters.forEach((ch, i) => {
    // "[warmly]" is a direction to the voice, not a spoken word
    if (ch === '[') direction = true;
    if (direction) {
      if (ch === ']') direction = false;
      return;
    }
    if (/\s/.test(ch)) {
      open = null;
      return;
    }
    const start = a.character_start_times_seconds[i]!;
    const end = a.character_end_times_seconds[i]!;
    if (open) {
      open.text += ch;
      open.end = end;
    } else {
      open = {text: ch, start, end};
      words.push(open);
    }
  });
  return words;
};

export type Plan = {jobs: (Job & {stem: string; cached: boolean; /** Folder the recording is in, or will be saved to */ dir: string})[]; characters: number; musicSeconds: number; effectSeconds: number};

/** `elsewhere`: recordings made for other videos. The same request is reused from there, so shared music is bought once. */
export const plan = (script: AudioScript, dir: string, elsewhere: readonly string[] = []): Plan => {
  const jobs = buildJobs(script).map((job) => {
    const stem = fileStem(job);
    const found = [dir, ...elsewhere].find((d) => existsSync(path.join(d, `${stem}.mp3`)) && (job.kind !== 'voice' || existsSync(path.join(d, `${stem}.json`))));
    return {...job, stem, cached: found !== undefined, dir: found ?? dir};
  });
  const fresh = jobs.filter((j) => !j.cached);
  const seconds = (kind: Job['kind']) => fresh.filter((j) => j.kind === kind).reduce((n, j) => n + j.durationSeconds, 0);
  return {jobs, characters: fresh.reduce((n, j) => n + j.characters, 0), musicSeconds: seconds('music'), effectSeconds: seconds('sfx')};
};

export const overLimit = (p: Plan) =>
  p.characters > LIMITS.characters || p.musicSeconds > LIMITS.musicSeconds || p.effectSeconds > LIMITS.effectSeconds;

/** Spends credits. Only generate.ts calls this, and only after an explicit confirmation. */
export const generate = async (p: Plan, dir: string, publicDir: string, apiKey: string, fetcher: typeof fetch = fetch): Promise<AudioManifest> => {
  mkdirSync(dir, {recursive: true});
  const tracks: AudioTrack[] = [];
  for (const job of p.jobs) {
    const audioFile = path.join(job.dir, `${job.stem}.mp3`);
    const wordFile = path.join(job.dir, `${job.stem}.json`);
    if (!job.cached) {
      // One attempt only: a retry after an unclear failure could be charged twice
      const res = await fetcher(`${API}${job.url}?output_format=${FORMAT}`, {
        method: 'POST',
        headers: {'xi-api-key': apiKey, 'content-type': 'application/json'},
        body: JSON.stringify(job.body),
      });
      if (!res.ok) {
        const detail = (await res.text()).slice(0, 300);
        throw new Error(`ElevenLabs refused "${job.id}" (${res.status}): ${detail}`);
      }
      // Saved straight away, so a later failure never loses audio that is already paid for
      if (job.kind === 'voice') {
        const data = (await res.json()) as {audio_base64: string; alignment: Alignment | null};
        if (!data.alignment) throw new Error(`No word timings returned for "${job.id}"`);
        writeFileSync(wordFile, JSON.stringify(wordsFromAlignment(data.alignment)));
        writeFileSync(audioFile, Buffer.from(data.audio_base64, 'base64'));
      } else {
        writeFileSync(audioFile, Buffer.from(await res.arrayBuffer()));
      }
    }
    const words = job.kind === 'voice' ? (JSON.parse(readFileSync(wordFile, 'utf8')) as Word[]) : undefined;
    tracks.push({
      id: job.id,
      kind: job.kind,
      file: path.relative(publicDir, audioFile).split(path.sep).join('/'),
      startSeconds: job.startSeconds,
      durationSeconds: words ? (words[words.length - 1]?.end ?? 0) + 0.15 : job.durationSeconds,
      volume: job.volume,
      ...(words ? {words} : {}),
    });
  }
  return {source: 'elevenlabs', tracks};
};

/** Narration lines that talk over each other. */
export const overlaps = (tracks: readonly AudioTrack[]) => {
  const voice = tracks.filter((t) => t.kind === 'voice').sort((a, b) => a.startSeconds - b.startSeconds);
  return voice.flatMap((t, i) => {
    const next = voice[i + 1];
    const end = t.startSeconds + t.durationSeconds;
    return next && end > next.startSeconds ? [`"${t.id}" ends at ${end.toFixed(1)}s but "${next.id}" starts at ${next.startSeconds.toFixed(1)}s`] : [];
  });
};
