import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {Wordmark} from '../../../../src/brand/Logo';
import {fontFamily} from '../../../../src/brand/fonts';
import {color, grid} from '../../../../src/brand/tokens';
import {progress} from '../../../../src/motion/ease';
import {lerp} from '../../../../src/motion/vec';

/**
 * What makes a Lab film look like a Lab film, whichever prototype wins:
 * an ink stage with one light, the picture on top and the words underneath,
 * Sora in sentence case at its lightest weight, and one heavy phrase a line.
 * The workout series is the opposite on every count, so nobody confuses them.
 */
export const LabMark: React.FC<{readonly opacity?: number}> = ({opacity = 1}) => (
  <div style={{position: 'absolute', top: grid.logoTop, left: grid.left, opacity, display: 'flex', alignItems: 'baseline', gap: 13}}>
    <Wordmark size={37} />
    <span style={{fontFamily, fontWeight: 300, fontSize: 37, lineHeight: 1, letterSpacing: '-0.01em', color: color.chalk}}>Lab</span>
  </div>
);

export type Line = {readonly text: string; readonly from: number; readonly to: number; readonly size?: number; /** Space above, in pixels */ readonly gap?: number; readonly tone?: string};

/** Words arrive by gaining weight, which only a variable typeface can do. `*phrase*` is the heavy part. */
export const Say: React.FC<{readonly lines: readonly Line[]; /** Bottom edge of the block */ readonly bottom?: number}> = ({lines, bottom = 1484}) => {
  const f = useCurrentFrame();
  const live = lines.filter((l) => f >= l.from && f < l.to);
  return (
    <div style={{position: 'absolute', left: grid.left, width: 850, bottom: 1920 - bottom}}>
      {live.map((l) => {
        const p = progress(f, l.from, 24);
        const leave = interpolate(f, [l.to - 8, l.to], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        return (
          <div key={l.text} style={{fontFamily, fontSize: l.size ?? 74, lineHeight: 1.12, letterSpacing: '-0.035em', color: l.tone ?? color.chalk, marginTop: l.gap ?? 0, opacity: Math.min(1, p * 1.6) * leave, whiteSpace: 'nowrap'}}>
            {l.text.split('*').map((part, i) => (
              <span key={i} style={{fontWeight: Math.round(i % 2 ? lerp(300, 700, p) : lerp(140, 300, p))}}>
                {part}
              </span>
            ))}
          </div>
        );
      })}
    </div>
  );
};

/** One soft light in a dark room. `x` and `y` are where it falls, in pixels. */
export const Stage: React.FC<{readonly x?: number; readonly y?: number; readonly warm?: number; readonly strength?: number}> = ({x = 540, y = 760, warm = 0, strength = 1}) => (
  <AbsoluteFill style={{backgroundColor: color.ink}}>
    <AbsoluteFill style={{opacity: 0.75 * strength * (1 - warm), background: `radial-gradient(900px 1050px at ${x}px ${y}px, ${color.tealInk} 0%, rgba(30,56,64,0.55) 45%, rgba(22,30,37,0) 100%)`}} />
    <AbsoluteFill style={{opacity: 0.8 * strength * warm, background: `radial-gradient(900px 1050px at ${x}px ${y}px, ${color.coralInk} 0%, rgba(71,50,48,0.5) 45%, rgba(22,30,37,0) 100%)`}} />
  </AbsoluteFill>
);

/** Small honest print: what is a model and what is a measurement */
export const Note: React.FC<{readonly children: string; readonly opacity?: number}> = ({children, opacity = 1}) => (
  <div style={{position: 'absolute', left: grid.left, top: 306, fontFamily, fontWeight: 400, fontSize: 28, letterSpacing: '-0.01em', color: color.mist, opacity}}>{children}</div>
);

/** The closing line of every episode */
export const SignOff: React.FC<{readonly from: number}> = ({from}) => {
  const p = progress(useCurrentFrame(), from, 24);
  return (
    <div style={{position: 'absolute', left: grid.left, top: 306, fontFamily, fontWeight: 300, fontSize: 30, letterSpacing: '-0.015em', color: color.mist, opacity: p}}>The science behind triathlon</div>
  );
};
