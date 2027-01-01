import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {Wordmark} from '../../brand/Logo';
import {headlineEm} from '../../brand/fit';
import {fontFamily} from '../../brand/fonts';
import {color, grid, video} from '../../brand/tokens';
import {progress} from '../../motion/ease';
import {lerp} from '../../motion/vec';

/** The series identifier: the approved wordmark, then LAB and the episode number in light type */
export const LabMark: React.FC<{readonly episode: number; readonly opacity?: number}> = ({episode, opacity = 1}) => (
  <div style={{position: 'absolute', top: grid.logoTop, left: grid.left, opacity, display: 'flex', alignItems: 'baseline', gap: 14, fontFamily, fontSize: 37, lineHeight: 1, color: color.chalk}}>
    <Wordmark size={37} />
    <span style={{fontWeight: 300, letterSpacing: '0.08em'}}>LAB</span>
    <span style={{fontWeight: 300, color: color.slate}}>/</span>
    <span style={{fontWeight: 300, color: color.mist, fontVariantNumeric: 'tabular-nums'}}>{String(episode).padStart(2, '0')}</span>
  </div>
);

export type Say = {
  /** `~` at the start makes a light line. Words after `*` are coral. */
  readonly lines: readonly string[];
  /** Seconds */
  readonly from: number;
  readonly to: number;
  readonly size?: number;
  readonly note?: string;
};
const TRACK = -0.035;
/** The largest size at which every line fits. Headline widths are measured at -0.055em, so the looser tracking is added back. */
export const fitLab = (lines: readonly string[], size: number, width = 880) => Math.min(size, Math.floor(width / Math.max(...lines.map((l) => headlineEm(l.replace('~', '')) + 0.02 * l.length))));

/**
 * Lab headlines: under the picture, one heavy thought and light words round
 * it. Lines gain weight as they arrive, which only a variable typeface can do.
 */
export const Headline: React.FC<{readonly say: Say; /** Where the last line ends, in pixels from the top */ readonly bottom?: number}> = ({say, bottom = 1470}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const [from, to] = [say.from * fps, say.to * fps];
  if (f < from - 1 || f >= to) return null;
  const size = fitLab(say.lines, say.size ?? 88);
  const leave = interpolate(f, [to - 8, to], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', left: grid.left, bottom: video.height - bottom, opacity: leave, fontFamily, textTransform: 'uppercase'}}>
      {say.lines.map((l, i) => {
        // Words that start the film are there from the first frame
        const p = say.from <= 0 ? 1 : progress(f, from + i * 4, 20);
        const light = l.startsWith('~');
        return (
          <div key={l} style={{overflow: 'hidden', height: size * 1.1, lineHeight: 1.1, whiteSpace: 'nowrap', fontSize: size, letterSpacing: `${TRACK}em`, color: color.chalk}}>
            <div style={{translate: `0 ${(1 - p) * size}px`, opacity: Math.min(1, p * 1.5)}}>
              {l.replace('~', '').split('*').map((part, k) => (
                <span key={k} style={{color: k ? color.coral : undefined, fontWeight: Math.round(light && !k ? lerp(100, 300, p) : lerp(300, 800, p))}}>{part}</span>
              ))}
            </div>
          </div>
        );
      })}
      {say.note ? <div style={{marginTop: 16, fontWeight: 600, fontSize: 45, letterSpacing: '-0.025em', whiteSpace: 'nowrap', textTransform: 'none', color: color.chalk, opacity: progress(f, from + 14, 16)}}>{say.note}</div> : null}
    </div>
  );
};

/** Names one thing in the picture, with a fine line to it. At most one or two on screen. */
export const Label: React.FC<{readonly title: string; readonly detail?: string; /** Corner of the words nearest the thing */ readonly at: readonly [number, number]; readonly to: readonly [number, number]; readonly from: number; readonly until: number; readonly side?: 'left' | 'right'; readonly tone?: string; /** Darkens a busy picture behind the words */ readonly quiet?: boolean}> = ({title, detail, at, to, from, until, side = 'left', tone = color.chalk, quiet = false}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = progress(f, from * fps, 20) * (1 - progress(f, until * fps - 8, 8));
  if (p <= 0) return null;
  const end = side === 'right';
  // The words stand on the far side of the line's start, so the line never crosses them
  const below = to[1] < at[1];
  const [first, second] = below ? [at[1] + 44, at[1] + 84] : [at[1] - (detail ? 62 : 18), at[1] - 18];
  return (
    <svg width={video.width} height={video.height} style={{position: 'absolute', opacity: Math.min(1, p * 1.5), filter: `drop-shadow(0 0 10px ${color.carbon}) drop-shadow(0 0 22px ${color.carbon})`}}>
      {quiet ? (
        <>
          <defs>
            <radialGradient id="lab-quiet">
              <stop offset="0" stopColor={color.carbon} stopOpacity={0.5} />
              <stop offset="0.45" stopColor={color.carbon} stopOpacity={0.3} />
              <stop offset="1" stopColor={color.carbon} stopOpacity={0} />
            </radialGradient>
          </defs>
          <ellipse cx={at[0] + (end ? -84 : 84)} cy={first - 14} rx={300} ry={170} fill="url(#lab-quiet)" />
        </>
      ) : null}
      <path d={`M${at[0]} ${at[1]}L${lerp(at[0], to[0], p)} ${lerp(at[1], to[1], p)}`} stroke={tone} strokeWidth={2.5} strokeLinecap="round" />
      <circle cx={to[0]} cy={to[1]} r={7 * p} fill={tone} />
      <g fontFamily={fontFamily} textAnchor={end ? 'end' : 'start'} letterSpacing="-0.02em">
        <text x={at[0]} y={first} fill={tone} fontWeight={700} fontSize={40}>{title}</text>
        {detail ? <text x={at[0]} y={second} fill={color.mist} fontWeight={400} fontSize={32}>{detail}</text> : null}
      </g>
    </svg>
  );
};

/** Small honest print under the series mark: where we are, and when a picture is a model */
export const Note: React.FC<{readonly children: string; readonly title?: string; readonly from: number; readonly until: number}> = ({children, title, from, until}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <div style={{position: 'absolute', left: grid.left, top: 310, fontFamily, fontWeight: 400, fontSize: 30, lineHeight: 1.35, whiteSpace: 'pre-line', letterSpacing: '-0.01em', color: color.mist, opacity: progress(f, from * fps, 10) * (1 - progress(f, until * fps - 6, 6))}}>
      {title ? <div style={{fontWeight: 700, fontSize: 46, letterSpacing: '-0.03em', color: color.chalk}}>{title}</div> : null}
      {children}
    </div>
  );
};

/** A kind word under a headline */
export const Aside: React.FC<{readonly children: string; readonly from: number; readonly until: number}> = ({children, from, until}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = progress(f, from * fps, 18);
  return <div style={{position: 'absolute', left: grid.left, top: 1426, fontFamily, fontWeight: 600, fontSize: 40, lineHeight: 1.2, letterSpacing: '-0.02em', color: color.tealLight, translate: `0 ${(1 - p) * 14}px`, opacity: p * (1 - progress(f, until * fps - 8, 8))}}>{children}</div>;
};
