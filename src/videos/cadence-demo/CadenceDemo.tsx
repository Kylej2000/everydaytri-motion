import {AbsoluteFill, Sequence} from 'remotion';
import {AudioBed} from '../../audio/AudioBed';
import {spokenWords, type AudioManifest} from '../../audio/manifest';
import {SplitWipe, WIPE_FRAMES} from './original/brand/SplitWipe';
import {color} from './original/brand/tokens';
import {EndCard} from './original/components/EndCard';
import {Subtitles} from './original/components/Subtitles';
import {CompareScene} from './Compare';
import {GraphScene} from './Graph';
import {HookScene} from './Hook';
import type {CadenceDemoProps} from './schema';
import {CUTS, SCENES} from './timeline';

export const CadenceDemo: React.FC<CadenceDemoProps & {readonly manifest?: AudioManifest | null}> = ({manifest = null, ...props}) => {
  const words = spokenWords(props.audio ? manifest : null);
  return (
    <AbsoluteFill style={{backgroundColor: color.ink}}>
      <Sequence name="Hook" from={SCENES.hook.from} durationInFrames={SCENES.hook.duration}>
        <HookScene {...props} />
      </Sequence>
      <Sequence name="Cadence comparison" from={SCENES.compare.from} durationInFrames={SCENES.compare.duration}>
        <CompareScene {...props} />
      </Sequence>
      <Sequence name="Performance graph" from={SCENES.graph.from} durationInFrames={SCENES.graph.duration}>
        <GraphScene {...props} />
      </Sequence>
      <Sequence name="End card" from={SCENES.end.from} durationInFrames={SCENES.end.duration}>
        <EndCard line={props.endLine} url={props.url} />
      </Sequence>
      {CUTS.map((cut) => (
        <Sequence key={cut} name="Split wipe" from={cut - WIPE_FRAMES / 2} durationInFrames={WIPE_FRAMES}>
          <SplitWipe />
        </Sequence>
      ))}
      {words.length > 0 ? <Subtitles words={words} /> : null}
      {props.audio ? <AudioBed manifest={manifest} /> : null}
    </AbsoluteFill>
  );
};
