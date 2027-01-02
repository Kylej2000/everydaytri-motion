import {useMemo} from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig, type CalculateMetadataFunction} from 'remotion';
import {SoundEffects} from '../../audio/SoundEffects';
import {loadAudio, spokenWords, type AudioManifest} from '../../audio/manifest';
import {color} from '../../brand/tokens';
import {ContactSheet} from '../../components/ContactSheet';
import {Screens} from '../../jessica/Screens';
import {Fictional, StoryTitle} from '../../jessica/StoryTitle';
import {SHOTS} from '../../jessica/shots';
import {PromoEnd, PromoMark} from '../../promo/type/Title';
import {ease} from '../../story/form/v';
import {Score} from '../../story/sound/Score';
import {Picture} from '../../story/stage/Picture';
import {episodeSchema, type EpisodeProps} from './schema';
import {episodeArc, episodeSounds} from './sound';
import {episodeTimeline, framesOf, type EpisodeTimeline} from './timeline';

type Props = EpisodeProps & {readonly id: string; readonly manifest?: AudioManifest | null};

const Film: React.FC<{readonly id: string; readonly line: EpisodeTimeline}> = ({id, line}) => {
  const {fps} = useVideoConfig();
  const t = useCurrentFrame() / fps;
  return (
    <AbsoluteFill style={{backgroundColor: color.ink}}>
      <Screens>
        {line.shots.map(({name, from, to, melt, brief}, i) => {
          const [a, b] = [Math.round(from * fps), Math.round(to * fps)];
          return (
            <Sequence key={i} name={`${i + 1} ${name}`} from={a} durationInFrames={b - a}>
              <Picture name={`${id} ${i}`} make={() => SHOTS[name](brief)} from={0} opacity={melt ? ease(t, from, from + melt) : 1} />
            </Sequence>
          );
        })}
      </Screens>
    </AbsoluteFill>
  );
};

/** An episode of Jessica's story, made from a content file and a recorded voice */
export const JessicaVideo: React.FC<Props> = ({id, manifest = null, ...content}) => {
  const words = useMemo(() => spokenWords(manifest), [manifest]);
  const line = useMemo(() => episodeTimeline(words, content), [words, content]);
  const step = line.titles.find((x) => x.at[0]! > line.reveal + 0.5)?.at[0] ?? line.reveal + 2;
  const named = line.titles[1];
  return (
    <AbsoluteFill>
      <Film id={id} line={line} />
      {line.titles.map((x, i) => <StoryTitle key={i} {...x} />)}
      <Fictional from={0} to={named?.to ?? 4}>{content.fictional}</Fictional>
      {content.reveal ? <PromoMark from={line.reveal + 0.5} settle={step - 0.2} to={line.end.from} /> : null}
      <PromoEnd {...content.end} from={line.end.from} line={line.end.line} />
      {content.audio ? (
        <>
          <Score manifest={manifest} words={words} arc={episodeArc(line)} />
          <SoundEffects cues={episodeSounds(line)} />
        </>
      ) : null}
    </AbsoluteFill>
  );
};

export const EPISODE_SHEET_FRAMES = 20;
/** The whole film as one image */
export const JessicaSheetOf: React.FC<Props> = (props) => {
  const {durationInFrames} = useVideoConfig();
  return (
    <ContactSheet frames={Array.from({length: EPISODE_SHEET_FRAMES}, (_, i) => Math.round(((i + 0.5) / EPISODE_SHEET_FRAMES) * durationInFrames))}>
      <JessicaVideo {...props} audio={false} />
    </ContactSheet>
  );
};

/** Loads the voice, then sets the film's length from it. */
export const episodeMetadata = (id: string): CalculateMetadataFunction<Props> => async ({props}) => {
  const manifest = await loadAudio(id);
  const content = episodeSchema.parse(props);
  return {durationInFrames: framesOf(episodeTimeline(spokenWords(manifest), content)), props: {...content, id, manifest}};
};
