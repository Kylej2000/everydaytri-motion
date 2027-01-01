import {useMemo} from 'react';
import {AbsoluteFill, Sequence, useVideoConfig, type CalculateMetadataFunction} from 'remotion';
import {AudioBed} from '../../audio/AudioBed';
import {SoundEffects} from '../../audio/SoundEffects';
import {loadAudio, spokenWords, type AudioManifest} from '../../audio/manifest';
import {ContactSheet} from '../../components/ContactSheet';
import {LabEnd} from '../../lab/type/LabEnd';
import {Aside, Headline, LabMark, Note} from '../../lab/type/Words';
import {Film} from './Film';
import {PairLabels} from './PairLabels';
import {labEpisode01Schema, type LabEpisode01Props} from './schema';
import {labSounds} from './sound';
import {framesOf, labTimeline} from './timeline';

type Props = LabEpisode01Props & {readonly manifest?: AudioManifest | null};

/** EverydayTri Lab 01: why running slower can help you run faster. Every cut comes from the recorded voice. */
export const LabEpisode01: React.FC<Props> = ({manifest = null, ...content}) => {
  const {fps} = useVideoConfig();
  const words = useMemo(() => spokenWords(manifest), [manifest]);
  const {cues} = content;
  const line = useMemo(() => labTimeline(words, cues), [words, cues]);
  const {cue, shot} = line;
  const end = shot.close + 0.9;
  return (
    <AbsoluteFill>
      <Film line={line} words={words} content={content} />
      <PairLabels line={line} hard={content.hardLabel} easy={content.easyLabel} />
      <Headline say={{lines: content.hook, from: 0, to: cue.slow - 0.05, size: 118}} />
      <Headline say={{lines: content.turn, from: cue.slow, to: cue.start - 0.25, size: 118}} />
      <Headline say={{lines: content.belief, from: cue.start + 1, to: shot.dive + 0.35}} />
      <Headline say={{lines: content.oxygen, from: cue.over + 0.1, to: cue.energy - 0.1}} />
      <Headline say={{lines: content.cellsLabel, from: cue.energy, to: cue.sustain + 0.45, note: content.cellsDetail}} />
      <Headline say={{lines: content.cells, from: cue.sustain + 0.55, to: shot.build + 0.15}} />
      <Headline say={{lines: content.build, from: shot.build + 0.5, to: shot.stand + 0.1}} />
      <Headline say={{lines: content.question, from: cue.howSlow, to: cue.aim - 0.05, size: 100}} />
      <Headline say={{lines: content.answer, from: cue.aim + 0.25, to: cue.smarter - 0.1}} bottom={1410} />
      <Aside from={cue.walk} until={cue.smarter - 0.1}>{content.walking}</Aside>
      <Headline say={{lines: content.smarter, from: cue.smarter, to: shot.close + 0.55}} />
      <Note title={content.places.heart} from={shot.dive + 1.1} until={shot.vessel}>{content.anatomyNote}</Note>
      <Note title={content.places.blood} from={shot.vessel + 0.1} until={shot.muscle}>{content.anatomyNote}</Note>
      <Note title={content.places.muscle} from={shot.muscle + 0.1} until={shot.build}>{content.anatomyNote}</Note>
      <Note from={shot.build + 0.6} until={shot.stand + 0.2}>{`${content.modelNote}\n${content.modelBoth}`}</Note>
      <Sequence name="Series mark" durationInFrames={Math.round(end * fps)}>
        <LabMark episode={content.episode} />
      </Sequence>
      <Sequence name="Closing" from={Math.round(end * fps)}>
        <LabEnd lines={content.endLines} follow={content.endFollow} url={content.url} />
      </Sequence>
      {content.audio ? (
        <>
          <AudioBed manifest={manifest} />
          <SoundEffects cues={labSounds(line)} />
        </>
      ) : null}
    </AbsoluteFill>
  );
};

export const LAB_SHEET_FRAMES = 20;
/** The whole film as one image */
export const LabSheet: React.FC<Props> = (props) => {
  const {durationInFrames} = useVideoConfig();
  const frames = Array.from({length: LAB_SHEET_FRAMES}, (_, i) => Math.round(((i + 0.4) / LAB_SHEET_FRAMES) * durationInFrames));
  return (
    <ContactSheet frames={frames}>
      <LabEpisode01 {...props} audio={false} />
    </ContactSheet>
  );
};

/** Loads the voice, then sets the film's length from it. */
export const labEpisode01Metadata: CalculateMetadataFunction<Props> = async ({props}) => {
  const manifest = await loadAudio('LabEpisode01');
  const content = labEpisode01Schema.parse(props);
  return {durationInFrames: framesOf(labTimeline(spokenWords(manifest), content.cues)), props: {...content, manifest}};
};
