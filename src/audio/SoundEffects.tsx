import {Audio} from '@remotion/media';
import {interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import library from '../../public/audio/library/library.json';
import {gain} from './mix';

/** Sounds from the shared library in public/audio/library. Free to use again in any video. */
export type SoundId = 'road' | 'drivetrain' | 'chime' | 'chime-2' | 'chime-3' | 'sting' | 'whoosh' | 'whoosh-low' | 'swish' | 'impact' | 'click' | 'underwater' | 'poolside' | 'splash' | 'countryside' | 'run-step' | 'walk-step' | 'heartbeat' | 'grains' | 'microscopic' | 'settle' | 'dive' | 'lab-signature' | 'finish-crowd' | 'laces' | 'typing' | 'mug' | 'freewheel' | 'home';

export type SoundCue = {
  readonly name: string;
  readonly sound: SoundId;
  /** Seconds from the start of the video */
  readonly at: number;
  /** Loudness in LUFS. Narration is -15.5, so -36 is about 20 dB below it. */
  readonly level: number;
  /** Seconds to play. Leave out to play the whole sound. */
  readonly seconds?: number;
  readonly fadeIn?: number;
  readonly fadeOut?: number;
  /** Seconds into the recording to start from */
  readonly skip?: number;
};

export const soundInfo = (id: SoundId) => {
  const entry = library.find((s) => s.id === id);
  if (!entry) throw new Error(`No sound called "${id}" in the library`);
  return entry;
};

const Cue: React.FC<{readonly cue: SoundCue}> = ({cue}) => {
  const {fps, durationInFrames} = useVideoConfig();
  const info = soundInfo(cue.sound);
  const from = Math.max(0, Math.round(cue.at * fps));
  const frames = Math.min(durationInFrames - from, Math.ceil((cue.seconds ?? info.seconds - (cue.skip ?? 0)) * fps));
  const t = useCurrentFrame() - from;
  const fade = (length: number | undefined, at: number) => (length ? interpolate(at, [0, length * fps], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 1);
  const level = Math.min(1, gain(cue.level - info.lufs));
  if (frames <= 0) return null;
  return (
    <Audio
      name={cue.name}
      src={staticFile(info.file)}
      from={from}
      durationInFrames={frames}
      trimBefore={Math.round((cue.skip ?? 0) * fps)}
      volume={level * Math.sin((fade(cue.fadeIn, t) * Math.PI) / 2) * Math.sin((fade(cue.fadeOut, frames - t) * Math.PI) / 2)}
    />
  );
};

/** Places library sounds on a video's timeline, with soft starts and ends. */
export const SoundEffects: React.FC<{readonly cues: readonly SoundCue[]}> = ({cues}) => cues.map((cue) => <Cue key={cue.name} cue={cue} />);
