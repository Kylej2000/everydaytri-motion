import {AbsoluteFill, Sequence, useVideoConfig, type CalculateMetadataFunction} from 'remotion';
import {AudioBed} from '../../audio/AudioBed';
import {loadAudio, spokenWords, type AudioManifest} from '../../audio/manifest';
import {SoundEffects} from '../../audio/SoundEffects';
import {ContactSheet} from '../../components/ContactSheet';
import {EndCard} from '../../components/EndCard';
import {SeriesSignature} from '../../components/Series';
import {Stage} from './Stage';
import {Words} from './Words';
import {swimSchema, type SwimProps} from './schema';
import {swimSounds} from './sound';
import {framesOf, swimTimeline} from './timeline';

type Props = SwimProps & {readonly manifest?: AudioManifest | null};

/** A narrated swim workout. Its length and every cut come from the recorded voice. */
export const SwimVideo: React.FC<Props> = ({manifest = null, ...props}) => {
  const {fps} = useVideoConfig();
  const line = swimTimeline(spokenWords(manifest), props.cues);
  return (
    <AbsoluteFill>
      <Stage line={line} />
      <Words props={props} line={line} />
      <SeriesSignature until={Math.round(line.shot.card * fps)} series={props.series} />
      <Sequence name="End card" from={Math.round(line.shot.end * fps)}>
        <EndCard action={props.endAction} line={props.endLine} url={props.url} />
      </Sequence>
      {props.audio ? (
        <>
          <AudioBed manifest={manifest} />
          <SoundEffects cues={swimSounds(line)} />
        </>
      ) : null}
    </AbsoluteFill>
  );
};

export const SHEET_FRAMES = 25;

/** The whole video as one image. Frames are spread evenly, plus the first. */
export const SwimSheet: React.FC<Props> = (props) => {
  const {durationInFrames} = useVideoConfig();
  const frames = Array.from({length: SHEET_FRAMES}, (_, i) => Math.round((i / (SHEET_FRAMES - 1)) * (durationInFrames - 8)));
  return (
    <ContactSheet frames={frames}>
      <SwimVideo {...props} audio={false} />
    </ContactSheet>
  );
};

/** Loads the voice, then sets the video's length from it. */
export const swimMetadata =
  (id: string): CalculateMetadataFunction<Props> =>
  async ({props}) => {
    const manifest = await loadAudio(id);
    const content = swimSchema.parse(props);
    return {durationInFrames: framesOf(swimTimeline(spokenWords(manifest), content.cues)), props: {...content, manifest}};
  };
