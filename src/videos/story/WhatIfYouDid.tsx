import {useMemo} from 'react';
import {AbsoluteFill, useVideoConfig, type CalculateMetadataFunction} from 'remotion';
import {SoundEffects} from '../../audio/SoundEffects';
import {loadAudio, spokenWords, type AudioManifest} from '../../audio/manifest';
import {ContactSheet} from '../../components/ContactSheet';
import {Score} from '../../story/sound/Score';
import {CROSSING} from '../../story/shots/outside';
import {StoryEnd} from '../../story/type/StoryEnd';
import {Words} from '../../story/type/Words';
import {Film} from './Film';
import {whatIfYouDidSchema, type WhatIfYouDidProps} from './schema';
import {storyArc, storySounds} from './sound';
import {framesOf, storyTimeline} from './timeline';

type Props = WhatIfYouDidProps & {readonly manifest?: AudioManifest | null};

/** The New Year film: an ordinary person, a small decision, and the year that could follow. Every cut comes from the recorded voice. */
export const WhatIfYouDid: React.FC<Props> = ({manifest = null, ...content}) => {
  const words = useMemo(() => spokenWords(manifest), [manifest]);
  const {cues} = content;
  const line = useMemo(() => storyTimeline(words, cues), [words, cues]);
  const {cue, at} = line;
  return (
    <AbsoluteFill>
      <Film line={line} />
      <Words lines={content.question} from={0.05} to={at.shoesByDoor + 0.05} size={94} top={208} pace={2} />
      <Words lines={content.wanted} from={at.gogglesOnTable + 0.15} to={at.onTheStairs} rest={0.45} />
      <Words lines={content.figured} from={cue.certainly + 0.35} to={at.firstSteps + 0.1} />
      <Words lines={content.journey} from={[at.firstSteps + 0.2, at.openRoad + 0.05, at.catchingBreath + 0.55]} to={at.lastStretch} rest={0.5} />
      <Words lines={content.imagine} from={at.overTheLine + CROSSING - 0.05} pace={1.8} to={at.headland + 0.15} rest={0.5} />
      <Words lines={content.whyNot} from={cue.ask} to={cue.make - 0.15} size={176} rest={0.35} />
      <Words lines={content.year} from={cue.make + 0.2} to={cue.brand - 0.35} rest={0.4} />
      <StoryEnd lines={content.endLines} url={content.url} mark={cue.brand - 0.1} line={cue.line} />
      {content.audio ? (
        <>
          <Score manifest={manifest} words={words} arc={storyArc(line)} />
          <SoundEffects cues={storySounds(line)} />
        </>
      ) : null}
    </AbsoluteFill>
  );
};

export const STORY_SHEET_FRAMES = 20;
/** The whole film as one image */
export const WhatIfYouDidSheet: React.FC<Props> = (props) => {
  const {durationInFrames} = useVideoConfig();
  const frames = Array.from({length: STORY_SHEET_FRAMES}, (_, i) => Math.round(((i + 0.55) / STORY_SHEET_FRAMES) * durationInFrames));
  return (
    <ContactSheet frames={frames}>
      <WhatIfYouDid {...props} audio={false} />
    </ContactSheet>
  );
};

/** Loads the voice, then sets the film's length from it. */
export const whatIfYouDidMetadata: CalculateMetadataFunction<Props> = async ({props}) => {
  const manifest = await loadAudio('WhatIfYouDid');
  const content = whatIfYouDidSchema.parse(props);
  return {durationInFrames: framesOf(storyTimeline(spokenWords(manifest), content.cues)), props: {...content, manifest}};
};
