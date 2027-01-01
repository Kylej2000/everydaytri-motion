import {AbsoluteFill} from 'remotion';
import {color, video} from '../brand/tokens';
import {drive} from '../motion/ease';
import {clamp} from '../motion/vec';

const BARS = [color.teal, color.coral, color.chalk] as const;
const GAP = 13;
const THICK = 22;

/** Where each bar's edge is, in pixels from the left. They travel against the ride, so the new place arrives from ahead. */
const edges = (p: number) => BARS.map((_, i) => video.width + THICK - (video.width + 2 * THICK) * drive(clamp(p * 1.3 - i * 0.15, 0, 1)));

/**
 * Branded change of place: the three bars of the EveryDayTri divider, stood on
 * end, draw the next scene across the screen. `progress` runs from 0 to 1.
 */
export const DividerWipe: React.FC<{readonly progress: number; readonly children: React.ReactNode}> = ({progress, children}) => {
  if (progress >= 1) return <AbsoluteFill>{children}</AbsoluteFill>;
  if (progress <= 0) return null;
  const x = edges(progress);
  const h = video.height / 3;
  const clip = [`${video.width}px 0`, ...x.flatMap((e, i) => [`${e}px ${i * h}px`, `${e}px ${(i + 1) * h}px`]), `${video.width}px ${video.height}px`].join(',');
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{clipPath: `polygon(${clip})`}}>{children}</AbsoluteFill>
      {x.map((e, i) => (
        <div key={BARS[i]} style={{position: 'absolute', left: e - THICK / 2, top: i * h + (i === 0 ? -20 : GAP / 2), width: THICK, height: h - GAP + (i === 1 ? 0 : 20), borderRadius: THICK, backgroundColor: BARS[i]}} />
      ))}
    </AbsoluteFill>
  );
};
