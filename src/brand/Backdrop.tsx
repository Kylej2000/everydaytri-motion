import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {color} from './tokens';

/**
 * The brand background: charcoal with teal light from above, coral light from
 * below and a fine horizontal weave. The light drifts slowly, so a still scene
 * never looks frozen. `teal` and `coral` (0-1.4) shift the balance with the story.
 */
export const Backdrop: React.FC<{readonly teal?: number; readonly coral?: number}> = ({teal = 1, coral = 1}) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const drift = 26 * Math.sin(t * 0.42);
  return (
    <AbsoluteFill style={{backgroundColor: color.base}}>
      <AbsoluteFill
        style={{
          opacity: Math.min(1, 0.92 * teal),
          background: `radial-gradient(660px 730px at ${540 + drift}px 20px, #267078 0%, rgba(37,96,106,0.86) 30%, rgba(34,78,88,0.55) 58%, rgba(32,58,67,0.24) 82%, rgba(30,40,48,0) 100%)`,
        }}
      />
      <AbsoluteFill
        style={{
          opacity: Math.min(1, 0.8 * coral),
          background: `radial-gradient(920px ${430 + 30 * (coral - 1)}px at ${540 - drift}px 1930px, rgba(168,82,55,0.95) 0%, rgba(150,75,54,0.7) 32%, rgba(130,68,54,0.36) 66%, rgba(110,62,54,0.1) 90%, rgba(30,40,48,0) 100%)`,
        }}
      />
      <AbsoluteFill style={{backgroundImage: 'linear-gradient(rgba(242,245,248,0.055) 1px, transparent 1px)', backgroundSize: '100% 4px'}} />
    </AbsoluteFill>
  );
};
