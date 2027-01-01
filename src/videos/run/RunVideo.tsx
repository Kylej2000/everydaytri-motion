import {useMemo} from 'react';
import {AbsoluteFill, Sequence, useVideoConfig, type CalculateMetadataFunction} from 'remotion';
import {AudioBed} from '../../audio/AudioBed';
import {loadAudio, spokenWords, type AudioManifest} from '../../audio/manifest';
import {SoundEffects} from '../../audio/SoundEffects';
import {ContactSheet} from '../../components/ContactSheet';
import {EndCard} from '../../components/EndCard';
import {SeriesSignature} from '../../components/Series';
import {Stage} from './Stage';
import {Words} from './Words';
import {runSchema, type RunProps} from './schema';
import {runSounds} from './sound';
import {framesOf, runTimeline, tripsOf} from './timeline';

type Props = RunProps & {readonly manifest?: AudioManifest | null};

/** A narrated run workout. Its length and every cut come from the recorded voice. */
export const RunVideo: React.FC<Props> = ({manifest = null, ...props}) => {
  const {fps} = useVideoConfig();
  const {cues} = props;
  const line = useMemo(() => runTimeline(spokenWords(manifest), cues), [manifest, cues]);
  const {workout} = props;
  const trips = useMemo(() => tripsOf(line, workout), [line, workout]);
  return (
    <AbsoluteFill>
      <Stage line={line} trips={trips} workout={workout} />
      <Words props={props} line={line} />
      <SeriesSignature until={Math.round(line.shot.card * fps)} series={props.series} />
      <Sequence name="End card" from={Math.round(line.shot.end * fps)}>
        <EndCard action={props.endAction} line={props.endLine} url={props.url} />
      </Sequence>
      {props.audio ? (
        <>
          <AudioBed manifest={manifest} />
          <SoundEffects cues={runSounds(line, trips)} />
        </>
      ) : null}
    </AbsoluteFill>
  );
};

export const SHEET_FRAMES = 25;

/** The whole video as one image. Frames are spread evenly, plus the first. */
export const RunSheet: React.FC<Props> = (props) => {
  const {durationInFrames} = useVideoConfig();
  const frames = Array.from({length: SHEET_FRAMES}, (_, i) => Math.round((i / (SHEET_FRAMES - 1)) * (durationInFrames - 8)));
  return (
    <ContactSheet frames={frames}>
      <RunVideo {...props} audio={false} />
    </ContactSheet>
  );
};

/** Loads the voice, then sets the video's length from it. */
export const runMetadata =
  (id: string): CalculateMetadataFunction<Props> =>
  async ({props}) => {
    const manifest = await loadAudio(id);
    const content = runSchema.parse(props);
    return {durationInFrames: framesOf(runTimeline(spokenWords(manifest), content.cues)), props: {...content, manifest}};
  };
