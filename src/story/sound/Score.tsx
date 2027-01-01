import {Audio} from '@remotion/media';
import {staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {AudioManifest, Word} from '../../audio/manifest';
import {gain} from '../../audio/mix';
import {clamp, lerp} from '../../motion/vec';
import {ease} from '../form/v';

/**
 * The balance for story films. Unlike the workout and Lab mixes, the music is a
 * second voice here: it carries the feeling, steps back a little when someone
 * speaks, and comes forward again in every pause.
 */
export const STORY_MIX = {
  /** How far the music steps back under words, in dB */
  under: -8,
  /** Pauses shorter than this stay stepped back */
  hold: 0.65,
  /** Seconds to step back, and to come forward again */
  back: 0.5,
  forward: 0.8,
} as const;

/** How loud the music should be when nobody speaks: [second, change to the recording in dB] */
export type Arc = readonly (readonly [at: number, decibels: number])[];

/** When someone is speaking, with short pauses closed */
export const speech = (words: readonly Word[], hold: number = STORY_MIX.hold) =>
  words.reduce<{start: number; end: number}[]>((all, w) => {
    const last = all.at(-1);
    if (last && w.start - last.end < hold) last.end = w.end;
    else all.push({start: w.start, end: w.end});
    return all;
  }, []);

/** Change to the music in dB at a moment: the arc of the story, less the step back under words */
export const scoreAt = (arc: Arc, words: readonly Word[], t: number) => {
  const i = arc.findIndex(([at]) => at > t);
  const [a, b] = i === -1 ? [arc.at(-1)!, arc.at(-1)!] : [arc[Math.max(0, i - 1)]!, arc[i]!];
  const level = lerp(a[1], b[1], ease(t, a[0], b[0] === a[0] ? a[0] + 1 : b[0]));
  const under = speech(words).reduce((k, s) => Math.max(k, Math.min(ease(t, s.start - STORY_MIX.back, s.start), 1 - ease(t, s.end, s.end + STORY_MIX.forward))), 0);
  return level + STORY_MIX.under * clamp(under, 0, 1);
};

/** Plays the narration as recorded and the music along its arc, ending in silence */
export const Score: React.FC<{readonly manifest: AudioManifest | null; readonly words: readonly Word[]; readonly arc: Arc}> = ({manifest, words, arc}) => {
  const {fps, durationInFrames} = useVideoConfig();
  const frame = useCurrentFrame();
  const t = frame / fps;
  const out = ease(durationInFrames / fps - t, 0, 1.4);
  return manifest?.tracks.map((track) => (
    <Audio
      key={track.id}
      name={track.id}
      src={staticFile(track.file)}
      from={Math.round(track.startSeconds * fps)}
      durationInFrames={Math.max(1, Math.ceil(track.durationSeconds * fps))}
      volume={track.kind === 'music' ? Math.min(1, gain(scoreAt(arc, words, t))) * out : track.volume}
    />
  ));
};
