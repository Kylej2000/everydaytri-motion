import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {Cyclist} from '../../athletes/Cyclist';
import {Runner} from '../../athletes/Runner';
import {Swimmer} from '../../athletes/Swimmer';
import {color} from '../../brand/tokens';
import {crankDegrees, wheelDegrees} from '../../motion/cycling';

/** Swim, bike and run loops on one sheet, for checking movement. */
export const Loops: React.FC = () => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  return (
    <AbsoluteFill style={{backgroundColor: color.deep}}>
      <svg viewBox="-1100 -460 2200 1040" width={1080} height={510} style={{position: 'absolute', top: 60}}>
        <Swimmer phase={t * 0.6} seconds={t} />
      </svg>
      <svg viewBox="-900 -1200 1800 1500" width={1000} height={833} style={{position: 'absolute', top: 540, left: 40}}>
        <Cyclist crank={crankDegrees(85, t)} wheel={wheelDegrees(32, t)} wheelBlur={wheelDegrees(32, 1 / 30)} />
      </svg>
      <svg viewBox="-900 -1750 1800 1850" width={620} height={637} style={{position: 'absolute', top: 1280, left: 230}}>
        <Runner phase={(t * 172) / 120} />
      </svg>
    </AbsoluteFill>
  );
};
