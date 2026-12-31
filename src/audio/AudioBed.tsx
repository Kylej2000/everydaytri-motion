import {Audio} from '@remotion/media';
import {staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {duck, type AudioManifest, type AudioTrack} from './manifest';

const Track: React.FC<{readonly track: AudioTrack; readonly all: readonly AudioTrack[]}> = ({track, all}) => {
  const {fps} = useVideoConfig();
  const seconds = useCurrentFrame() / fps;
  return (
    <Audio
      name={track.id}
      src={staticFile(track.file)}
      from={Math.round(track.startSeconds * fps)}
      durationInFrames={Math.max(1, Math.ceil(track.durationSeconds * fps))}
      volume={track.kind === 'music' ? track.volume * duck(all, seconds) : track.volume}
    />
  );
};

/** Plays a video's narration, music and effects from its manifest. Renders nothing without one. */
export const AudioBed: React.FC<{readonly manifest: AudioManifest | null}> = ({manifest}) =>
  manifest?.tracks.map((t) => <Track key={t.id} track={t} all={manifest.tracks} />);
