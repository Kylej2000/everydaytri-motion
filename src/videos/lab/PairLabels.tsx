import {useCurrentFrame, useVideoConfig} from 'remotion';
import {fontFamily} from '../../brand/fonts';
import {color} from '../../brand/tokens';
import {progress} from '../../motion/ease';
import type {LabTimeline} from './timeline';

/** One quiet word under each runner */
export const PairLabels: React.FC<{readonly line: LabTimeline; readonly hard: string; readonly easy: string}> = ({line: {shot, cue}, hard, easy}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = progress(f, (shot.pair + 1.1) * fps, 18) * (1 - progress(f, (cue.easy + 0.9) * fps, 14));
  if (p <= 0) return null;
  return (
    <>
      {([[hard, 270, color.coralLight], [easy, 810, color.tealLight]] as const).map(([word, x, tone]) => (
        <div key={word} style={{position: 'absolute', left: x - 200, width: 400, top: 1168, textAlign: 'center', fontFamily, fontWeight: 600, fontSize: 42, letterSpacing: '-0.02em', color: tone, opacity: p}}>{word}</div>
      ))}
    </>
  );
};
