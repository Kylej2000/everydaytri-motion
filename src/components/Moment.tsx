import {AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig} from 'remotion';
import {grid} from '../brand/tokens';
import {progress} from '../motion/ease';

const LEAVE = 7;

const Leaving: React.FC<{readonly length: number; readonly children: React.ReactNode}> = ({length, children}) => {
  const p = progress(useCurrentFrame(), length - LEAVE, LEAVE, (v) => v);
  return <AbsoluteFill style={{opacity: 1 - p, translate: `0 ${-14 * p}px`}}>{children}</AbsoluteFill>;
};

/** Words for one moment: on at `from`, gone just before `to`. Times are seconds in the video, normally from the narration. */
export const Moment: React.FC<{readonly name: string; readonly from: number; readonly to: number; readonly top?: number; readonly children: React.ReactNode}> = ({name, from, to, top = grid.headlineTop, children}) => {
  const {fps} = useVideoConfig();
  const start = Math.max(0, Math.round(from * fps));
  const length = Math.round(to * fps) - start;
  return (
    <Sequence name={name} from={start} durationInFrames={length}>
      <Leaving length={length}>
        <div style={{position: 'absolute', left: grid.left, top, width: grid.width}}>{children}</div>
      </Leaving>
    </Sequence>
  );
};

/** Rises softly into place, `at` frames into its moment. */
export const Appear: React.FC<{readonly at: number; readonly children: React.ReactNode}> = ({at, children}) => {
  const p = progress(useCurrentFrame(), at, 16);
  return <div style={{opacity: p, translate: `0 ${(1 - p) * 20}px`}}>{children}</div>;
};
