import {AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig, type CalculateMetadataFunction} from 'remotion';
import {AudioBed} from '../../audio/AudioBed';
import {loadAudio, spokenWords, type AudioManifest} from '../../audio/manifest';
import {SoundEffects} from '../../audio/SoundEffects';
import {BrandBug} from '../../brand/Logo';
import {ContactSheet} from '../../components/ContactSheet';
import {EndCard} from '../../components/EndCard';
import {progress} from '../../motion/ease';
import {Stage} from './Stage';
import {Words} from './Words';
import {rideSchema, type RideProps} from './schema';
import {rideSounds} from './sound';
import {framesOf, rideTimeline} from './timeline';

type Props = RideProps & {readonly manifest?: AudioManifest | null};

/** The wordmark holds its place, then hands over to the large one on the end card. */
const Signature: React.FC<{readonly until: number}> = ({until}) => <BrandBug opacity={1 - progress(useCurrentFrame(), until - 7, 7)} />;

/** A narrated bike workout. Its length and every cut come from the recorded voice. */
export const RideVideo: React.FC<Props> = ({manifest = null, ...props}) => {
  const {fps} = useVideoConfig();
  const line = rideTimeline(spokenWords(manifest), props.cues);
  const end = Math.round(line.shot.end * fps);
  return (
    <AbsoluteFill>
      <Stage workout={props.workout} line={line} />
      <Words props={props} line={line} />
      <Signature until={end} />
      <Sequence name="End card" from={end}>
        <EndCard action={props.endAction} line={props.endLine} url={props.url} />
      </Sequence>
      {props.audio ? (
        <>
          <AudioBed manifest={manifest} />
          <SoundEffects cues={rideSounds(line, props.workout.rounds)} />
        </>
      ) : null}
    </AbsoluteFill>
  );
};

export const SHEET_FRAMES = 20;

/** The whole video as one image. Frames are spread evenly, plus the first. */
export const RideSheet: React.FC<Props> = (props) => {
  const {durationInFrames} = useVideoConfig();
  const frames = Array.from({length: SHEET_FRAMES}, (_, i) => Math.round((i / (SHEET_FRAMES - 1)) * (durationInFrames - 8)));
  return (
    <ContactSheet frames={frames}>
      <RideVideo {...props} audio={false} />
    </ContactSheet>
  );
};

/** Loads the voice, then sets the video's length from it. */
export const rideMetadata =
  (id: string): CalculateMetadataFunction<Props> =>
  async ({props}) => {
    const manifest = await loadAudio(id);
    const content = rideSchema.parse(props);
    return {durationInFrames: framesOf(rideTimeline(spokenWords(manifest), content.cues)), props: {...content, manifest}};
  };
