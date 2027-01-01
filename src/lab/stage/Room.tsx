import {AbsoluteFill, random, useCurrentFrame} from 'remotion';
import {color, video} from '../../brand/tokens';

const DUST = Array.from({length: 46}, (_, i) => ({x: random(`dx${i}`), y: random(`dy${i}`), z: random(`dz${i}`), s: random(`ds${i}`)}));

/**
 * The dark room every Lab film happens in: darker than the workout series, one
 * lamp, a second, warmer light behind, and a little dust in the beam.
 */
export const Room: React.FC<{
  /** Where the lamp falls, in pixels */
  readonly x?: number;
  readonly y?: number;
  /** 0 is a teal lamp, 1 is a coral one */
  readonly warm?: number;
  readonly strength?: number;
  /** Camera travel in pixels, which moves near dust more than far dust */
  readonly drift?: number;
  readonly dust?: number;
}> = ({x = 540, y = 800, warm = 0, strength = 1, drift = 0, dust = 1}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: color.carbon}}>
      <AbsoluteFill style={{opacity: strength * (1 - warm), background: `radial-gradient(820px 980px at ${x}px ${y}px, ${color.tealInk} 0%, rgba(30,56,64,0.5) 42%, rgba(16,23,28,0) 100%)`}} />
      <AbsoluteFill style={{opacity: strength * warm, background: `radial-gradient(820px 980px at ${x}px ${y}px, ${color.coralInk} 0%, rgba(71,50,48,0.5) 42%, rgba(16,23,28,0) 100%)`}} />
      <AbsoluteFill style={{opacity: 0.42 * strength, background: `radial-gradient(520px 900px at ${x - 520}px ${y + 120}px, ${color.coralInk} 0%, rgba(71,50,48,0) 100%)`}} />
      {dust > 0 ? (
        <svg width={video.width} height={video.height} style={{position: 'absolute', opacity: dust}}>
          {DUST.map(({x: u, y: v, z, s}, i) => {
            const near = 0.25 + z;
            const px = ((((u * 1400 - drift * near + Math.sin(f / 90 + i) * 14) % 1400) + 1400) % 1400) - 160;
            const py = ((((v * 2100 - f * 0.35 * near) % 2100) + 2100) % 2100) - 90;
            return <circle key={i} cx={px} cy={py} r={1.4 + z * z * 7 * s} fill={color.mist} opacity={(0.2 - 0.13 * z) * (0.6 + 0.4 * Math.sin(f / 40 + i * 2))} />;
          })}
        </svg>
      ) : null}
    </AbsoluteFill>
  );
};

/** Goes over the picture and under the words: darkens the corners, and the band the words stand on */
export const Shade: React.FC<{readonly words?: number; readonly top?: number}> = ({words = 1, top = 1}) => (
  <AbsoluteFill>
    <AbsoluteFill style={{background: 'radial-gradient(1100px 1500px at 50% 44%, rgba(8,12,15,0) 55%, rgba(8,12,15,0.62) 100%)'}} />
    <AbsoluteFill style={{opacity: top, background: 'linear-gradient(to bottom, rgba(16,23,28,0.94) 0%, rgba(16,23,28,0.86) 17%, rgba(16,23,28,0.66) 21%, rgba(16,23,28,0) 31%)'}} />
    <AbsoluteFill style={{opacity: words, background: 'linear-gradient(to bottom, rgba(16,23,28,0) 50%, rgba(16,23,28,0.8) 64%, rgba(16,23,28,0.84) 76%, rgba(16,23,28,0.5) 100%)'}} />
  </AbsoluteFill>
);
