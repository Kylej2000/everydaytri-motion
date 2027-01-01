import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {color, scenery, video} from '../brand/tokens';
import {drive} from '../motion/ease';

/**
 * Crossing the surface of the water. Diving, the waterline climbs the screen
 * and the new scene is below it. Surfacing, it falls and the new scene is above.
 * `progress` runs from 0 to 1.
 */
export const SurfaceWipe: React.FC<{readonly progress: number; readonly way: 'dive' | 'surface'; readonly children: React.ReactNode}> = ({progress, way, children}) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  if (progress >= 1) return <AbsoluteFill>{children}</AbsoluteFill>;
  if (progress <= 0) return null;
  const p = drive(progress);
  const swell = 90;
  const level = way === 'dive' ? video.height + swell - p * (video.height + 2 * swell) : -swell + p * (video.height + 2 * swell);
  const line = Array.from({length: 37}, (_, i) => {
    const x = (i / 36) * video.width;
    return {x, y: level + 34 * Math.sin(x / 190 + t * 6) + 15 * Math.sin(x / 83 - t * 9)};
  });
  const edge = way === 'dive' ? video.height : 0;
  const clip = [...line.map((q) => `${q.x.toFixed(1)}px ${q.y.toFixed(1)}px`), `${video.width}px ${edge}px`, `0px ${edge}px`].join(',');
  const path = (dy: number) => `M${line.map((q) => `${q.x.toFixed(1)} ${(q.y + dy).toFixed(1)}`).join('L')}`;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{clipPath: `polygon(${clip})`}}>{children}</AbsoluteFill>
      <svg width={video.width} height={video.height} style={{position: 'absolute'}} fill="none" strokeLinejoin="round">
        <path d={path(22)} stroke={scenery.sheen} strokeWidth={44} opacity={0.22} />
        <path d={path(9)} stroke={scenery.sheen} strokeWidth={18} opacity={0.4} />
        <path d={path(0)} stroke={color.chalk} strokeWidth={6} opacity={0.9} />
      </svg>
    </AbsoluteFill>
  );
};
