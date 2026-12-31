import {AbsoluteFill} from 'remotion';
import {color} from './tokens';

/** Dark studio backdrop: one broad lift of light, no glow. */
export const Backdrop: React.FC<{readonly liftY?: string}> = ({liftY = '60%'}) => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(120% 60% at 55% ${liftY}, #13242A 0%, ${color.deep} 55%, ${color.ink} 100%)`,
    }}
  />
);
