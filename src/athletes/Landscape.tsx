import {color, video} from '../brand/tokens';
import {mod} from '../motion/vec';

/** Smooth hills that repeat every `period` pixels, so they can scroll for ever. */
const ridge = (shift: number, period: number, height: number, seed: number) => {
  const pts = Array.from({length: 55}, (_, i) => {
    const x = i * 20;
    const a = ((x + shift) / period) * Math.PI * 2;
    const y = 0.52 + 0.24 * Math.sin(a + seed) + 0.15 * Math.sin(2 * a + seed * 2.3) + 0.09 * Math.sin(3 * a + seed * 3.1);
    return `${x} ${(-y * height).toFixed(1)}`;
  });
  return `M0 0L${pts.join('L')}L${video.width} 0Z`;
};

/** Quiet open road: two ridges, marker posts and road marks, each moving at its own depth. */
export const Landscape: React.FC<{
  /** Ground line in pixels from the top */
  readonly ground: number;
  readonly metres: number;
  /** Pixels per millimetre of the athlete in front */
  readonly scale: number;
  readonly opacity?: number;
}> = ({ground, metres, scale, opacity = 1}) => {
  const near = metres * 1000 * scale;
  const spaced = (gap: number, speed: number) => {
    const shift = mod(near * speed, gap);
    return Array.from({length: Math.ceil(video.width / gap) + 2}, (_, i) => i * gap - shift);
  };
  return (
    <svg width={video.width} height={video.height} style={{position: 'absolute', opacity}}>
      <g transform={`translate(0 ${ground})`}>
        <path d={ridge(near * 0.035, 1400, 330, 1.2)} fill={color.tealDeep} opacity={0.2} />
        <path d={ridge(near * 0.08, 1000, 180, 4.1)} fill={color.tealDeep} opacity={0.3} />
        {spaced(620, 0.42).map((x) => (
          <g key={x} transform={`translate(${x} 0)`} opacity={0.55}>
            <path d="M-4 0V-66L4 -70V0Z" fill={color.slate} />
            <path d="M-4 -46h8v-12h-8z" fill={color.coral} />
          </g>
        ))}
        <rect x={0} y={0} width={video.width} height={3} fill={color.slate} />
        {spaced(300, 1).map((x) => (
          <path key={x} d={`M${x} 20h110l-8 7h-110z`} fill={color.line} />
        ))}
      </g>
    </svg>
  );
};
