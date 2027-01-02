import {useId} from 'react';
import {AbsoluteFill} from 'remotion';
import {Weave} from '../environments/Weave';
import {color} from '../brand/tokens';
import type {Format} from './format';

/** Where the light falls along the whole carousel, in slides from the left edge of the first */
const TEAL = [0.42, 1.62, 2.55, 3.7, 4.75] as const;
const CORAL = [-0.1, 1.05, 2.1, 3.15, 4.4] as const;
const REPEAT = 5;

/**
 * The brand background as one long picture: teal light above, coral below, the
 * weave and a fine paper grain. Each slide is a window on it, so the light runs
 * on from one slide into the next as you swipe.
 */
export const Ground: React.FC<{readonly f: Format; readonly index: number; readonly of: number}> = ({f, index}) => {
  const id = useId();
  const [w, h] = [f.width, f.height];
  const turn = Math.floor(index / REPEAT) * REPEAT;
  const near = (xs: readonly number[]) => xs.flatMap((x) => [x + turn, x + turn + REPEAT, x + turn - REPEAT]).filter((x) => Math.abs(x - index - 0.5) < 1.6);
  return (
    <AbsoluteFill style={{backgroundColor: color.base}}>
      {near(TEAL).map((x) => (
        <AbsoluteFill key={`t${x}`} style={{background: `radial-gradient(${w * 0.78}px ${h * 0.5}px at ${(x - index) * w}px ${-h * 0.02}px, #267078 0%, rgba(37,96,106,0.8) 30%, rgba(34,78,88,0.48) 58%, rgba(32,58,67,0.2) 82%, rgba(30,40,48,0) 100%)`}} />
      ))}
      {near(CORAL).map((x) => (
        <AbsoluteFill key={`c${x}`} style={{background: `radial-gradient(${w * 0.86}px ${h * 0.3}px at ${(x - index) * w}px ${h * 1.02}px, rgba(168,82,55,0.9) 0%, rgba(150,75,54,0.62) 32%, rgba(130,68,54,0.3) 66%, rgba(110,62,54,0.08) 90%, rgba(30,40,48,0) 100%)`}} />
      ))}
      <Weave strength={0.8} />
      <svg width={w} height={h} style={{position: 'absolute', opacity: 0.16, mixBlendMode: 'overlay'}}>
        <filter id={id}>
          <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves={2} seed={index + 3} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width={w} height={h} filter={`url(#${id})`} />
      </svg>
    </AbsoluteFill>
  );
};
