import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {Cyclist} from './original/athletes/Cyclist';
import {Backdrop} from './original/brand/Backdrop';
import {BrandBug} from './original/brand/Logo';
import {text} from './original/brand/fonts';
import {color, safe, type, video} from './original/brand/tokens';
import {CadenceDial} from './original/components/Metrics';
import {Headline} from './original/components/Type';
import {pedalPushKg} from '../../data/physics';
import {crankDegrees, wheelDegrees} from '../../motion/cycling';
import {progress} from '../../motion/ease';
import type {CadenceDemoProps} from './schema';
import {SECOND_PANEL} from './timeline';

const PANEL = 500;
const ZOOM = 0.44;
const BAR_KG = 25;

const Panel: React.FC<{readonly top: number; readonly rpm: number; readonly kg: number; readonly at: number; readonly accent: string}> = ({top, rpm, kg, at, accent}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const p = progress(frame, at, 22);
  const count = progress(frame, at + 6, 26);
  const crank = crankDegrees(rpm, t);
  const barWidth = 350;
  return (
    <div style={{position: 'absolute', top, left: 0, width: video.width, height: PANEL, opacity: Math.min(1, p * 1.5)}}>
      {/* Window onto the legs, cut at the same lean as the logo bars */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          clipPath: `polygon(${630 + (1 - p) * 460}px 0, 100% 0, 100% 100%, ${470 + (1 - p) * 460}px 100%)`,
          backgroundColor: color.panel,
        }}
      >
        {/* Both riders do the same power on the same road, so their wheels turn together */}
        <svg width={video.width} height={PANEL} viewBox={`${-770 / ZOOM} -862 ${video.width / ZOOM} ${PANEL / ZOOM}`}>
          <Cyclist crank={crank} wheel={wheelDegrees(32, t)} wheelBlur={wheelDegrees(32, 1 / fps)} />
        </svg>
      </div>
      <div style={{position: 'absolute', left: safe.left, top: 36, translate: `0 ${(1 - p) * 24}px`}}>
        <div style={{display: 'flex', alignItems: 'baseline', gap: 16}}>
          <span style={{...text.data, fontSize: 212, lineHeight: 0.86, color: color.chalk}}>{rpm}</span>
          <CadenceDial angle={crank} size={92} accent={accent} />
        </div>
        <div style={{...text.body, fontSize: type.label, color: color.mist, marginTop: 14}}>pedal turns a minute</div>
        <div style={{marginTop: 48, width: barWidth, height: 24, backgroundColor: color.line, borderRadius: '0 4px 4px 0'}}>
          <div style={{width: (barWidth * kg * count) / BAR_KG, height: 24, backgroundColor: accent, borderRadius: '0 4px 4px 0'}} />
        </div>
        <div style={{display: 'flex', alignItems: 'baseline', gap: 12, marginTop: 12}}>
          <span style={{...text.data, fontSize: 72, lineHeight: 1, color: color.chalk}}>{Math.round(kg * count)} kg</span>
          <span style={{...text.body, fontSize: type.label, color: color.mist}}>average push</span>
        </div>
      </div>
    </div>
  );
};

export const CompareScene: React.FC<CadenceDemoProps> = ({watts, crankMm, slowRpm, fastRpm, compareTitle}) => (
  <AbsoluteFill>
    <Backdrop liftY="62%" />
    <BrandBug />
    <div style={{position: 'absolute', top: safe.top + 14, left: safe.left}}>
      <Headline lines={compareTitle} size={104} delay={6} />
    </div>
    <Panel top={476} rpm={slowRpm} kg={pedalPushKg(watts, slowRpm, crankMm)} at={8} accent={color.slate} />
    <Panel top={994} rpm={fastRpm} kg={pedalPushKg(watts, fastRpm, crankMm)} at={SECOND_PANEL} accent={color.teal} />
    <Footnote>
      {watts} watts, {crankMm} mm cranks
    </Footnote>
  </AbsoluteFill>
);

export const Footnote: React.FC<{readonly children: React.ReactNode}> = ({children}) => (
  <div style={{position: 'absolute', left: safe.left, top: 1516, ...text.body, fontSize: type.small, color: color.mist}}>{children}</div>
);
