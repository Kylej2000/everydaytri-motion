import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {Airflow} from './original/athletes/Airflow';
import {Cyclist} from './original/athletes/Cyclist';
import {Road} from './original/athletes/Road';
import {Backdrop} from './original/brand/Backdrop';
import {BrandBug} from './original/brand/Logo';
import {safe, video} from './original/brand/tokens';
import {Hook} from './original/components/Type';
import {BIKE, wheelDegrees} from '../../motion/cycling';
import {settle} from '../../motion/ease';
import type {CadenceDemoProps} from './schema';
import {hookCrank} from './timeline';

const SCALE = 0.57;

export const HookScene: React.FC<CadenceDemoProps> = ({hookLines, promise, fastRpm}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  // Rides in and keeps creeping forward, so the shot never sits still
  const x = interpolate(frame, [0, 34], [430, 496], {easing: settle, extrapolateRight: 'clamp'}) + frame * 0.22;
  const y = 1424;
  return (
    <AbsoluteFill>
      <Backdrop liftY="58%" />
      <Airflow seconds={t} width={video.width} height={video.height} scale={SCALE} originX={x} originY={y} />
      <BrandBug />
      <div style={{position: 'absolute', top: safe.top + 14, left: safe.left - 6}}>
        <Hook lines={hookLines} promise={promise} />
      </div>
      <svg width={video.width} height={video.height} style={{position: 'absolute'}}>
        <g transform={`translate(${x} ${y}) scale(${SCALE})`}>
          <Road y={BIKE.ground} metres={t * 9} from={-1100} to={1200} />
          <Cyclist crank={hookCrank(fastRpm, t)} wheel={wheelDegrees(32, t)} wheelBlur={wheelDegrees(32, 1 / fps)} />
        </g>
      </svg>
    </AbsoluteFill>
  );
};
