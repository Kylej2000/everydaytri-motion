import {useId} from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {text} from '../brand/fonts';
import {color, type, zoneRamp} from '../brand/tokens';
import {formatPace} from '../../../../data/physics';
import {mod, polar} from '../../../../motion/vec';

/** The one number format for the whole studio: small label, big condensed value, unit. */
export const Metric: React.FC<{
  readonly label: string;
  readonly value: string;
  readonly unit: string;
  readonly size?: number;
  readonly children?: React.ReactNode;
}> = ({label, value, unit, size = 150, children}) => (
  <div>
    <div style={{...text.body, fontSize: type.label, color: color.mist}}>{label}</div>
    <div style={{display: 'flex', alignItems: 'baseline', gap: 14}}>
      <span style={{...text.data, fontSize: size, lineHeight: 0.98, color: color.chalk}}>{value}</span>
      <span style={{...text.body, fontSize: type.body, color: color.mist}}>{unit}</span>
    </div>
    {children}
  </div>
);

/** One heartbeat of an ECG trace, 0-1 in, height out. */
const beat = (p: number) => {
  const bump = (at: number, width: number, height: number) => height * Math.exp(-(((p - at) / width) ** 2));
  return bump(0.2, 0.035, 0.12) + bump(0.31, 0.012, -0.14) + bump(0.345, 0.014, 1) + bump(0.385, 0.014, -0.26) + bump(0.58, 0.055, 0.24);
};

/** Heart rate with a trace that beats at the real rate. */
export const HeartRate: React.FC<{readonly bpm: number; readonly width?: number}> = ({bpm, width = 400}) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const height = 90;
  const span = 2.2;
  const d = Array.from({length: 221}, (_, i) => {
    const at = t - span + (i / 220) * span;
    return `${i ? 'L' : 'M'}${((i / 220) * width).toFixed(1)} ${(height * 0.78 - beat(mod((at * bpm) / 60, 1)) * height * 0.66).toFixed(1)}`;
  }).join('');
  const id = useId();
  return (
    <Metric label="Heart rate" value={String(Math.round(bpm))} unit="bpm">
      <svg width={width} height={height}>
        <linearGradient id={id}>
          <stop offset="0" stopColor={color.copper} stopOpacity={0} />
          <stop offset="0.5" stopColor={color.copper} />
        </linearGradient>
        <path d={d} fill="none" stroke={`url(#${id})`} strokeWidth={4} strokeLinejoin="round" />
      </svg>
    </Metric>
  );
};

/** Power, with a five-step bar showing where it sits against threshold. */
export const Power: React.FC<{readonly watts: number; readonly threshold: number; readonly width?: number}> = ({watts, threshold, width = 400}) => {
  const share = Math.min(watts / threshold / 1.5, 1);
  return (
    <Metric label="Power" value={String(Math.round(watts))} unit="watts">
      <svg width={width} height={90}>
        {zoneRamp.map((fill, i) => {
          const x = (i * (width + 4)) / 5;
          const w = (width + 4) / 5 - 4;
          const lit = Math.min(1, Math.max(0, (share * width - x) / w));
          return (
            <g key={fill}>
              <rect x={x} y={36} width={w} height={20} rx={3} fill={color.line} />
              <rect x={x} y={36} width={w * lit} height={20} rx={3} fill={fill} />
            </g>
          );
        })}
        <line x1={width / 1.5} x2={width / 1.5} y1={24} y2={68} stroke={color.chalk} strokeWidth={3} />
      </svg>
    </Metric>
  );
};

/** Running or swimming pace. Strides tick past underneath at step rate. */
export const Pace: React.FC<{readonly secondsPerUnit: number; readonly unit?: string; readonly label?: string; readonly width?: number}> = ({secondsPerUnit, unit = 'min/km', label = 'Pace', width = 400}) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const shift = mod((t * 340 * 330) / secondsPerUnit, 50);
  return (
    <Metric label={label} value={formatPace(secondsPerUnit)} unit={unit}>
      <svg width={width} height={90}>
        {Array.from({length: 10}, (_, i) => {
          const x = i * 50 - shift;
          return <path key={i} d={`M${x + 12} 34h26l-8 24h-26z`} fill={color.teal} opacity={Math.max(0, Math.min(1, x / 120)) * 0.95} />;
        })}
      </svg>
    </Metric>
  );
};

/** Cadence, with a crank that turns at the real rate. */
export const Cadence: React.FC<{readonly rpm: number; readonly unit?: string; readonly size?: number}> = ({rpm, unit = 'rpm', size = 150}) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  return (
    <Metric label="Cadence" value={String(Math.round(rpm))} unit={unit} size={size}>
      <CadenceDial angle={rpm * 6 * t} size={90} />
    </Metric>
  );
};

/** Crank position on a ring of 12 marks, with a fading trail. */
export const CadenceDial: React.FC<{readonly angle: number; readonly size: number; readonly accent?: string}> = ({angle, size, accent = color.teal}) => (
  <svg width={size} height={size} viewBox="-50 -50 100 100">
    {Array.from({length: 24}, (_, i) => {
      const a = i * 15;
      const behind = mod(angle - a, 360);
      const p = polar(a - 90, 34);
      const q = polar(a - 90, 45);
      return (
        <g key={a} strokeWidth={5} strokeLinecap="round">
          <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={color.line} />
          <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={accent} opacity={Math.max(0, 1 - behind / 200)} />
        </g>
      );
    })}
  </svg>
);
