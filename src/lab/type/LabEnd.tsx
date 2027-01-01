import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Divider} from '../../brand/Divider';
import {Wordmark} from '../../brand/Logo';
import {fontFamily} from '../../brand/fonts';
import {color, grid} from '../../brand/tokens';
import {progress} from '../../motion/ease';

/** Where the closing picture puts the big LAB and the divider, so grains can land exactly there */
export const END = {letters: {x: 54, y: 842, size: 478}, divider: {x: grid.left, y: 900, width: grid.width, height: 13}} as const;

/** The closing words of every Lab film. The big LAB above the divider is drawn by the film, in whatever that episode was made of. */
export const LabEnd: React.FC<{readonly lines: readonly string[]; readonly follow: readonly string[]; readonly url: string}> = ({lines, follow, url}) => {
  const f = useCurrentFrame();
  const rise = (at: number) => {
    const p = progress(f, at, 22);
    return {opacity: Math.min(1, p * 1.4), translate: `0 ${(1 - p) * 26}px`};
  };
  return (
    <AbsoluteFill style={{fontFamily, color: color.chalk}}>
      <div style={{position: 'absolute', left: grid.left - 2, top: 384, ...rise(4)}}>
        <Wordmark size={80} />
      </div>
      <div style={{position: 'absolute', left: END.divider.x, top: END.divider.y}}>
        <Divider delay={16} />
      </div>
      <div style={{position: 'absolute', left: grid.left, top: 966}}>
        {lines.map((l, i) => (
          <div key={l} style={{fontSize: 84, lineHeight: 1.1, letterSpacing: '-0.035em', textTransform: 'uppercase', whiteSpace: 'nowrap', fontWeight: l.startsWith('~') ? 300 : 800, ...rise(28 + i * 5)}}>{l.replace('~', '')}</div>
        ))}
        <div style={{height: 44}} />
        {follow.map((l, i) => (
          <div key={l} style={{fontSize: 38, lineHeight: 1.3, fontWeight: 400, letterSpacing: '0.02em', textTransform: 'uppercase', color: color.mist, ...rise(44 + i * 4)}}>{l}</div>
        ))}
        <div style={{height: 34}} />
        <div style={{fontSize: 50, fontWeight: 700, letterSpacing: '-0.03em', color: color.coral, ...rise(56)}}>{url}</div>
      </div>
    </AbsoluteFill>
  );
};
