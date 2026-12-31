import {interpolateColors, useCurrentFrame, useVideoConfig} from 'remotion';
import {text} from './fonts';
import {color} from './tokens';

/** Rounded chip with a coral dot, a label and a count, plus one bar per step underneath. */
export const StepChip: React.FC<{
  readonly label: string;
  readonly step: number;
  readonly of: number;
  /** 0-1 through the current step: fills its bar */
  readonly within?: number;
  readonly size?: number;
}> = ({label, step, of, within = 1, size = 28}) => {
  const bar = size * 2.5;
  return (
    <div style={{display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: size * 0.3}}>
      <div
        style={{
          ...text.label,
          fontSize: size,
          lineHeight: 1,
          display: 'flex',
          alignItems: 'center',
          gap: size * 0.55,
          padding: `${size * 0.72}px ${size * 1.2}px`,
          borderRadius: size * 2,
          border: `3px solid ${color.line}`,
          backgroundColor: color.tealInk,
          color: color.chalk,
        }}
      >
        <span style={{width: size * 0.64, height: size * 0.64, borderRadius: size, backgroundColor: color.coral}} />
        {label}
        <span style={{color: color.mist}}>
          {step}/{of}
        </span>
      </div>
      <StepBars step={step} of={of} within={within} width={bar} height={7} gap={10} />
    </div>
  );
};

export const StepBars: React.FC<{readonly step: number; readonly of: number; readonly within?: number; readonly width: number; readonly height: number; readonly gap: number}> = ({step, of, within = 1, width, height, gap}) => (
  <div style={{display: 'flex', gap}}>
    {Array.from({length: of}, (_, i) => {
      const fill = i + 1 < step ? 1 : i + 1 === step ? within : 0;
      return (
        <div key={i} style={{width, height, borderRadius: height, backgroundColor: color.line, overflow: 'hidden'}}>
          <div style={{width: `${fill * 100}%`, height, backgroundColor: color.coral, borderRadius: height}} />
        </div>
      );
    })}
  </div>
);

/** List row from the reference: grey when resting, filled and slightly larger when `active` (0-1). */
export const Pill: React.FC<{
  readonly title: string;
  readonly detail: string;
  readonly active: number;
  readonly fill?: string;
  readonly width: number;
  readonly height?: number;
}> = ({title, detail, active, fill = color.coral, width, height = 104}) => (
  <div
    style={{
      width,
      height,
      borderRadius: height,
      boxSizing: 'border-box',
      padding: '0 44px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      border: `3px solid ${interpolateColors(active, [0, 1], [color.line, fill])}`,
      backgroundColor: interpolateColors(active, [0, 1], [color.panel, fill]),
      scale: String(1 + 0.022 * active),
      // Dark text on teal, white on coral: each is the readable choice
      color: fill === color.teal ? interpolateColors(active, [0, 1], [color.chalk, color.ink]) : color.chalk,
      whiteSpace: 'nowrap',
    }}
  >
    <span style={{...text.statement, letterSpacing: '0.01em', fontSize: 42}}>{title}</span>
    <span style={{...text.body, fontWeight: 700, letterSpacing: 0, fontSize: 36, opacity: 0.75 + 0.25 * active}}>{detail}</span>
  </div>
);

/** Web address button with a slow, flat halo. */
export const UrlButton: React.FC<{readonly url: string}> = ({url}) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const pulse = 0.5 - 0.5 * Math.cos(t * 2.6);
  return (
    <div style={{display: 'inline-block', borderRadius: 100, backgroundColor: color.coral, padding: '30px 62px 36px', boxShadow: `0 0 0 ${8 + 14 * pulse}px rgba(240,102,59,0.2)`}}>
      <span style={{...text.data, letterSpacing: '-0.045em', fontSize: 62, lineHeight: 1, color: color.chalk}}>{url}</span>
    </div>
  );
};

/** Raised panel for summaries. */
export const Card: React.FC<{readonly children: React.ReactNode; readonly style?: React.CSSProperties}> = ({children, style}) => (
  <div style={{backgroundColor: color.panel, border: `3px solid ${color.line}`, borderRadius: 44, boxSizing: 'border-box', ...style}}>{children}</div>
);
