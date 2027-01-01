import {Audio} from '@remotion/media';
import {interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {SoundEffects, type SoundCue} from '../../../../src/audio/SoundEffects';

/** The approved music bed that every series already uses, with a soft start and end. Nothing new is generated.
 * With no narration to sit under, it plays at about -16 LUFS, close to the other videos. */
export const LabSound: React.FC<{readonly cues?: readonly SoundCue[]}> = ({cues = []}) => {
  const f = useCurrentFrame();
  const {durationInFrames, fps} = useVideoConfig();
  const volume = interpolate(f, [0, 12, durationInFrames - 1.2 * fps, durationInFrames - 1], [0, 0.9, 0.9, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <>
      <Audio name="music" src={staticFile('audio/RunSeries01/music.mp3')} volume={volume} />
      <SoundEffects cues={cues} />
    </>
  );
};
